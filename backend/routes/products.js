const express = require('express')
const router = express.Router()
const { authenticate } = require('../middleware/auth')
const specialProductService = require('../services/specialProductService')
const specialProductSignupService = require('../services/specialProductSignupService')
const activityService = require('../services/activityService')
const { success, error, pagination } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')

// 将数据库字段映射为前端所需格式（title→name, sales→sold），并统一键名
function mapProductForFrontend(item) {
  if (!item) return item
  const n = normalizeItem(item)
  return {
    ...n,
    name: n.title || n.name,
    sold: n.sales ?? n.sold ?? 0
  }
}

// 获取特价产品列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query
    const result = await specialProductService.findAll({
      page,
      limit,
      where: { status: 1 },
      sort: 'createTime DESC'
    })

    const list = normalizeList((result.list || []).map(mapProductForFrontend))
    res.json(pagination(list, result.total, page, limit))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取用户报名记录
router.get('/signups/my', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id
    if (!userId) {
      console.error('[MySignups] No userId found in req.user:', req.user)
      return res.json(error('用户信息缺失，请重新登录'))
    }
    
    let productSignups = []
    let activitySignups = []
    
    try {
      productSignups = await specialProductSignupService.findByUserId(userId)
    } catch (e) {
      console.error('[MySignups] Product query error:', e.message)
    }
    
    try {
      activitySignups = await activityService.findUserSignups(userId)
    } catch (e) {
      console.error('[MySignups] Activity query error:', e.message)
    }
    
    
    // 统一字段名以便前端显示，并增加类型标识
    const formattedProductSignups = productSignups.map(s => ({
      ...s,
      type: 'product',
      typeName: '特价产品'
    }))

    const formattedActivitySignups = activitySignups.map(s => ({
      ...s,
      type: 'activity',
      typeName: '特惠活动',
      productName: s.activityTitle // 将活动标题映射为 productName，兼容前端显示
    }))

    // 合并并按时间倒序排列
    const allSignups = [...formattedProductSignups, ...formattedActivitySignups].sort((a, b) => {
      const timeA = (a.createTime && !isNaN(new Date(a.createTime).getTime())) ? new Date(a.createTime).getTime() : 0
      const timeB = (b.createTime && !isNaN(new Date(b.createTime).getTime())) ? new Date(b.createTime).getTime() : 0
      return timeB - timeA
    })

    res.json(success(allSignups))
  } catch (err) {
    console.error('[MySignups] Total error:', err)
    res.json(error(err.message))
  }
})

// 获取特价产品详情
router.get('/:id', async (req, res) => {
  try {
    const product = await specialProductService.findById(req.params.id)
    if (!product) {
      return res.json(error('产品不存在'))
    }
    if (product.status !== 1) {
      return res.json(error('产品已下架'))
    }
    res.json(success(normalizeItem(mapProductForFrontend(product))))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 特价产品报名
router.post('/:id/signup', authenticate, async (req, res) => {
  try {
    const { id } = req.params
    const { name, phone } = req.body

    // 验证必填字段
    if (!name || !phone) {
      return res.json(error('姓名和手机号不能为空'))
    }

    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      return res.json(error('手机号格式不正确'))
    }

    const product = await specialProductService.findById(id)
    if (!product) {
      return res.json(error('产品不存在'))
    }

    if (product.status !== 1) {
      return res.json(error('产品已下架'))
    }

    // 检查库存
    if (product.stock !== null && product.stock !== undefined && product.stock <= 0) {
      return res.json(error('该产品已售罄'))
    }

    // 检查是否已经报名（同一手机号+同一产品只能报名一次）
    const db = require('../db')
    const existingSignups = await db.query(
      'SELECT COUNT(*) as count FROM special_product_signups WHERE product_id = ? AND phone = ?',
      [product._id, phone]
    )
    
    if (existingSignups && existingSignups[0] && existingSignups[0].count > 0) {
      return res.json(error('该手机号已报名过此产品'))
    }

    // 开启事务
    const connection = await db.pool.getConnection()
    try {
      await connection.beginTransaction()

      // 准备报名记录数据
      const orderNo = `BM${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`
      
      // 直接使用 connection 执行插入，确保在同一个事务中
      const [insertResult] = await connection.query(
        'INSERT INTO special_product_signups (orderNo, user_id, openid, product_id, name, phone, status, createTime) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
        [orderNo, req.user.userId, req.user.openid, product._id, name, phone, 0]
      )
      
      const signupId = insertResult.insertId

      // 减少库存，增加销量
      if (product.stock !== null && product.stock !== undefined) {
        const [updateResult] = await connection.query(
          'UPDATE special_products SET stock = stock - 1, sales = sales + 1 WHERE _id = ? AND stock > 0',
          [product._id]
        )
        if (updateResult.affectedRows === 0) {
          await connection.rollback()
          return res.json(error('名额已满，报名失败'))
        }
      } else {
        // 如果没有库存字段，只增加销量
        await connection.query(
          'UPDATE special_products SET sales = sales + 1 WHERE _id = ?',
          [product._id]
        )
      }

      await connection.commit()

      res.json(success({ 
        signupId,
        stock: product.stock !== null && product.stock !== undefined ? product.stock - 1 : null
      }, '报名成功'))
    } catch (err) {
      await connection.rollback()
      console.error('[Signup Transaction Error]', err)
      throw err
    } finally {
      connection.release()
    }
  } catch (err) {
    console.error('Signup error:', err)
    res.json(error(err.message || '报名失败'))
  }
})

module.exports = router

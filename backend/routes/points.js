const express = require('express')
const router = express.Router()
const { authenticate } = require('../middleware/auth')
const userService = require('../services/userService')
const pointProductService = require('../services/pointProductService')
const pointRecordService = require('../services/pointRecordService')
const pointExchangeRecordService = require('../services/pointExchangeRecordService')
const productCategoryService = require('../services/productCategoryService')
const { success, error, pagination } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')
const db = require('../db')

const pointRulesService = require('../services/pointRulesService')
const pointRewardService = require('../services/pointRewardService')

router.get('/rules', async (req, res) => {
  try { res.json(success(await pointRulesService.get())) }
  catch (err) { res.status(500).json(error(err.message)) }
})

router.get('/sign-in-status', authenticate, async (req, res) => {
  try {
    const rows = await db.query("SELECT _id FROM user_point_logs WHERE user_id = ? AND source = '每日签到' AND createTime >= CURRENT_DATE() LIMIT 1", [req.user.userId])
    res.json(success({ hasSignedToday: rows.length > 0 }))
  } catch (err) { res.status(500).json(error(err.message)) }
})

// 获取用户积分
router.get('/user-points', authenticate, async (req, res) => {
  try {
    const points = await userService.getPoints(req.user.userId)
    res.json(success({ points }))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取商品分类
router.get('/product-categories', async (req, res) => {
  try {
    const result = await productCategoryService.findAll({
      where: { status: 1 },
      sort: 'sort ASC',
      limit: 100
    })
    res.json(success(normalizeList(result.list)))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取积分商品列表
router.get('/products', async (req, res) => {
  try {
    const { categoryId, page = 1, limit = 10 } = req.query
    const where = { status: 1 }
    if (categoryId) where.category_id = categoryId

    const result = await pointProductService.findAllWithCategory({
      page,
      limit: limit,
      where,
      sort: 'pp.sort ASC'
    })

    res.json(pagination(normalizeList(result.list), result.total, page, limit))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取商品详情
router.get('/products/:id', async (req, res) => {
  try {
    const product = await pointProductService.findByIdWithCategory(req.params.id)
    if (!product) {
      return res.json(error('商品不存在'))
    }
    res.json(success(normalizeItem(product)))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 积分兑换
router.post('/exchange', authenticate, async (req, res) => {
  try {
    const { productId, name, phone } = req.body

    // 获取商品信息
    const product = await pointProductService.findById(productId)
    if (!product) {
      return res.json(error('商品不存在'))
    }

    if (product.stock <= 0) {
      return res.json(error('库存不足'))
    }

    // 获取用户积分
    const points = await userService.getPoints(req.user.userId)
    if (points < product.points) {
      return res.json(error('积分不足'))
    }

    // 扣除积分
    await userService.updatePoints(req.user.userId, product.points, 2) // 2: subtract

    // 减少库存
    await pointProductService.update(product._id, { stock: product.stock - 1 })

    // 创建兑换记录
    const exchangeId = `DH${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`
    const verifyCode = `VC${Date.now().toString().slice(-6)}${Math.random().toString(36).substring(2, 6).toUpperCase()}`
    const exchangeData = {
      exchangeId,
      verifyCode,  // 添加核销码
      user_id: req.user.userId,
      product_id: product._id,
      productName: product.name,
      productImage: product.image,
      points: product.points,
      name,
      phone,
      status: 0
    }
    const exchangeRecord = await pointExchangeRecordService.create(exchangeData)

    // 记录积分明细
    // PointRecordService create
    const pointRecordData = {
      user_id: req.user.userId,
      type: 2, // subtract
      points: product.points,
      source: '积分兑换',
      description: `兑换 ${product.name}`
    }
    await pointRecordService.create(pointRecordData)

    res.json(success({ exchangeId: exchangeRecord.exchangeId || exchangeRecord._id }, '兑换成功'))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 每日行为在同一事务中检查、记账；零积分也标记已参与。
router.post('/sign-in', authenticate, async (req, res) => {
  try {
    const result = await pointRewardService.daily(req.user.userId, 'signInPoints')
    res.json(success(result, result.already ? '今日已签到' : `签到成功，获得${result.points}积分`))
  } catch (err) { res.status(500).json(error(err.message)) }
})

router.post('/share', authenticate, async (req, res) => {
  try {
    const result = await pointRewardService.daily(req.user.userId, 'sharePoints')
    res.json(success(result, result.already ? '今日已分享' : `分享成功，获得${result.points}积分`))
  } catch (err) { res.status(500).json(error(err.message)) }
})

// 获取积分明细
router.get('/records', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, type } = req.query
    if (type !== undefined && !['add', 'subtract'].includes(type)) {
      return res.status(400).json(error('type 必须为 add 或 subtract', 400))
    }
    const where = { user_id: req.user.userId }
    if (type) where.type = type === 'add' ? 1 : 2
    const result = await pointRecordService.findAll({ page, limit, where, sort: 'createTime DESC, _id DESC' })
    const list = result.list.map(row => ({
      ...row,
      type: Number(row.type) === 2 ? 'subtract' : 'add',
      source: row.description || row.source || '系统操作'
    }))
    res.json(pagination(list, result.total, page, limit))
  } catch (err) { res.status(500).json(error(err.message)) }
})

// 获取兑换记录
router.get('/exchange-records', authenticate, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    const where = { user_id: req.user.userId }
    if (status !== undefined) where.status = parseInt(status)

    const result = await pointExchangeRecordService.findAll({
      where,
      page,
      limit: limit,
      sort: 'createTime DESC'
    })

    const records = await Promise.all(result.list.map(record => pointExchangeRecordService.ensureVerifyCode(record)))

    res.json(pagination(normalizeList(records), result.total, page, limit))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 被邀请人只取当前登录身份，不能由请求体指定。
router.post('/invite', authenticate, async (req, res) => {
  try {
    const result = await pointRewardService.invite(req.user.userId, req.body.inviterOpenid)
    res.json(success(result, result.invited ? `邀请成功，双方各获得${result.points}积分` : '邀请码无效或已处理'))
  } catch (err) { res.status(500).json(error(err.message)) }
})

module.exports = router

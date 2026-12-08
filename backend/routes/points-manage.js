const express = require('express')
const router = express.Router()
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const db = require('../db')
const productCategoryService = require('../services/productCategoryService')
const pointProductService = require('../services/pointProductService')
const pointExchangeRecordService = require('../services/pointExchangeRecordService')
const pointRecordService = require('../services/pointRecordService')

router.use(authenticate)
router.use(requireAdmin)

// 商品分类列表
router.get('/categories', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword } = req.query
    const where = {}
    if (keyword) where.name = keyword
    const result = await productCategoryService.findAll({
      page, limit, where, sort: 'sort ASC, createTime DESC'
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/categories', async (req, res) => {
  try {
    const data = req.body
    const result = await productCategoryService.create(data)
    res.json(success(result, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/categories/:id', async (req, res) => {
  try {
    const data = req.body
    const result = await productCategoryService.update(req.params.id, data)
    res.json(success(result, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/categories/:id', async (req, res) => {
  try {
    await productCategoryService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 积分商品列表
router.get('/products', async (req, res) => {
  try {
    const { page = 1, limit = 10, categoryId, keyword } = req.query
    const where = {}
    if (categoryId) where.category_id = categoryId
    if (keyword) where.name = keyword // Simple match

    const result = await pointProductService.findAllWithCategory({
      page, limit, where, sort: 'pp.createTime DESC'
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/products', async (req, res) => {
  try {
    const data = req.body
    const result = await pointProductService.create(data)
    res.json(success(result, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/products/:id', async (req, res) => {
  try {
    const data = req.body
    const result = await pointProductService.update(req.params.id, data)
    res.json(success(result, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/products/:id', async (req, res) => {
  try {
    await pointProductService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 兑换记录列表
router.get('/exchange-records', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, keyword } = req.query
    const where = {}
    if (status !== undefined && status !== '') where.status = parseInt(status)
    if (keyword) where.keyword = keyword

    const result = await pointExchangeRecordService.findAll({
      page, limit, where, sort: 'per.createTime DESC'
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/exchange-records/:id/verify', async (req, res) => {
  try {
    await pointExchangeRecordService.verify(req.params.id)
    res.json(success(null, '核销成功'))
  } catch (err) {
    res.status(err.status || 500).json(error(err.message, err.status || -1))
  }
})

// 积分明细列表
router.get('/point-records', async (req, res) => {
  try {
    const { page = 1, limit = 10, type, keyword, userId } = req.query
    if (type && !['add', 'subtract'].includes(type)) {
      return res.status(400).json(error('type 必须为 add 或 subtract', 400))
    }
    
    // 构建 WHERE 条件
    const conditions = []
    const params = []
    
    if (type) {
      if (type === 'subtract') {
        conditions.push('r.type = 2')
      } else if (type === 'add') {
        conditions.push('r.type = 1')
      }
    }
    
    if (keyword) {
      conditions.push('(u.nickname LIKE ? OR u.phone LIKE ? OR u.memberCode LIKE ?)')
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
    }

    if (userId) {
      conditions.push('r.user_id = ?')
      params.push(userId)
    }
    
    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
    
    // 查询总数
    const countSql = `
      SELECT COUNT(*) as total 
      FROM user_point_logs r
      LEFT JOIN users u ON r.user_id = u._id
      ${whereClause}
    `
    const countResult = await db.query(countSql, params)
    const total = (countResult && countResult[0]) ? countResult[0].total : 0
    
    // 查询数据
    const offset = (page - 1) * limit
    const dataSql = `
      SELECT r._id, r.user_id, r.type, r.points, r.source, r.description, 
             r.createTime, r.operator_id, r.operator_name, r.receipt_image,
             u.nickname as userName, u.phone as userPhone, u.memberCode    
      FROM user_point_logs r
      LEFT JOIN users u ON r.user_id = u._id
      ${whereClause}
      ORDER BY r.createTime DESC
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `
    const rows = await db.query(dataSql, params)
    
    // 转换数据格式
    const list = rows.map(row => {
      let reason = row.description || row.source || '-'
      if (row.operator_name) {
        reason += ` (操作人：${row.operator_name})`
      }
      return {
        ...row,
        type: Number(row.type) === 2 ? 'subtract' : 'add',
        reason: reason
      }
    })
    
    res.json(pagination(list, total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 积分统计
router.get('/statistics', async (req, res) => {
  try {
    const stats = await pointRecordService.getStatistics()
    res.json(success(stats))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 积分趋势（近 N 天）
router.get('/statistics/trend', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90)
    const trend = await pointRecordService.getTrend(days)
    res.json(success(trend))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

const pointRulesService = require('../services/pointRulesService')

router.put('/rules', async (req, res) => {
  try {
    await pointRulesService.save(req.body)
    res.json(success(null, '保存成功'))
  } catch (err) {
    res.status(err.status || 500).json(error(err.message))
  }
})

module.exports = router

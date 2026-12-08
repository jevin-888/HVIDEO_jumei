const express = require('express')
const router = express.Router()
const { authenticate, requireVerifier, hasUserFlag } = require('../middleware/auth')
const userService = require('../services/userService')
const pointExchangeRecordService = require('../services/pointExchangeRecordService')
const { success, error } = require('../utils/response')

function normalizeExchangeCode(raw) {
  let id = decodeURIComponent(String(raw || '').trim())
  if (id.startsWith('EXCHANGE:')) {
    id = id.slice('EXCHANGE:'.length)
  }
  try {
    const url = new URL(id)
    if (url.searchParams.get('type') === 'exchange' && url.searchParams.get('code')) {
      id = url.searchParams.get('code')
    }
  } catch (_) {
    // 普通核销码不是 URL
  }
  return id
}

async function findExchangeRecord(rawId) {
  const id = normalizeExchangeCode(rawId)
  let record = null

  // 1. 优先通过 verifyCode 精确查找
  let result = await pointExchangeRecordService.findAll({
    where: { verifyCode: id },
    limit: 1
  })
  if (result.list.length > 0) {
    record = result.list[0]
  }

  // 2. 如果是EXCHANGE_开头的降级格式，提取后面的ID
  if (!record && id.startsWith('EXCHANGE_')) {
    const exchangeIdPart = id.replace('EXCHANGE_', '')
    result = await pointExchangeRecordService.findAll({
      where: { exchangeId: exchangeIdPart },
      limit: 1
    })
    if (result.list.length > 0) {
      record = result.list[0]
    }
    if (!record && /^\d+$/.test(exchangeIdPart)) {
      record = await pointExchangeRecordService.findById(exchangeIdPart)
    }
  }

  // 3. 通过 exchangeId 查找
  if (!record) {
    result = await pointExchangeRecordService.findAll({
      where: { exchangeId: id },
      limit: 1
    })
    if (result.list.length > 0) {
      record = result.list[0]
    }
  }

  // 4. 如果是纯数字，尝试通过 _id 查找
  if (!record && /^\d+$/.test(id)) {
    record = await pointExchangeRecordService.findById(id)
  }

  return record
}

// 核销兑换记录
router.post('/exchange/:id', authenticate, requireVerifier, async (req, res) => {
  try {
    const { id } = req.params

    const record = await findExchangeRecord(id)
    if (!record) {
      return res.json(error('兑换记录不存在'))
    }

    await pointExchangeRecordService.verify(record._id, req.user.openid)

    res.json(success(null, '核销成功'))
  } catch (err) {
    res.status(err.status || 500).json(error(err.message, err.status || -1))
  }
})

// 扫码获取兑换信息
router.get('/exchange/:id', async (req, res) => {
  try {
    const record = await findExchangeRecord(req.params.id)

    if (!record) {
      return res.json(error('兑换记录不存在或核销码无效'))
    }

    const result = await pointExchangeRecordService.ensureVerifyCode(record)
    res.json(success(result))
  } catch (err) {
    console.error('查询兑换记录错误:', err)
    res.json(error(err.message))
  }
})

// 允许积分管理员或核销员赠送积分
const requireGivePointsAuth = async (req, res, next) => {
  try {
    if (await hasUserFlag(req, 'isPointsAdmin') || await hasUserFlag(req, 'isVerifier')) {
      return next()
    }
    return res.status(403).json({ code: 403, message: '权限不足' })
  } catch (err) {
    return res.status(500).json({ code: 500, message: '权限校验失败' })
  }
}

// 赠送积分
router.post('/give-points', authenticate, requireGivePointsAuth, async (req, res) => {
  try {
    const { userPhone, points, receiptImage } = req.body

    // find user by phone
    const db = require('../db')
    const userRows = await db.query('SELECT * FROM users WHERE phone = ? LIMIT 1', [userPhone])
    const user = userRows[0]

    if (!user) {
      return res.json(error('用户不存在'))
    }

    // Update points
    await userService.updatePoints(user._id, points, 1) // 1: add

    // 获取当前操作人信息
    const operatorRows = await db.query('SELECT * FROM users WHERE openid = ? LIMIT 1', [req.user.openid])
    const operator = operatorRows[0]

    // 先检查user_point_logs表是否有新字段
    let hasNewFields = true
    try {
      await db.query('SELECT operator_id FROM user_point_logs LIMIT 1')
    } catch (err) {
      hasNewFields = false
    }

    if (hasNewFields) {
      // 创建积分记录，包含操作人和小票信息
      await db.query(
        'INSERT INTO user_point_logs (user_id, type, points, source, description, operator_id, operator_name, receipt_image, createTime) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [
          user._id,
          1,
          points,
          '线下消费',
          '线下消费赠送',
          operator ? operator._id : null,
          operator ? (operator.nickname || operator.phone || '') : '',
          receiptImage || ''
        ]
      )
    } else {
      // 兼容旧表结构，只插入基本字段
      await db.query(
        'INSERT INTO user_point_logs (user_id, type, points, source, description, createTime) VALUES (?, ?, ?, ?, ?, NOW())',
        [
          user._id,
          1,
          points,
          '线下消费',
          '线下消费赠送'
        ]
      )
    }

    res.json(success(null, '积分赠送成功'))
  } catch (err) {
    console.error('赠送积分错误:', err)
    res.json(error(err.message))
  }
})

// 核销报名记录 (产品/活动)
router.post('/signup/:id', authenticate, requireVerifier, async (req, res) => {
  try {
    const { id } = req.params
    const { type } = req.body // 'product' 或 'activity'

    if (!type) return res.json(error('缺少核销类型'))

    const db = require('../db')
    const verifyTime = new Date()
    const verifyOpenid = req.user.openid

    if (type === 'product') {
      const rows = await db.query('SELECT * FROM special_product_signups WHERE _id = ?', [id])
      const record = rows[0]
      if (!record) return res.json(error('记录不存在'))
      if (record.status === 3) return res.json(error('该产品已核销'))
      if (record.status !== 1) return res.json(error('该产品当前状态不可核销'))

      await db.query(
        'UPDATE special_product_signups SET status = 3, verifyTime = ?, verifyOpenid = ? WHERE _id = ?',
        [verifyTime, verifyOpenid, id]
      )
    } else if (type === 'activity') {
      const rows = await db.query('SELECT * FROM activity_signups WHERE _id = ?', [id])
      const record = rows[0]
      if (!record) return res.json(error('记录不存在'))
      if (record.status === 3) return res.json(error('该活动已核销'))
      if (record.status !== 1) return res.json(error('该活动当前状态不可核销'))

      await db.query(
        'UPDATE activity_signups SET status = 3, verifyTime = ?, verifyOpenid = ? WHERE _id = ?',
        [verifyTime, verifyOpenid, id]
      )
    } else {
      return res.json(error('不支持的核销类型'))
    }

    res.json(success(null, '核销成功'))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取报名信息 (用于核销前确认)
router.get('/signup/:type/:id', authenticate, requireVerifier, async (req, res) => {
  try {
    const { type, id } = req.params
    const db = require('../db')
    let record

    if (type === 'product') {
      const rows = await db.query(
        'SELECT s.*, p.title as productName FROM special_product_signups s LEFT JOIN special_products p ON s.product_id = p._id WHERE s._id = ?',
        [id]
      )
      record = rows[0]
      if (record) {
        record.type = 'product'
        record.typeName = '特价产品'
        const statusMap = { 0: '待确认', 1: '已确认', 2: '已取消', 3: '已核销' }
        record.statusText = statusMap[record.status] || '待确认'
      }
    } else if (type === 'activity') {
      const rows = await db.query(
        'SELECT s.*, a.title as activityTitle FROM activity_signups s LEFT JOIN activities a ON s.activity_id = a._id WHERE s._id = ?',
        [id]
      )
      record = rows[0]
      if (record) {
        record.type = 'activity'
        record.typeName = '特惠活动'
        record.productName = record.activityTitle
        const statusMap = { 0: '待确认', 1: '已确认', 2: '已取消', 3: '已核销' }
        record.statusText = statusMap[record.status] || '待确认'
      }
    }

    if (!record) return res.json(error('报名记录不存在'))
    res.json(success(record))
  } catch (err) {
    res.json(error(err.message))
  }
})

module.exports = router

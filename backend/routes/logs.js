const express = require('express')
const router = express.Router()
const { authenticate, requireAdmin } = require('../middleware/auth')
const { error, pagination } = require('../utils/response')
const operationLogService = require('../services/operationLogService')
// 获取操作日志列表
router.get('/operations', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, keyword = '', module = '', action = '', startDate, endDate } = req.query
    const result = await operationLogService.findLogs({
      page,
      limit,
      keyword,
      module,
      action,
      startDate,
      endDate
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    console.error('GET /api/logs/operations error:', err.message)
    const isTableMissing = err.code === 'ER_NO_SUCH_TABLE' || (err.message && err.message.includes("doesn't exist"))
    if (isTableMissing) {
      const { page = 1, limit = 20 } = req.query
      return res.json(pagination([], 0, page, limit))
    }
    res.status(500).json(error(err.message))
  }
})

// 获取登录日志列表
router.get('/login', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, keyword = '', startDate, endDate } = req.query
    const result = await operationLogService.findLoginLogs({
      page,
      limit,
      keyword,
      startDate,
      endDate
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    console.error('GET /api/logs/login error:', err.message)
    const isTableMissing = err.code === 'ER_NO_SUCH_TABLE' || (err.message && err.message.includes("doesn't exist"))
    if (isTableMissing) {
      const { page = 1, limit = 20 } = req.query
      return res.json(pagination([], 0, page, limit))
    }
    res.status(500).json(error(err.message))
  }
})

module.exports = router
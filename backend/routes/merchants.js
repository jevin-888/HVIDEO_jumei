const express = require('express')
const router = express.Router()
const merchantService = require('../services/merchantService')
const { success, error, pagination } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')

// 获取商家列表
router.get('/', async (req, res) => {
  try {
    const { floor, status, page = 1, limit = 10 } = req.query
    const where = {}
    // 默认只返回已上架的商家（status=1）
    if (status !== undefined && status !== '') {
      where.status = parseInt(status, 10)
    } else {
      where.status = 1
    }
    if (floor) where.floor = floor

    const result = await merchantService.findAll({
      page,
      limit: limit,
      where,
      sort: 'sort ASC'
    })

    res.json(pagination(normalizeList(result.list), result.total, page, limit))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取商家详情
router.get('/:id', async (req, res) => {
  try {
    const merchant = await merchantService.findById(req.params.id)
    if (!merchant) {
      return res.json(error('商家不存在'))
    }
    res.json(success(normalizeItem(merchant)))
  } catch (err) {
    res.json(error(err.message))
  }
})

module.exports = router

const express = require('express')
const router = express.Router()
const bookingNotice = require('../config/bookingNotice.json')
const { authenticate } = require('../middleware/auth')
const serviceCategoryService = require('../services/serviceCategoryService')
const serviceService = require('../services/serviceService')
const serviceOrderService = require('../services/serviceOrderService')
const { success, error, pagination } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')

// 获取服务分类
router.get('/categories', async (req, res) => {
  try {
    const result = await serviceCategoryService.findAll({
      where: { status: 1 },
      sort: 'sort ASC',
      limit: 100
    })
    res.json(success(normalizeList(result.list)))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取服务列表（与后台管理端数据源一致，仅过滤 status=1）
router.get('/list', async (req, res) => {
  try {
    const { categoryId, keyword, page = 1, limit = 200 } = req.query
    const where = { status: 1 }
    if (categoryId != null && categoryId !== '') where.category_id = categoryId
    if (keyword) where.name = keyword

    const result = await serviceService.findAllWithCategory({
      page,
      limit: Math.min(parseInt(limit, 10) || 200, 500),
      where,
      sort: 's.sort ASC, s._id ASC'
    })
    const list = result.list.map(row => {
      const rawImages = row.images ?? row.Images
      let images = rawImages
      if (typeof rawImages === 'string' && rawImages) {
        try { images = JSON.parse(rawImages) } catch { images = [] }
      }
      if (!Array.isArray(images)) images = []
      const first = images[0]
      const firstImage = first == null ? '' : (typeof first === 'string' ? first : (first.url || first.path || first.src || ''))
      return {
        _id: row._id,
        name: row.name,
        categoryId: row.category_id ?? row.category_Id ?? null,
        categoryName: row.categoryName ?? row.categoryname ?? null,
        price: row.price,
        duration: row.duration,
        description: row.description,
        images,
        firstImage,
        sort: row.sort,
        showOnHome: row.showOnHome ?? 1,
        status: row.status,
        createTime: row.createTime
      }
    })
    res.json(pagination(normalizeList(list), result.total, page, limit))
  } catch (err) {
    res.json(error(err.message))
  }
})

// ========== 订单相关路由 (必须在 /:id 之前) ==========

// 获取用户订单列表
router.get('/orders', authenticate, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    const userId = req.user.userId
    if (!userId) return res.status(403).json(error('需要客户账号权限', 403))
    
    
    const where = { user_id: userId }
    if (status !== undefined) where.status = parseInt(status)

    const result = await serviceOrderService.findAll({
      page: parseInt(page),
      limit: parseInt(limit),
      where,
      sort: 'createTime DESC'
    })
    

    res.json(pagination(normalizeList(result.list), result.total, page, limit))
  } catch (err) {
    console.error('查询订单列表失败:', err)
    res.json(error(err.message))
  }
})

// 创建服务订单
router.post('/orders', authenticate, async (req, res) => {
  try {
    if (!req.user.userId) return res.status(403).json(error('需要客户账号权限', 403))
    const { serviceId, name, phone, address, serviceTime, images, remark, noticeAccepted, noticeVersion } = req.body

    // 配套发布期间仅允许完全没有确认字段的旧客户端；默认严格要求确认。
    const noticeProvided = noticeAccepted !== undefined || noticeVersion !== undefined
    const noticeRequired = process.env.BOOKING_NOTICE_REQUIRED !== 'false'
    if ((noticeRequired || noticeProvided) && (noticeAccepted !== true || noticeVersion !== bookingNotice.version)) {
      return res.status(400).json(error('请阅读并同意当前版本的《下单须知》', 400))
    }

    if (remark != null && (typeof remark !== 'string' || remark.length > 500)) return res.status(400).json(error('留言最多500字', 400))

    const numericServiceId = Number(serviceId)
    if (!Number.isSafeInteger(numericServiceId) || numericServiceId <= 0) {
      return res.status(400).json(error('无效的服务ID', 400))
    }
    const service = await serviceService.findById(numericServiceId)
    if (!service) return res.status(404).json(error('服务不存在', 404))
    if (Number(service.status) !== 1) return res.status(400).json(error('服务已下架', 400))

    // 日期选择器提交“月日 + 时间段”；使用起始时间存储预约时间。
    let appointmentTime = null
    if (typeof serviceTime === 'string') {
      const match = serviceTime.match(/(\d+)月(\d+)日.*?(\d+):(\d+)/)
      if (match) {
        const [, month, day, hour, minute] = match.map(Number)
        const now = new Date()
        const date = new Date(now.getFullYear(), month - 1, day, hour, minute, 0)
        if (date < now) date.setFullYear(now.getFullYear() + 1)
        if (date.getMonth() === month - 1 && date.getDate() === day && hour < 24 && minute < 60) appointmentTime = date
      }
    }

    const orderData = {
      user_id: req.user.userId,
      service_id: service._id,
      serviceName: service.name,
      serviceImage: service.images && Array.isArray(service.images) ? service.images[0] : '',
      servicePrice: service.price,
      orderNo: `FW${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      amount: service.price,
      status: 0,
      contactName: name,
      contactPhone: phone,
      remark: String(remark || '').trim()
    }

    // 只在有有效预约时间时才添加 appointmentTime 字段
    if (appointmentTime) {
      orderData.appointmentTime = appointmentTime
    }

    // 只在有地址时才添加 address 字段
    if (address) {
      orderData.address = address
    }

    if (Array.isArray(images) && images.length) {
      if (!(await serviceOrderService.getTableColumns()).includes('images')) {
        return res.status(503).json(error('问题照片存档暂不可用，请稍后再试', 503))
      }
      orderData.images = images
    }

    if (noticeProvided) {
      const columns = await serviceOrderService.getTableColumns()
      if (!['noticeVersion', 'noticeAcceptedAt', 'noticeSnapshot'].every(column => columns.includes(column))) {
        return res.status(503).json(error('预约服务更新中，请稍后再试', 503))
      }
      Object.assign(orderData, {
        noticeVersion: bookingNotice.version,
        noticeAcceptedAt: new Date(),
        noticeSnapshot: JSON.stringify(bookingNotice)
      })
    }
    const order = await serviceOrderService.create(orderData)

    res.json(success({ orderId: order._id, orderNo: order.orderNo }, '预约成功'))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取用户订单详情(小程序用)
router.get('/orders/:id', authenticate, async (req, res) => {
  try {
    const order = await serviceOrderService.findByIdWithDetails(req.params.id)
    if (!order) return res.status(404).json(error('订单不存在', 404))
    if (Number(order.user_id) !== Number(req.user.userId)) {
      return res.status(403).json(error('无权查看该订单', 403))
    }
    res.json(success(normalizeItem(order)))
  } catch (err) { res.status(500).json(error(err.message)) }
})

router.post('/orders/:id/review', authenticate, async (req, res) => {
  try {
    const { rating, review } = req.body || {}
    const ratingNum = parseInt(rating, 10)
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json(error('请选择1-5星评分', 400))
    }
    const content = String(review || '').trim()
    if (!content) {
      return res.status(400).json(error('请输入评价内容', 400))
    }

    const order = await serviceOrderService.findById(req.params.id)
    if (!order) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (order.user_id !== req.user.userId) {
      return res.status(403).json(error('无权评价该订单', 403))
    }
    if (order.status !== 5) {
      return res.status(400).json(error('订单完成后才能评价', 400))
    }
    if (order.review) {
      return res.status(400).json(error('该订单已评价', 400))
    }

    const updated = await serviceOrderService.update(req.params.id, {
      rating: ratingNum,
      review: content
    })
    res.json(success(normalizeItem(updated), '评价成功'))
  } catch (err) {
    console.error('提交订单评价失败:', err)
    res.status(500).json(error(err.message || '评价失败'))
  }
})

router.put('/orders/:id/complete', authenticate, async (req, res) => {
  try {
    const order = await serviceOrderService.findById(req.params.id)
    if (!order) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (order.user_id !== req.user.userId) {
      return res.status(403).json(error('无权操作该订单', 403))
    }
    if (order.status === 5) {
      return res.json(success(normalizeItem(order), '订单已完成'))
    }
    if (order.status !== 3 && order.status !== 4) {
      return res.status(400).json(error('当前订单状态不能完成', 400))
    }
    if (order.status === 3 && serviceOrderService.requiresRepairPhotos(order)) {
      return res.status(400).json(error('请等待维修师傅存档维修照片', 400))
    }
    const updated = await serviceOrderService.updateIfCurrent(order, {
      status: 5,
      completeTime: new Date()
    })
    if (!updated) return res.status(409).json(error('订单状态已更新，请刷新后重试', 409))
    res.json(success(normalizeItem(updated), '订单已完成'))
  } catch (err) {
    console.error('完成订单失败:', err)
    res.status(500).json(error(err.message || '操作失败'))
  }
})

// ========== 服务详情路由 (必须在最后,避免匹配 /orders 等路径) ==========

// 获取服务详情
router.get('/:id', async (req, res) => {
  try {
    const service = await serviceService.findById(req.params.id)
    if (!service) {
      return res.json(error('服务不存在'))
    }
    res.json(success({ ...normalizeItem(service), bookingNotice }))
  } catch (err) {
    res.json(error(err.message))
  }
})

module.exports = router

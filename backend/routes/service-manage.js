const express = require('express')
const router = express.Router()
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const serviceCategoryService = require('../services/serviceCategoryService')
const serviceService = require('../services/serviceService')
const serviceOrderService = require('../services/serviceOrderService')

router.use(authenticate)
router.use(requireAdmin)

// 服务分类列表
router.get('/categories', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword } = req.query
    const where = {}
    if (keyword) where.name = keyword
    const result = await serviceCategoryService.findAll({
      page, limit, where, sort: 'sort ASC, createTime DESC'
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// service_categories 表字段：name, icon, sort, status（无 updateTime/createTime 可更新）
const CATEGORY_FIELDS = ['name', 'icon', 'sort', 'status']

function sanitizeCategoryPayload(body) {
  const { _id, ...rest } = body
  const data = {}
  for (const key of CATEGORY_FIELDS) {
    if (rest[key] === undefined) continue
    if (key === 'sort' || key === 'status') {
      const n = parseInt(rest[key], 10)
      data[key] = Number.isNaN(n) ? (key === 'status' ? 1 : 0) : n
    } else {
      data[key] = rest[key]
    }
  }
  return data
}

router.post('/categories', async (req, res) => {
  try {
    const data = sanitizeCategoryPayload(req.body)
    const result = await serviceCategoryService.create(data)
    res.json(success(result, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/categories/:id', async (req, res) => {
  try {
    const data = sanitizeCategoryPayload(req.body)
    const result = await serviceCategoryService.update(req.params.id, data)
    res.json(success(result, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/categories/:id', async (req, res) => {
  try {
    await serviceCategoryService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 服务列表（带分类名称，供表格「分类」列展示）
router.get('/services', async (req, res) => {
  try {
    const { page = 1, limit = 10, category_id, keyword } = req.query
    const where = {}
    if (category_id != null && category_id !== '') where.category_id = category_id
    if (keyword) where.name = keyword

    const result = await serviceService.findAllWithCategory({
      page,
      limit,
      where,
      sort: 's.createTime DESC'
    })
    const list = result.list.map((row) => ({
      _id: row._id,
      name: row.name,
      category_id: row.category_id ?? row.category_Id ?? null,
      categoryName: row.categoryName ?? row.categoryname ?? row.category_name ?? null,
      price: row.price,
      duration: row.duration,
      description: row.description,
      images: row.images,
      sort: row.sort,
        showOnHome: row.showOnHome ?? 1,
      status: row.status,
      createTime: row.createTime,
      updateTime: row.updateTime
    }))
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate')
    res.json(pagination(list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 服务表允许写入的字段（不包含 categoryName：分类名由 JOIN 返回，表可能无此列）
const SERVICE_FIELDS = ['name', 'category_id', 'price', 'duration', 'description', 'images', 'sort', 'status', 'showOnHome']
const INT_FIELDS = ['category_id', 'duration', 'sort', 'status', 'showOnHome']

function sanitizeServicePayload(body) {
  const { _id, ...rest } = body
  const data = {}
  for (const key of SERVICE_FIELDS) {
    if (rest[key] === undefined) continue
    if (key === 'images') {
      const v = rest.images
      data.images = (Array.isArray(v) || (typeof v === 'object' && v !== null)) ? JSON.stringify(v) : v
    } else if (INT_FIELDS.includes(key)) {
      const v = rest[key]
      if (v === '' || v === undefined) data[key] = null
      else { const n = parseInt(v, 10); data[key] = Number.isNaN(n) ? null : n }
    } else if (key === 'price') {
      const v = rest.price
      if (v === '' || v === undefined) data.price = null
      else { const n = parseFloat(v); data.price = Number.isNaN(n) ? null : n }
    } else {
      data[key] = rest[key]
    }
  }
  return data
}

router.post('/services', async (req, res) => {
  try {
    const data = sanitizeServicePayload(req.body)
    const result = await serviceService.create(data)
    res.json(success(result, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/services/:id', async (req, res) => {
  try {
    const data = sanitizeServicePayload(req.body)
    const result = await serviceService.update(req.params.id, data)
    res.json(success(result, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/services/:id', async (req, res) => {
  try {
    await serviceService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 服务订单列表
router.get('/orders', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, orderNo, phone } = req.query
    const where = { orderNo, phone }
    if (status !== undefined && status !== '') where.status = Number(status)
    const result = await serviceOrderService.findAll({ page, limit, where })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) { res.status(500).json(error(err.message)) }
})

router.put('/orders/:id', async (req, res) => {
  try {
    const { status, finalPrice, remark, managerOpenid, repairman_id, repairmanName, repairmanPhone, repairmanSpecialty } = req.body
    const order = await serviceOrderService.findById(req.params.id)
    if (!order) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (status !== undefined) {
      const nextStatus = Number(status)
      if (order.status === 0 && nextStatus !== 1 && nextStatus !== 6) {
        return res.status(400).json(error('待接单订单只能派单或取消', 400))
      }
      if (order.status === 1 && nextStatus !== 6) {
        return res.status(400).json(error('已接单订单只能取消', 400))
      }
      if (order.status === 2 && nextStatus !== 3 && nextStatus !== 6) {
        return res.status(400).json(error('维修中订单只能改为待付款或取消', 400))
      }
      if (order.status === 3 && nextStatus !== 5 && nextStatus !== 6) {
        return res.status(400).json(error('待付款订单只能完成或取消', 400))
      }
      if (nextStatus === 4) {
        return res.status(400).json(error('后台不维护待评价状态', 400))
      }
      if (order.status === 5 || order.status === 6) {
        return res.status(400).json(error('当前订单状态不能修改', 400))
      }
      if (nextStatus === 1 && !repairman_id) {
        return res.status(400).json(error('派单必须选择维修师傅', 400))
      }
      if ((nextStatus === 3 || nextStatus === 5) && serviceOrderService.requiresRepairPhotos(order)) {
        return res.status(400).json(error('请由维修师傅先存档维修前和维修后的照片', 400))
      }
    }
    const update = {}
    if (status !== undefined) update.status = Number(status)
    if (finalPrice !== undefined) update.finalPrice = finalPrice
    if (remark !== undefined) update.remark = remark
    if (managerOpenid !== undefined) update.managerOpenid = managerOpenid
    if (repairman_id !== undefined) update.repairman_id = repairman_id
    if (repairmanName !== undefined) update.repairmanName = repairmanName
    if (repairmanPhone !== undefined) update.repairmanPhone = repairmanPhone
    if (repairmanSpecialty !== undefined) update.repairmanSpecialty = repairmanSpecialty
    if (update.status === 5 || update.status === 6) update.completeTime = new Date()

    if (status === undefined) {
      await serviceOrderService.update(req.params.id, update)
    } else if (!await serviceOrderService.updateIfCurrent(order, update)) {
      return res.status(409).json(error('订单状态已更新，请刷新后重试', 409))
    }
    res.json(success(null, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 服务评价列表
router.get('/reviews', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query
    const result = await serviceOrderService.getReviews({ page, limit })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/reviews/:id', async (req, res) => {
  try {
    await serviceOrderService.deleteReview(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router

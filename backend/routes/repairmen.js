const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const path = require('path')
const { stat } = require('fs/promises')
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const { generateToken } = require('../utils/jwt')
const db = require('../db')
const repairmanService = require('../services/repairmanService')
const serviceOrderService = require('../services/serviceOrderService')
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, '../uploads')

const assertRequiredColumns = async (tableName, requiredFields) => {
  const cols = await db.query(`DESCRIBE ${tableName}`)
  const fields = cols.map(c => c.Field)
  const missing = requiredFields.filter(field => !fields.includes(field))
  if (missing.length > 0) {
    throw new Error(`数据库表 ${tableName} 缺少字段: ${missing.join(', ')}，请先执行 backend/db/production-fix-20260629.sql`)
  }
}

const ensureRepairmanAuthFields = () => assertRequiredColumns('repairmen', ['password', 'specialty', 'status'])

const ensureServiceOrderPaymentFields = () => assertRequiredColumns('service_orders', ['paymentMethod'])
const requireRepairman = (req, res, next) => {
  if (!req.user || !req.user.isRepairman) {
    return res.status(403).json(error('需要维修师傅权限', 403))
  }
  next()
}

router.post('/register', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { name, phone, password, specialty } = req.body || {}
    if (!name || !phone || !password) {
      return res.status(400).json(error('姓名、手机号和密码不能为空', 400))
    }
    const existed = await repairmanService.findOne({ phone })
    if (existed) {
      return res.status(400).json(error('该手机号已注册', 400))
    }
    const hashed = await bcrypt.hash(String(password), 10)
    const repairman = await repairmanService.create({ name, phone, password: hashed, specialty, status: 1 })
    const token = generateToken({ repairmanId: repairman._id, phone, isRepairman: true })
    res.json(success({ token, repairman: { _id: repairman._id, name, phone, specialty, status: 1 } }, '注册成功'))
  } catch (err) {
    res.status(500).json(error(err.message || '注册失败'))
  }
})

router.post('/login', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { phone, password } = req.body || {}
    if (!phone || !password) {
      return res.status(400).json(error('手机号和密码不能为空', 400))
    }
    const repairman = await repairmanService.findOne({ phone })
    if (!repairman || !repairman.password) {
      return res.status(400).json(error('手机号或密码错误', 400))
    }
    const matched = await bcrypt.compare(String(password), repairman.password)
    if (!matched) {
      return res.status(400).json(error('手机号或密码错误', 400))
    }
    if (repairman.status !== 1) {
      return res.status(403).json(error('账号已停用', 403))
    }
    const token = generateToken({ repairmanId: repairman._id, phone: repairman.phone, isRepairman: true })
    res.json(success({
      token,
      repairman: {
        _id: repairman._id,
        name: repairman.name,
        phone: repairman.phone,
        specialty: repairman.specialty,
        status: repairman.status
      }
    }, '登录成功'))
  } catch (err) {
    res.status(500).json(error(err.message || '登录失败'))
  }
})

router.put('/me/password', authenticate, requireRepairman, async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { oldPassword, newPassword } = req.body || {}
    if (!oldPassword || !newPassword) {
      return res.status(400).json(error('原密码和新密码不能为空', 400))
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json(error('新密码至少6位', 400))
    }
    const repairman = await repairmanService.findById(req.user.repairmanId)
    if (!repairman || !repairman.password) {
      return res.status(404).json(error('账号不存在', 404))
    }
    const matched = await bcrypt.compare(String(oldPassword), repairman.password)
    if (!matched) {
      return res.status(400).json(error('原密码错误', 400))
    }
    await repairmanService.update(req.user.repairmanId, {
      password: await bcrypt.hash(String(newPassword), 10)
    })
    res.json(success(null, '密码修改成功'))
  } catch (err) {
    res.status(500).json(error(err.message || '修改失败'))
  }
})

router.get('/me/orders', authenticate, requireRepairman, async (req, res) => {
  try {
    await ensureServiceOrderPaymentFields()
    const { status } = req.query
    const conditions = ['so.repairman_id = ?']
    const params = [req.user.repairmanId]
    if (status !== undefined && status !== '') {
      conditions.push('so.status = ?')
      params.push(Number(status))
    }
    const list = await db.query(
      `SELECT so.*
       FROM service_orders so
       WHERE ${conditions.join(' AND ')}
       ORDER BY so.createTime DESC`,
      params
    )
    res.json(success(list.map(row => serviceOrderService.normalizeRow(row))))
  } catch (err) {
    res.status(500).json(error(err.message || '获取订单失败'))
  }
})

router.put('/me/orders/:id/start', authenticate, requireRepairman, async (req, res) => {
  try {
    const order = await serviceOrderService.findById(req.params.id)
    if (!order || Number(order.repairman_id) !== Number(req.user.repairmanId)) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (order.status !== 1) {
      return res.status(400).json(error('只有已接单订单才能进入作业中', 400))
    }
    const updated = await serviceOrderService.updateIfCurrent(order, { status: 2 })
    if (!updated) return res.status(409).json(error('订单状态已更新，请刷新后重试', 409))
    res.json(success(updated, '已进入作业中'))
  } catch (err) {
    res.status(500).json(error(err.message || '操作失败'))
  }
})

router.put('/me/orders/:id/repair-photos', authenticate, requireRepairman, async (req, res) => {
  try {
    const { stage, url } = req.body || {}
    const field = stage === 'before' ? 'repairBeforeImage' : stage === 'after' ? 'repairAfterImage' : null
    const filename = typeof url === 'string' && /^\/api\/uploads\/(\d+-[a-z0-9]+\.(?:jpe?g|png|gif|webp))$/i.exec(url)?.[1]
    if (!field || !filename) return res.status(400).json(error('请选择有效的维修照片', 400))

    const order = await serviceOrderService.findById(req.params.id)
    if (!order || Number(order.repairman_id) !== Number(req.user.repairmanId)) {
      return res.status(404).json(error('订单不存在', 404))
    }
    const canSave = order.status === 2 || (order.status === 1 && stage === 'before') ||
      (order.status === 3 && !order[field])
    if (!canSave) return res.status(400).json(error('当前订单状态不能修改该维修照片', 400))
    const otherField = stage === 'before' ? 'repairAfterImage' : 'repairBeforeImage'
    if (order[otherField] === url) return res.status(400).json(error('请分别拍摄维修前和维修后的照片', 400))
    const file = await stat(path.join(uploadsDir, filename)).catch(err => {
      if (err.code !== 'ENOENT') throw err
      return null
    })
    if (!file?.isFile()) {
      return res.status(400).json(error('照片文件不存在，请重新拍摄上传', 400))
    }

    const updated = await serviceOrderService.updateIfCurrent(order, { [field]: url }, {
      repairBeforeImage: order.repairBeforeImage || null,
      repairAfterImage: order.repairAfterImage || null
    })
    if (!updated) return res.status(409).json(error('订单已更新，请刷新后重试', 409))
    res.json(success(updated, '维修照片已存档'))
  } catch (err) {
    res.status(500).json(error(err.message || '存档失败'))
  }
})

router.put('/me/orders/:id/finish', authenticate, requireRepairman, async (req, res) => {
  try {
    await ensureServiceOrderPaymentFields()
    const { paymentMethod } = req.body || {}
    const order = await serviceOrderService.findById(req.params.id)
    if (!order || Number(order.repairman_id) !== Number(req.user.repairmanId)) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (order.status === 5) return res.json(success(order, '作业已完成'))
    if (order.status !== 3) return res.status(400).json(error('请先将订单转为待付款', 400))
    if (serviceOrderService.requiresRepairPhotos(order)) {
      return res.status(400).json(error('请先存档维修前和维修后的照片', 400))
    }
    const updated = await serviceOrderService.updateIfCurrent(order, {
      status: 5,
      completeTime: new Date(),
      paymentMethod: paymentMethod || order.paymentMethod || 'qrcode'
    })
    if (!updated) return res.status(409).json(error('订单状态已更新，请刷新后重试', 409))
    res.json(success(updated, '作业已完成'))
  } catch (err) {
    res.status(500).json(error(err.message || '操作失败'))
  }
})

router.put('/me/orders/:id/pending-pay', authenticate, requireRepairman, async (req, res) => {
  try {
    await ensureServiceOrderPaymentFields()
    const { paymentMethod } = req.body || {}
    const order = await serviceOrderService.findById(req.params.id)
    if (!order || Number(order.repairman_id) !== Number(req.user.repairmanId)) {
      return res.status(404).json(error('订单不存在', 404))
    }
    if (order.status !== 2 && order.status !== 3) {
      return res.status(400).json(error('只有作业中订单才能转待付款', 400))
    }
    if (serviceOrderService.requiresRepairPhotos(order)) {
      return res.status(400).json(error('请先存档维修前和维修后的照片', 400))
    }
    if (order.status === 3) return res.json(success(order, '已是待付款'))
    const updated = await serviceOrderService.updateIfCurrent(order, {
      status: 3,
      paymentMethod: paymentMethod || 'qrcode'
    })
    if (!updated) return res.status(409).json(error('订单状态已更新，请刷新后重试', 409))
    res.json(success(updated, '已转为待付款'))
  } catch (err) {
    res.status(500).json(error(err.message || '操作失败'))
  }
})

router.use(authenticate)
router.use(requireAdmin)

// 获取维修员列表
router.get('/', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { page = 1, limit = 10, keyword, status } = req.query
    const result = await repairmanService.findAll({ page, limit, keyword, status })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 获取所有正常状态的维修员(不分页，用于下拉列表)
router.get('/all', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const result = await repairmanService.findAll({ page: 1, limit: 1000, status: 1 })
    res.json(success(result.list))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 新增维修员
router.post('/', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { name, phone, password, specialty, status = 1 } = req.body
    if (!name || !phone) {
      return res.status(400).json(error('姓名和手机号不能为空'))
    }
    const payload = { name, phone, specialty, status }
    if (password) {
      payload.password = await bcrypt.hash(String(password), 10)
    }
    await repairmanService.create(payload)
    res.json(success(null, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 更新维修员
router.put('/:id', async (req, res) => {
  try {
    await ensureRepairmanAuthFields()
    const { name, phone, password, specialty, status } = req.body
    const update = {}
    if (name !== undefined) update.name = name
    if (phone !== undefined) update.phone = phone
    if (password !== undefined && password !== '') update.password = await bcrypt.hash(String(password), 10)
    if (specialty !== undefined) update.specialty = specialty
    if (status !== undefined) update.status = status
    
    await repairmanService.update(req.params.id, update)
    res.json(success(null, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 删除维修员
router.delete('/:id', async (req, res) => {
  try {
    await repairmanService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router

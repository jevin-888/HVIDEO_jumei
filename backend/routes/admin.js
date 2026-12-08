const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const departmentService = require('../services/departmentService')
const adminService = require('../services/adminService')
const roleService = require('../services/roleService')
const configService = require('../services/configService')
const userService = require('../services/userService')
const bannerService = require('../services/bannerService')
const mallInfoService = require('../services/mallInfoService')
const merchantService = require('../services/merchantService')
const databaseService = require('../services/databaseService')
const db = require('../db')

// 所有管理后台接口都需要管理员权限
router.use(authenticate)
router.use(requireAdmin)

// ========== 数据库管理 ==========
router.get('/database/backups', async (req, res) => {
  try {
    const list = await databaseService.getBackups()
    res.json(success(list))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/database/backup', async (req, res) => {
  try {
    const result = await databaseService.backup()
    res.json(success(result, '备份成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/database/restore', async (req, res) => {
  try {
    const { fileName } = req.body
    if (!fileName) return res.status(400).json(error('请选择备份文件'))
    await databaseService.restore(fileName)
    res.json(success(null, '数据库已还原'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/database/backups/:fileName', async (req, res) => {
  try {
    await databaseService.deleteBackup(req.params.fileName)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 部门管理 ==========
router.get('/departments', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '' } = req.query
    const result = await departmentService.findAll({
      page,
      limit,
      where: keyword ? { name: keyword } : {}
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/departments', async (req, res) => {
  try {
    const data = req.body
    const created = await departmentService.create({
      name: data.name,
      description: data.description || null,
      parentId: data.parentId ?? 0,
      sort: data.sort ?? 0
    })
    res.json(success(created, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/departments/:id', async (req, res) => {
  try {
    const data = req.body
    const updateData = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.description !== undefined) updateData.description = data.description
    if (data.parentId !== undefined) updateData.parentId = data.parentId
    if (data.sort !== undefined) updateData.sort = data.sort
    if (Object.keys(updateData).length === 0) {
      return res.json(success(await departmentService.findById(req.params.id), '操作成功'))
    }
    const updated = await departmentService.update(req.params.id, updateData)
    res.json(success(updated, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/departments/:id', async (req, res) => {
  try {
    await departmentService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 角色管理 ==========
router.get('/roles', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '', status } = req.query
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.max(1, Math.min(parseInt(limit, 10) || 10, 500))
    const offset = (pageNum - 1) * limitNum
    const conditions = []
    const params = []

    if (keyword) {
      conditions.push('(name LIKE ? OR code LIKE ? OR description LIKE ?)')
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
    }
    if (status !== undefined && status !== '') {
      conditions.push('status = ?')
      params.push(parseInt(status, 10))
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const countRows = await db.query(`SELECT COUNT(*) AS total FROM roles ${whereClause}`, params)
    const rows = await db.query(
      `SELECT * FROM roles ${whereClause} ORDER BY sort ASC, createTime DESC LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    )
    const list = rows.map(normalizeRole)
    res.json(pagination(list, countRows[0]?.total || 0, pageNum, limitNum))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/roles', async (req, res) => {
  try {
    const data = req.body
    const created = await roleService.create({
      name: data.name,
      code: data.code || data.name,
      description: data.description || null,
      permissions: Array.isArray(data.permissions) ? data.permissions : [],
      status: data.status !== undefined ? data.status : 1,
      sort: data.sort ?? 0
    })
    res.json(success(normalizeRole(created), '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/roles/:id', async (req, res) => {
  try {
    const data = req.body
    const updateData = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.code !== undefined) updateData.code = data.code
    if (data.description !== undefined) updateData.description = data.description
    if (data.permissions !== undefined) updateData.permissions = Array.isArray(data.permissions) ? data.permissions : []
    if (data.status !== undefined) updateData.status = data.status
    if (data.sort !== undefined) updateData.sort = data.sort
    if (Object.keys(updateData).length === 0) {
      return res.json(success(normalizeRole(await roleService.findById(req.params.id)), '操作成功'))
    }
    const updated = await roleService.update(req.params.id, updateData)
    res.json(success(normalizeRole(updated), '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/roles/:id', async (req, res) => {
  try {
    await roleService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

function normalizeRole(role) {
  if (!role) return role
  const out = { ...role }
  if (typeof out.permissions === 'string') {
    try {
      out.permissions = JSON.parse(out.permissions)
    } catch {
      out.permissions = []
    }
  }
  if (!Array.isArray(out.permissions)) out.permissions = []
  if (out.status === undefined || out.status === null) out.status = 1
  return out
}

// ========== 管理员管理 ==========
router.get('/admins', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '' } = req.query
    const where = keyword ? { username: keyword } : {}
    const result = await adminService.findAll({
      page,
      limit,
      where,
      sort: 'createTime DESC'
    })
    const list = result.list.map(a => {
      const { password, ...rest } = a
      return rest
    })
    res.json(pagination(list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/admins', async (req, res) => {
  try {
    const data = req.body
    if (!data.username || !data.password) {
      return res.status(400).json(error('用户名和密码不能为空', 400))
    }
    // 禁止把密码当作姓名保存，避免登录后右上角误显示密码
    const name = (data.name && String(data.name).trim() && String(data.name) !== String(data.password))
      ? data.name
      : null
    const hashed = await bcrypt.hash(String(data.password), 10)
    const created = await adminService.create({
      username: data.username,
      password: hashed,
      name,
      role: data.role || 'admin',
      department_id: data.department_id ?? null,
      avatar: data.avatar || null,
      status: data.status !== undefined ? data.status : 1
    })
    const { password, ...rest } = created
    res.json(success(rest, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/admins/:id', async (req, res) => {
  try {
    const data = req.body
    const updateData = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.role !== undefined) updateData.role = data.role
    if (data.department_id !== undefined) updateData.department_id = data.department_id
    if (data.avatar !== undefined) updateData.avatar = data.avatar
    if (data.status !== undefined) updateData.status = data.status
    if (data.password !== undefined && data.password !== '') {
      updateData.password = await bcrypt.hash(String(data.password), 10)
    }
    if (Object.keys(updateData).length === 0) {
      const admin = await adminService.findById(req.params.id)
      const { password, ...rest } = admin || {}
      return res.json(success(rest, '操作成功'))
    }
    const updated = await adminService.update(req.params.id, updateData)
    const { password, ...rest } = updated
    res.json(success(rest, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/admins/:id', async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json(error('不能删除当前登录账号', 400))
    }
    await adminService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 首页统计 ==========
router.get('/stats', async (req, res) => {
  try {
    const [u] = await db.query('SELECT COUNT(*) as total FROM users')
    const [m] = await db.query('SELECT COUNT(*) as total FROM merchants')
    const [o] = await db.query('SELECT COUNT(*) as total FROM service_orders')
    const [p] = await db.query('SELECT COALESCE(SUM(points), 0) as total FROM users')
    res.json(success({
      totalUsers: (u && u.total) || 0,
      totalMerchants: (m && m.total) || 0,
      totalOrders: (o && o.total) || 0,
      totalPoints: (p && p.total) || 0
    }))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 系统配置 ==========
router.get('/config', async (req, res) => {
  try {
    const config = await configService.getAll()
    res.json(success(config))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/config', async (req, res) => {
  try {
    const data = req.body
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(400).json(error('配置格式错误', 400))
    }
    if ('point_rules' in data) return res.status(400).json(error('积分规则请使用 /api/points-manage/rules', 400))
    for (const [key, value] of Object.entries(data)) {
      await configService.set(key, value)
    }
    const config = await configService.getAll()
    res.json(success(config, '保存成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 平台管理 ==========
router.get('/platform/info', async (req, res) => {
  try {
    const result = await mallInfoService.findAll({ limit: 1 })
    let info = result.list[0] || null
    if (!info) {
      info = await mallInfoService.create({
        name: '',
        phone: '',
        address: '',
        description: '',
        businessHours: ''
      })
    }
    res.json(success(info, '操作成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/platform/info', async (req, res) => {
  try {
    const data = req.body
    const coordinates = {}
    if (data.latitude !== undefined || data.longitude !== undefined) {
      if (data.latitude === undefined || data.longitude === undefined) {
        return res.status(400).json(error('经度和纬度必须同时提交', 400))
      }
      const values = [data.latitude, data.longitude]
      const empty = values.map(value => value == null || (typeof value === 'string' && value.trim() === ''))
      if (empty.every(Boolean)) {
        coordinates.latitude = null
        coordinates.longitude = null
      } else if (empty.some(Boolean) || values.some((value, index) =>
        !['number', 'string'].includes(typeof value) ||
        !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(value).trim()) ||
        !Number.isFinite(Number(value)) || Math.abs(Number(value)) > (index === 0 ? 90 : 180)
      )) {
        return res.status(400).json(error('请同时填写有效经纬度：经度 -180 至 180，纬度 -90 至 90', 400))
      } else {
        coordinates.latitude = Number(data.latitude)
        coordinates.longitude = Number(data.longitude)
      }
    }
    const listResult = await mallInfoService.findAll({ limit: 1 })
    let info = listResult.list[0] || null
    const updateData = {
      name: data.name ?? data.platformName,
      logo: data.logo,
      address: data.address,
      phone: data.phone ?? data.servicePhone,
      description: data.description,
      businessHours: data.businessHours,
      ...coordinates
    }
    if (info) {
      await mallInfoService.update(info._id, updateData)
      info = await mallInfoService.findById(info._id)
    } else {
      info = await mallInfoService.create(updateData)
    }
    res.json(success(info, '保存成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.get('/banners', async (req, res) => {
  try {
    const { page = 1, limit = 10, type, status } = req.query
    const query = {}
    if (type) query.type = type
    const statusNum = parseInt(status, 10)
    if (status !== undefined && status !== '' && !Number.isNaN(statusNum)) {
      query.status = statusNum
    }
    const result = await bannerService.findAll({ page, limit, where: query, sort: 'sort ASC' })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/banners', async (req, res) => {
  try {
    const data = req.body
    const result = await bannerService.create(data)
    res.json(success(result, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/banners/:id', async (req, res) => {
  try {
    const data = req.body
    const result = await bannerService.update(req.params.id, data)
    res.json(success(result, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/banners/:id', async (req, res) => {
  try {
    await bannerService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 会员管理 ==========
router.get('/members', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '' } = req.query

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.max(1, Math.min(parseInt(limit, 10) || 10, 500))
    const offset = (pageNum - 1) * limitNum
    
    let whereClause = '1=1'
    const params = []
    
    if (keyword) {
      // 支持昵称、手机号或编号模糊搜索
      whereClause += ' AND (nickname LIKE ? OR phone LIKE ? OR memberCode LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
    }
    
    // 查询总数
    const countSql = `SELECT COUNT(*) as total FROM users WHERE ${whereClause}`
    const countResult = await db.query(countSql, params)
    const total = countResult[0]?.total || 0
    
    // 查询列表
    const sql = `SELECT * FROM users WHERE ${whereClause} ORDER BY createTime DESC LIMIT ${limitNum} OFFSET ${offset}`
    const list = await db.query(sql, params)
    
    
    res.json(pagination(list, total, pageNum, limitNum))
  } catch (err) {
    console.error('[会员搜索] 错误:', err)
    res.status(500).json(error(err.message))
  }
})

router.get('/members/:id', async (req, res) => {
  try {
    const user = await userService.findById(req.params.id)
    if (!user) {
      return res.status(404).json(error('用户不存在', 404))
    }
    res.json(success({
      user: {
        _id: user._id,
        openid: user.openid,
        nickName: user.nickname,
        nickname: user.nickname,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        status: user.status,
        isVerifier: !!user.isVerifier,
        isPointsAdmin: !!user.isPointsAdmin,
        points: user.points
      },
      points: user.points
    }))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 更新会员信息
router.put('/members/:id', async (req, res) => {
  try {
    const updateData = {}
    // 只允许更新特定字段
    const allowedFields = ['status', 'isVerifier', 'isPointsAdmin', 'phone', 'nickname']
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'phone') {
          const cleanPhone = String(req.body[field] || '').trim()
          if (!/^1[3-9]\d{9}$/.test(cleanPhone)) {
            return res.status(400).json(error('请输入正确的手机号', 400))
          }
          updateData[field] = cleanPhone
        } else {
          updateData[field] = req.body[field]
        }
      }
    }
    
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json(error('无有效更新字段', 400))
    }
    
    const updated = await userService.update(req.params.id, updateData)
    res.json(success(updated, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 删除会员
router.delete('/members/:id', async (req, res) => {
  try {
    await userService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// ========== 商家管理 ==========
router.get('/merchants', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '', floor, status, category } = req.query
    const result = await merchantService.findList({
      page,
      limit,
      keyword,
      floor,
      status: status !== undefined && status !== '' ? parseInt(status, 10) : undefined,
      category
    })
    res.json(pagination(result.list, result.total, page, limit))
  } catch (err) {
    console.error('Merchants API Error:', err)
    const msg = err.message || ''
    if (msg.includes("doesn't exist") || msg.includes('Unknown table')) {
      return res.status(503).json(error('商家表未初始化，请在服务器执行 backend/db/schema.sql 中的 merchants 表'))
    }
    res.status(500).json(error(err.message))
  }
})

router.post('/merchants', async (req, res) => {
  try {
    const data = req.body
    // 删除 _id 字段，因为它是自动生成的
    delete data._id
    const created = await merchantService.create(data)
    res.json(success(created, '创建成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.put('/merchants/:id', async (req, res) => {
  try {
    const data = req.body
    delete data._id
    delete data.createTime
    const updated = await merchantService.update(req.params.id, data)
    res.json(success(updated, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.delete('/merchants/:id', async (req, res) => {
  try {
    await merchantService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})
// ========== 活动管理 ==========
const activityService = require('../services/activityService')
const { normalizeList } = require('../utils/normalizeResponse')

// 将前端 ISO 时间（如 2026-02-27T16:00:00.000Z）转为 MySQL 接受的格式 YYYY-MM-DD HH:MM:SS
function toMySQLDateTime(val) {
  if (val == null || val === '') return null
  const d = new Date(val)
  if (isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${day} ${h}:${min}:${s}`
}

function prepareActivityData(data) {
  const out = { ...data }
  const contentVal = out.content ?? out.detail ?? out.description
  const startVal = out.startTime ?? out.starttime
  const endVal = out.endTime ?? out.endtime
  out.startTime = toMySQLDateTime(startVal)
  out.endTime = toMySQLDateTime(endVal)
  if (contentVal !== undefined) out.content = contentVal
  delete out.detail
  delete out.description
  delete out.starttime
  delete out.endtime
  return out
}

router.get('/activities', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '', status } = req.query
    const where = {}
    if (keyword) where.title = keyword
    if (status !== undefined && status !== '') where.status = parseInt(status, 10)
    const result = await activityService.findAll({ page, limit, where, sort: 'createTime DESC' })
    const baseUrl = `${req.protocol}://${req.get('host') || ''}`
    const list = (normalizeList(result.list || [])).map((item) => {
      const cover = item.coverImage || item.image || ''
      if (cover && typeof cover === 'string' && !cover.startsWith('http')) {
        item.coverImage = baseUrl + (cover.startsWith('/') ? cover : '/' + cover)
      } else if (cover) {
        item.coverImage = cover
      }
      return item
    })
    res.json(pagination(list, result.total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.post('/activities', async (req, res) => {
  try {
    const created = await activityService.create(prepareActivityData(req.body))
    res.json(success(created, '创建成功'))
  } catch (err) { res.status(500).json(error(err.message)) }
})

router.put('/activities/:id', async (req, res) => {
  try {
    const data = req.body
    delete data._id
    delete data.createTime
    const payload = prepareActivityData(data)
    const updated = await activityService.update(req.params.id, payload)
    res.json(success(updated, '更新成功'))
  } catch (err) {
    console.error('Activity update error:', {
      message: err.message,
      stack: err.stack
    })
    res.status(500).json(error(err.message))
  }
})

router.delete('/activities/:id', async (req, res) => {
  try {
    await activityService.delete(req.params.id)
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

router.get('/activity-signups', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword = '', activityId } = req.query
    const result = await activityService.findAllSignups({
      page,
      limit,
      activityId: activityId || undefined,
      keyword: keyword || undefined
    })
    res.json(pagination(result.list, result.total, result.page, result.limit))
  } catch (err) {
    const isTableMissing = err.code === 'ER_NO_SUCH_TABLE' || (err.message && /doesn't exist|Unknown table/i.test(err.message))
    if (isTableMissing) {
      console.warn('[activity-signups] 表未创建，返回空列表。请在数据库执行 schema 中的 activity_signups 建表语句。', err.message)
      const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1)
      const limitNum = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 10))
      res.json(pagination([], 0, pageNum, limitNum))
      return
    }
    console.error('[activity-signups]', err.message)
    res.status(500).json(error(err.message))
  }
})

// 更新活动报名状态/信息
router.put('/activity-signups/:id', async (req, res) => {
  try {
    const id = req.params.id
    const { status, name, phone } = req.body
    const updateData = {}
    
    // 支持状态流转：0-待确认, 1-已确认, 2-已取消, 3-已核销
    if (status !== undefined) {
      updateData.status = parseInt(status, 10)
    }
    if (name) updateData.name = name
    if (phone) updateData.phone = phone
    
    if (Object.keys(updateData).length === 0) {
      return res.json(success(null, '无更新内容'))
    }
    
    const db = require('../db')
    const keys = Object.keys(updateData)
    const setClause = keys.map(key => `${key} = ?`).join(', ')
    const values = Object.values(updateData)
    values.push(id)
    
    await db.query(`UPDATE activity_signups SET ${setClause} WHERE _id = ?`, values)
    res.json(success(null, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 删除活动报名记录
router.delete('/activity-signups/:id', async (req, res) => {
  try {
    const db = require('../db')
    await db.query('DELETE FROM activity_signups WHERE _id = ?', [req.params.id])
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router

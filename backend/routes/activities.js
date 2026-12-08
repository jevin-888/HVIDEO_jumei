const express = require('express')
const router = express.Router()
const activityService = require('../services/activityService')
const { success, error } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')

// 格式化日期时间为前端展示
function formatActivityTime(startTime, endTime) {
  const fmt = (d) => {
    if (!d) return ''
    const date = d instanceof Date ? d : new Date(d)
    if (isNaN(date.getTime())) return ''
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const min = String(date.getMinutes()).padStart(2, '0')
    return `${y}-${m}-${day} ${h}:${min}`
  }
  const start = fmt(startTime)
  const end = fmt(endTime)
  if (start && end) return `${start} 至 ${end}`
  if (start) return start
  if (end) return end
  return ''
}

// 根据时间计算展示状态
function getActivityStatus(startTime, endTime) {
  const now = Date.now()
  const start = startTime ? new Date(startTime).getTime() : 0
  const end = endTime ? new Date(endTime).getTime() : 0
  if (end && now > end) return '已结束'
  if (start && now < start) return '即将开始'
  return '进行中'
}

// 映射活动数据供前端展示（time、status、image），并统一字段名
function mapActivityForFrontend(item) {
  if (!item) return item
  const n = normalizeItem(item)
  const startTime = n.startTime != null ? n.startTime : item.startTime
  const endTime = n.endTime != null ? n.endTime : item.endTime
  const time = formatActivityTime(startTime, endTime)
  const status = getActivityStatus(startTime, endTime)
  const image = n.coverImage || n.coverimage || n.image || ''
  const detail = n.content || n.detail || n.description || ''
  return { ...n, description: detail, detail, content: detail, time, status, image }
}

// 获取活动列表
router.get('/', async (req, res) => {
  try {
    const result = await activityService.findAll({
      where: { status: 1 },
      sort: 'createTime DESC',
      limit: 100 // Get all or reasonable limit
    })
    const list = normalizeList((result.list || []).map(mapActivityForFrontend))
    res.json(success(list))
  } catch (err) {
    res.json(error(err.message))
  }
})


// 活动报名（支持登录用户和匿名用户）
const { authenticateOptional } = require('../middleware/auth')
router.post('/:id/signup', authenticateOptional, async (req, res) => {
  try {
    const activity = await activityService.findById(req.params.id)
    if (!activity) {
      return res.json(error('活动不存在'))
    }
    const { name, phone, remark } = req.body || {}
    if (!name || !phone) {
      return res.json(error('请填写姓名和手机号'))
    }
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(String(phone).trim())) {
      return res.json(error('手机号格式错误'))
    }

    // 获取当前登录用户 ID，如果是访客则为 0
    const userId = req.user ? req.user.userId : 0

    await activityService.signup(activity._id, userId, {
      name: String(name).trim(),
      phone: String(phone).trim(),
    })

    res.json(success(null, '报名成功'))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取活动详情
router.get('/:id', async (req, res) => {
  try {
    const activity = await activityService.findById(req.params.id)
    if (!activity) {
      return res.json(error('活动不存在'))
    }
    if (activity.status !== 1) {
      return res.json(error('活动已下架'))
    }
    res.json(success(normalizeItem(mapActivityForFrontend(activity))))
  } catch (err) {
    res.json(error(err.message))
  }
})

module.exports = router

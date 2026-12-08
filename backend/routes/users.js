const express = require('express')
const router = express.Router()
const { authenticate } = require('../middleware/auth')
const userService = require('../services/userService')
const { success, error } = require('../utils/response')
const PHONE_RE = /^1[3-9]\d{9}$/

const toUserInfo = require('../utils/userInfo')

// 获取用户信息
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await userService.findByOpenid(req.user.openid)
    if (!user) return res.json(error('用户不存在'))
    res.json(success(toUserInfo(user)))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 更新用户信息
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { nickName, avatarUrl, phone } = req.body
    const user = await userService.findByOpenid(req.user.openid)
    if (!user) return res.json(error('用户不存在'))

    const updateData = {}
    if (nickName !== undefined) updateData.nickname = nickName
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl
    if (phone !== undefined) {
      const cleanPhone = String(phone || '').trim()
      if (!PHONE_RE.test(cleanPhone)) {
        return res.status(400).json(error('请输入正确的手机号', 400))
      }
      updateData.phone = cleanPhone
    } else if (!user.phone) {
      return res.status(400).json(error('请先绑定手机号', 400))
    }

    const updatedUser = await userService.update(user._id, updateData)
    res.json(success(toUserInfo(updatedUser), '更新成功'))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 邀请统计（小程序邀请页用）
router.get('/invite-stats', authenticate, async (req, res) => {
  try {
    const user = await userService.findByOpenid(req.user.openid)
    if (!user) {
      return res.json(error('用户不存在'))
    }
    // 1. 获取邀请码
    const inviteCode = user.memberCode || user.openid
    
    const db = require('../db')
    
    // 2. 查询邀请人数 (parent_id 等于当前用户 ID 的人数)
    const countRows = await db.query(
      'SELECT COUNT(*) as cnt FROM users WHERE parent_id = ?',
      [user._id]
    ).catch(() => [{ cnt: 0 }])
    const inviteCount = (countRows && countRows[0] && countRows[0].cnt) || 0

    // 3. 查询累计获得的邀请积分
    const pointsRows = await db.query(
      'SELECT COALESCE(SUM(points), 0) AS total FROM user_point_logs WHERE user_id = ? AND source = ?',
      [user._id, 'invite']
    ).catch(() => [{ total: 0 }])
    const invitePoints = (pointsRows && pointsRows[0] && pointsRows[0].total) || 0
    
    // 4. 生成 URL Scheme
    let inviteUrl = ''
    try {
      const wechatService = require('../services/wechatService')
      inviteUrl = await wechatService.generateURLScheme(`inviteCode=${inviteCode}`, 'pages/login/login')
    } catch (e) {
      console.error('Generate Scheme Error:', e.message)
    }

    res.json(success({
      inviteCode,
      inviteCount,
      invitePoints,
      inviteUrl
    }))
  } catch (err) {
    res.json(error(err.message))
  }
})

// 获取邀请小程序码 (返回图片)
// 允许公开访问，通过邀请码生成
router.get('/invite-qrcode', async (req, res) => {
  try {
    const { code } = req.query
    if (!code) return res.status(400).send('Missing code')
    
    const wechatService = require('../services/wechatService')
    
    // scene 参数传邀请码，page 传注册页
    // 注意：scene 最大 32 字符，需确保邀请码不过长
    const buffer = await wechatService.getMiniProgramCode(code, 'pages/login/login')
    
    res.type('image/png')
    res.send(buffer)
  } catch (err) {
    console.error('Generate QR Code Error:', err)
    res.status(500).send('Internal Server Error')
  }
})

module.exports = router

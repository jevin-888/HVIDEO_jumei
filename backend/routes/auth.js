const express = require('express')
const router = express.Router()
const axios = require('axios')
const { generateToken } = require('../utils/jwt')
const bcrypt = require('bcryptjs')
const db = require('../db')
const adminService = require('../services/adminService')
const userService = require('../services/userService')
const formatUserInfo = require('../utils/userInfo')
const pointRulesService = require('../services/pointRulesService')
const { addReward } = require('../services/pointRewardService')
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error } = require('../utils/response')
const PHONE_RE = /^1[3-9]\d{9}$/

// 小程序微信登录：code 换 openid，查找或创建用户，返回 token
router.post('/wx-login', async (req, res) => {
  try {
    const { code, inviteCode } = req.body || {}
    if (!code) {
      return res.status(400).json(error('缺少 code', 400))
    }

    const appId = process.env.WX_APPID
    const secret = process.env.WX_SECRET
    if (!appId || !secret) {
      return res.status(500).json(error('服务未配置微信小程序参数'))
    }

    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`
    const wxRes = await axios.get(url, { timeout: 5000 })
    const data = wxRes.data || {}
    if (data.errcode) {
      return res.status(400).json(error(data.errmsg || '微信登录失败', 400))
    }

    const openid = data.openid
    if (!openid) {
      return res.status(400).json(error('未获取到 openid', 400))
    }

    let user = await userService.findByOpenid(openid)
    if (!user) {
      user = await createUserWithInvite(openid, inviteCode)
    } else if (!user.memberCode) {
      const memberCode = await generateMemberCode()
      user = await userService.update(user._id, { memberCode })
    }

    const token = generateToken(
      {
        openid,
        userId: user._id,
        isVerifier: !!user.isVerifier,
        isPointsAdmin: !!user.isPointsAdmin
      }
    )

    const userInfo = formatUserInfo(user)
    res.json(success({ token, userInfo }, '登录成功'))
  } catch (err) {
    console.error('wx-login error:', err)
    res.status(500).json(error(err.message || '登录失败'))
  }
})

// 管理员登录
router.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json(error('用户名和密码不能为空', 400))
    }

    const admin = await adminService.findByUsername(username)
    if (!admin) {
      return res.status(401).json(error('用户名或密码错误', 401))
    }

    if (admin.status !== 1) {
      return res.status(403).json(error('账号已被禁用', 403))
    }

    const isBcrypt = typeof admin.password === 'string' && admin.password.startsWith('$2')
    const match = isBcrypt
      ? await bcrypt.compare(String(password), admin.password)
      : admin.password === password
    if (!match) {
      return res.status(401).json(error('用户名或密码错误', 401))
    }

    // 生成Token
    const token = generateToken(
      {
        id: admin._id,
        username: admin.username,
        isAdmin: true,
      }
    )

    res.json(success({
      token,
      userInfo: {
        _id: admin._id,
        username: admin.username,
        name: admin.name,
        role: admin.role
      }
    }, '登录成功'))
  } catch (err) {
    console.error('登录错误:', err)
    res.status(500).json(error('登录失败'))
  }
})

// 获取当前用户信息
router.get('/admin/me', authenticate, requireAdmin, async (req, res) => {
  try {
    const admin = await adminService.findById(req.user.id)
    if (!admin || admin.status !== 1) return res.status(401).json(error('用户不存在或已禁用', 401))
    res.json(success({ _id: admin._id, username: admin.username, name: admin.name, role: admin.role }))
  } catch (err) { res.status(500).json(error(err.message)) }
})

// 小程序：绑定手机号（登录后）
router.post('/bind-phone', async (req, res) => {
  try {
    const { openid, phone, userInfo: ui } = req.body || {}
    if (!openid) {
      return res.status(400).json(error('缺少 openid', 400))
    }
    let user = await userService.findByOpenid(openid)
    if (!user) {
      return res.status(400).json(error('用户不存在', 400))
    }
    const updateData = {}
    if (phone !== undefined) {
      const cleanPhone = String(phone || '').trim()
      if (!PHONE_RE.test(cleanPhone)) {
        return res.status(400).json(error('请输入正确的手机号', 400))
      }
      updateData.phone = cleanPhone
    } else if (!user.phone) {
      return res.status(400).json(error('请先绑定手机号', 400))
    }
    if (ui && ui.nickName !== undefined) updateData.nickname = ui.nickName
    if (ui && ui.avatarUrl !== undefined) updateData.avatarUrl = ui.avatarUrl
    if (Object.keys(updateData).length > 0) {
      user = await userService.update(user._id, updateData)
    }
    const token = generateToken(
      { openid, userId: user._id, isVerifier: !!user.isVerifier, isPointsAdmin: !!user.isPointsAdmin }
    )
    const userInfo = formatUserInfo(user)
    res.json(success({ token, userInfo }, '绑定成功'))
  } catch (err) {
    console.error('bind-phone error:', err.message)
    res.status(500).json(error(err.message || '绑定失败'))
  }
})

async function createUserWithInvite(openid, inviteCode) {
  const rules = inviteCode ? await pointRulesService.get() : null
  const connection = await db.pool.getConnection()
  try {
    await connection.beginTransaction()

    let inviter = null
    if (inviteCode) {
      // 同时支持 memberCode 和 openid，因为前端分享链接可能传 openid
      const [inviterRows] = await connection.query(
        'SELECT * FROM users WHERE memberCode = ? OR openid = ? LIMIT 1',
        [inviteCode, inviteCode]
      )
      inviter = inviterRows[0] || null
    }

    const memberCode = await generateMemberCode(connection)
    const insertData = {
      openid,
      nickname: '微信用户',
      avatarUrl: '',
      memberCode
    }

    if (inviter && await columnExists(connection, 'users', 'parent_id')) {
      insertData.parent_id = inviter._id
    }
    if (inviter && await columnExists(connection, 'users', 'inviterOpenid')) {
      insertData.inviterOpenid = inviter.openid
    }

    const columns = Object.keys(insertData)
    const placeholders = columns.map(() => '?').join(', ')
    const values = columns.map((key) => insertData[key])
    const [insertResult] = await connection.query(
      `INSERT INTO users (${columns.join(', ')}) VALUES (${placeholders})`,
      values
    )

    const newUserId = insertResult.insertId

    if (inviter) {
      await addReward(connection, inviter._id, rules.invitePoints, 'invite', `邀请好友注册(用户ID: ${newUserId})`)
      await addReward(connection, newUserId, rules.invitePoints, 'invite', '被邀请注册奖励')
    }

    await connection.commit()
    return await userService.findById(newUserId)
  } catch (err) {
    await connection.rollback()
    throw err
  } finally {
    connection.release()
  }
}



async function columnExists(connection, tableName, columnName) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  )
  return !!(rows[0] && rows[0].cnt)
}

// 生成会员号：JM + 年月日 + 6位顺序号，如 JM20260407000001
async function generateMemberCode(connection = db) {
  const now = new Date()
  const dateStr = now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  const prefix = 'JM' + dateStr

  // 改为查找当前最大的会员号，而不是简单的 COUNT，防止删除数据导致的编号冲突
  const sql = "SELECT memberCode FROM users WHERE memberCode LIKE ? ORDER BY memberCode DESC LIMIT 1"
  const rows = await (connection.query
    ? connection.query(sql, [prefix + '%'])
    : db.query(sql, [prefix + '%']))

  const resultRows = Array.isArray(rows[0]) ? rows[0] : rows
  let seq = 1
  if (resultRows && resultRows.length > 0 && resultRows[0].memberCode) {
    const lastCode = resultRows[0].memberCode
    const lastSeqStr = lastCode.substring(prefix.length)
    const lastSeq = parseInt(lastSeqStr, 10)
    if (!isNaN(lastSeq)) {
      seq = lastSeq + 1
    }
  }
  
  return prefix + String(seq).padStart(6, '0')
}

module.exports = router

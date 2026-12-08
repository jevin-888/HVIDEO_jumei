const { verifyToken } = require('../utils/jwt')
const db = require('../db')


// 验证Token中间件
const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    
    if (!token) {
      return res.status(401).json({
        code: 401,
        message: '未提供认证令牌'
      })
    }

    const decoded = verifyToken(token)
    if (!decoded) throw new Error('Invalid token')
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({
      code: 401,
      message: '认证令牌无效或已过期'
    })
  }
}

// 可选验证Token（登录了则记录用户，未登录也放行）
const authenticateOptional = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (token) {
    const user = verifyToken(token)
    if (user) req.user = user
  }
  next()
}

// 验证管理员权限
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      code: 403,
      message: '需要管理员权限'
    })
  }
  next()
}

async function hasUserFlag(req, flagName) {
  if (!req.user) return false

  const userId = req.user.userId || req.user.id
  const openid = req.user.openid
  if (!userId && !openid) return !!req.user[flagName]

  const conditions = []
  const params = []
  if (userId) {
    conditions.push('_id = ?')
    params.push(userId)
  }
  if (openid) {
    conditions.push('openid = ?')
    params.push(openid)
  }

  const rows = await db.query(
    `SELECT isVerifier, isPointsAdmin FROM users WHERE ${conditions.join(' OR ')} LIMIT 1`,
    params
  )
  const user = rows[0]
  return !!(user && user[flagName])
}

// 验证核销员权限
const requireVerifier = async (req, res, next) => {
  try {
    if (await hasUserFlag(req, 'isVerifier')) {
      return next()
    }
    return res.status(403).json({
      code: 403,
      message: '需要核销员权限'
    })
  } catch (error) {
    return res.status(500).json({
      code: 500,
      message: '权限校验失败'
    })
  }
}

module.exports = {
  authenticate,
  authenticateOptional,
  requireAdmin,
  requireVerifier,
  hasUserFlag
}

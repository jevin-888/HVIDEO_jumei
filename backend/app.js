const express = require('express')
const cors = require('cors')
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env') })

const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads')

const app = express()
// 在 Nginx 反向代理后正确识别 HTTPS 与 Host
app.set('trust proxy', 1)

// 中间件
app.use(cors({
  origin: true,
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use('/api', require('./middleware/apiContract'))

// 静态文件服务：使用绝对路径 backend/uploads，不依赖进程 cwd
app.use('/uploads', express.static(uploadsDir))
app.use('/api/uploads', express.static(uploadsDir))

// 数据库使用 MySQL，连接池在 db/index.js 按需使用

// 健康检查：同时提供根路径和 API 路径，便于 Nginx/监控探测
app.get(['/health', '/api/health'], (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 路由
app.use('/api/auth', require('./routes/auth'))
app.use('/api/users', require('./routes/users'))
app.use('/api/points', require('./routes/points'))
app.use('/api/services', require('./routes/services'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api/service-manage', require('./routes/service-manage'))
app.use('/api/points-manage', require('./routes/points-manage'))
app.use('/api/verify', require('./routes/verify'))
app.use('/api/merchants', require('./routes/merchants'))
app.use('/api/products', require('./routes/products'))
app.use('/api/activities', require('./routes/activities'))
app.use('/api/special-products', require('./routes/special-products'))
app.use('/api/special-signups', require('./routes/special-signups'))
app.use('/api/logs', require('./routes/logs'))
app.use('/api/upload', require('./routes/upload'))
app.use('/api/repairmen', require('./routes/repairmen'))
app.use('/api', require('./routes/public'))

// 根路径：根据当前访问域名显示接口地址
app.get('/', (req, res) => {
  const base = req.protocol + '://' + (req.get('host') || `localhost:${process.env.PORT || 3000}`)
  const apiBase = base + '/api'
  res.type('html').send(`
    <!DOCTYPE html>
    <html><head><meta charset="utf-8"><title>居美后端</title></head>
    <body style="font-family:sans-serif;padding:2rem;">
      <h1>居美后端 API 服务</h1>
      <p>服务已运行。接口基础地址：<code>${apiBase}</code></p>
      <p><a href="/health">/health</a> 健康检查</p>
    </body></html>
  `)
})

// 404处理
app.use((req, res) => {
  res.status(404).json({
    code: -1,
    message: '接口不存在'
  })
})

// 错误处理
app.use((err, req, res, next) => {
  console.error('错误:', err)
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500
  res.status(status).json({
    code: -1,
    message: err.message || '服务器内部错误',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  })
})

module.exports = app

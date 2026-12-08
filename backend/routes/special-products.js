const express = require('express')
const router = express.Router()
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const db = require('../db')

// 所有路由都需要管理员认证
router.use(authenticate)
router.use(requireAdmin)

// 特价产品列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, keyword } = req.query
    const offset = (page - 1) * limit
    
    let whereClause = '1=1'
    const params = []
    
    if (keyword) {
      whereClause += ' AND title LIKE ?'
      params.push(`%${keyword}%`)
    }
    
    const countSql = `SELECT COUNT(*) as total FROM special_products WHERE ${whereClause}`
    const countRows = await db.query(countSql, params)
    const total = (countRows && countRows[0] && countRows[0].total) != null ? Number(countRows[0].total) : 0
    
    const sql = `SELECT * FROM special_products WHERE ${whereClause} ORDER BY createTime DESC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`
    const rows = await db.query(sql, params)
    
    res.json(pagination(rows, total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 添加特价产品
router.post('/', async (req, res) => {
  try {
    
    const data = { ...req.body }
    
    // 删除不应该存在的字段
    delete data._id
    delete data.name
    delete data.createTime  // 让数据库自动设置
    delete data.updateTime  // 让数据库自动设置
    
    // 处理 images 字段，如果是数组则转为 JSON 字符串
    if (data.images && Array.isArray(data.images)) {
      data.images = JSON.stringify(data.images)
    }
    
    // 确保数值字段正确
    if (data.originalPrice) data.originalPrice = parseFloat(data.originalPrice)
    if (data.specialPrice) data.specialPrice = parseFloat(data.specialPrice)
    if (data.stock !== undefined) data.stock = parseInt(data.stock)
    if (data.sort !== undefined) data.sort = parseInt(data.sort)
    if (data.status !== undefined) data.status = parseInt(data.status)
    if (data.merchant_id !== undefined) data.merchant_id = parseInt(data.merchant_id)
    
    const keys = Object.keys(data)
    const values = Object.values(data)
    const placeholders = keys.map(() => '?').join(', ')
    
    const sql = `INSERT INTO special_products (${keys.join(', ')}) VALUES (${placeholders})`
    
    const result = await db.query(sql, values)
    
    // mysql2 的 query 返回 [rows, fields]，我们的 db.query 返回 rows
    // 对于 INSERT，rows 是一个对象 { insertId, affectedRows, ... }
    const insertId = result.insertId
    
    res.json(success({ _id: insertId, ...data }, '创建成功'))
  } catch (err) {
    console.error('创建特价产品错误:', err)
    console.error('错误堆栈:', err.stack)
    res.status(500).json(error(err.message))
  }
})

// 允许更新的列（与 schema 一致，避免未知列或保留字导致 500）
const UPDATABLE_COLUMNS = [
  'title', 'coverImage', 'images', 'originalPrice', 'specialPrice',
  'stock', 'sales', 'sort', 'startTime', 'endTime', 'description',
  'merchant_id', 'status', 'isRecommended'
]

// 更新特价产品
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id
    const data = { ...req.body }
    delete data._id
    delete data.createTime
    delete data.name

    const keys = Object.keys(data).filter(k => UPDATABLE_COLUMNS.includes(k))
    if (keys.length === 0) {
      return res.json(success(null, '更新成功'))
    }

    const setClause = keys.map(k => `\`${k}\` = ?`).join(', ')
    const values = keys.map(k => {
      const v = data[k]
      if (k === 'images' && v !== null && v !== undefined) {
        return typeof v === 'string' ? v : JSON.stringify(v)
      }
      return v
    })
    values.push(id)

    const sql = `UPDATE special_products SET ${setClause} WHERE _id = ?`
    await db.query(sql, values)

    res.json(success(null, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 删除特价产品
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id
    await db.query('DELETE FROM special_products WHERE _id = ?', [id])
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router
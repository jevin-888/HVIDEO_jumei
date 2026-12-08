const express = require('express')
const router = express.Router()
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error, pagination } = require('../utils/response')
const db = require('../db')

router.use(authenticate)
router.use(requireAdmin)

// 特价产品报名列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, productId, keyword } = req.query
    const offset = (page - 1) * limit
    
    let whereClause = '1=1'
    const params = []
    
    if (productId) {
      whereClause += ' AND product_id = ?'
      params.push(productId)
    }
    
    if (keyword) {
      whereClause += ' AND (name LIKE ? OR phone LIKE ?)'
      params.push(`%${keyword}%`, `%${keyword}%`)
    }
    
    const countSql = `SELECT COUNT(*) as total FROM special_product_signups WHERE ${whereClause}`
    const countRows = await db.query(countSql, params)
    const total = (countRows && countRows[0] && countRows[0].total) || 0
    
    const sql = `SELECT s.*, p.title as productName FROM special_product_signups s LEFT JOIN special_products p ON s.product_id = p._id WHERE ${whereClause} ORDER BY s.createTime DESC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`
    const rows = await db.query(sql, params)
    
    res.json(pagination(rows, total, page, limit))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 更新报名状态
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id
    const { status } = req.body
    const update = {}
    if (status !== undefined) update.status = status

    if (Object.keys(update).length === 0) {
      return res.json(success(null, '更新成功'))
    }

    const keys = Object.keys(update)
    const setClause = keys.map(key => `${key} = ?`).join(', ')
    const values = Object.values(update)
    values.push(id)
    
    const sql = `UPDATE special_product_signups SET ${setClause} WHERE _id = ?`
    await db.query(sql, values)
    
    res.json(success(null, '更新成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 删除报名记录
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id
    await db.query('DELETE FROM special_product_signups WHERE _id = ?', [id])
    res.json(success(null, '删除成功'))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router
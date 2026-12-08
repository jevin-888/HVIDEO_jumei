const BaseService = require('./baseService')
const db = require('../db')

class SpecialProductSignupService extends BaseService {
    constructor() {
        super('special_product_signups')
    }

    async findByUserId(userId) {
        const sql = `
      SELECT s.*, p.title as productName, 'product' as type
      FROM special_product_signups s 
      LEFT JOIN special_products p ON s.product_id = p._id 
      WHERE s.user_id = ? 
      ORDER BY s.createTime DESC`
        return await db.query(sql, [userId])
    }

    async findAllWithProducts({ page = 1, limit = 10, keyword, productId }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1)
        const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10))
        const offset = (pageNum - 1) * limitNum

        const conditions = ['1=1']
        const params = []
        if (productId) {
            conditions.push('s.product_id = ?')
            params.push(productId)
        }
        if (keyword) {
            conditions.push('(s.name LIKE ? OR s.phone LIKE ?)')
            params.push(`%${keyword}%`, `%${keyword}%`)
        }
        const whereClause = conditions.join(' AND ')

        const countRows = await db.query(`SELECT COUNT(*) as total FROM special_product_signups s WHERE ${whereClause}`, params)
        const total = Number(countRows[0]?.total ?? 0)

        const sql = `SELECT s.*, p.title as productName,
            (SELECT COUNT(*) FROM special_product_signups s2 WHERE s2.product_id = s.product_id) as signupCount
            FROM special_product_signups s
            LEFT JOIN special_products p ON s.product_id = p._id
            WHERE ${whereClause} ORDER BY s.createTime DESC LIMIT ${limitNum} OFFSET ${offset}`
        const list = await db.query(sql, params)
        return { list, total, page: pageNum, limit: limitNum }
    }
}

module.exports = new SpecialProductSignupService()

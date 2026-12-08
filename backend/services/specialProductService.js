const BaseService = require('./baseService')
const db = require('../db')

class SpecialProductService extends BaseService {
    constructor() {
        super('special_products')
    }

    async findAll({ page = 1, limit = 10, where = {}, sort = 'createTime DESC' }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1)
        const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10))
        const offset = (pageNum - 1) * limitNum

        const conditions = ['1=1']
        const params = []
        if (where.title) {
            conditions.push('title LIKE ?')
            params.push(`%${where.title}%`)
        }
        if (where.status !== undefined) {
            conditions.push('status = ?')
            params.push(where.status)
        }
        const whereClause = conditions.join(' AND ')

        const countSql = `SELECT COUNT(*) as total FROM special_products WHERE ${whereClause}`
        const countResult = await db.query(countSql, params)
        const total = (countResult && countResult[0]) ? countResult[0].total : 0

        const sql = `SELECT p.*, 
            (SELECT COUNT(*) FROM special_product_signups s WHERE s.product_id = p._id) as signupCount
            FROM special_products p 
            WHERE ${whereClause} 
            ORDER BY p.createTime DESC 
            LIMIT ${limitNum} OFFSET ${offset}`
        
        const rows = await db.query(sql, params)
        const list = rows.map(row => this.normalizeRow(row))

        return {
            list,
            total,
            page: pageNum,
            limit: limitNum
        }
    }
}

module.exports = new SpecialProductService()

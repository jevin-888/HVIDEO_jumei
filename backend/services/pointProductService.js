const BaseService = require('./baseService')
const db = require('../db')

class PointProductService extends BaseService {
    constructor() {
        super('point_products')
    }

    /**
     * 查询积分商品列表（带分类名称）
     */
    async findAllWithCategory({ page = 1, limit = 10, where = {}, sort = 'pp.createTime DESC' } = {}) {
        const lim = Math.max(1, parseInt(limit, 10) || 10)
        const p = Math.max(1, parseInt(page, 10) || 1)
        const offset = (p - 1) * lim
        const params = []
        let whereClause = '1=1'
        
        if (where.category_id != null && where.category_id !== '') {
            whereClause += ' AND pp.category_id = ?'
            params.push(where.category_id)
        }
        if (where.name != null && where.name !== '') {
            whereClause += ' AND pp.name LIKE ?'
            params.push('%' + where.name + '%')
        }
        if (where.status != null) {
            whereClause += ' AND pp.status = ?'
            params.push(where.status)
        }

        const countSql = `SELECT COUNT(*) as total FROM point_products pp WHERE ${whereClause}`
        const countRows = await db.query(countSql, params)
        const total = (countRows && countRows[0] && countRows[0].total) != null ? Number(countRows[0].total) : 0

        const safeSort = /^[\w\s.]+$/.test(sort) ? sort : 'pp.createTime DESC'
        const sql = `SELECT pp.*, pc.name AS categoryName FROM point_products pp LEFT JOIN product_categories pc ON pp.category_id = pc._id WHERE ${whereClause} ORDER BY ${safeSort} LIMIT ${lim} OFFSET ${offset}`
        const list = await db.query(sql, params)

        return { list, total, page: p, limit: lim }
    }

    /**
     * 查询单个商品详情（带分类名称）
     */
    async findByIdWithCategory(id) {
        const sql = `SELECT pp.*, pc.name AS categoryName FROM point_products pp LEFT JOIN product_categories pc ON pp.category_id = pc._id WHERE pp._id = ?`
        const rows = await db.query(sql, [id])
        return this.normalizeRow(rows[0])
    }
}

module.exports = new PointProductService()

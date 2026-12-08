const BaseService = require('./baseService')
const db = require('../db')

class MerchantService extends BaseService {
    constructor() {
        super('merchants')
    }

    /**
     * 后台列表：支持 keyword 模糊匹配 name、floor/status 精确筛选、category 分类筛选（tags JSON）
     */
    async findList({ page = 1, limit = 10, keyword = '', floor, status, category } = {}) {
        const conditions = []
        const params = []
        if (keyword != null && String(keyword).trim() !== '') {
            conditions.push('name LIKE ?')
            params.push('%' + String(keyword).trim() + '%')
        }
        if (floor != null && floor !== '') {
            conditions.push('floor = ?')
            params.push(String(floor))
        }
        if (status !== undefined && status !== '') {
            conditions.push('status = ?')
            params.push(parseInt(status, 10))
        }
        if (category != null && String(category).trim() !== '') {
            conditions.push("JSON_CONTAINS(tags, ?, '$')")
            params.push(JSON.stringify(String(category).trim()))
        }
        const whereSql = conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : ''
        const countSql = 'SELECT COUNT(*) AS total FROM merchants' + whereSql
        const countResult = await db.query(countSql, params)
        const firstRow = countResult && countResult[0]
        const total = (firstRow && (firstRow.total != null || firstRow.TOTAL != null))
            ? Number(firstRow.total != null ? firstRow.total : firstRow.TOTAL)
            : 0

        const lim = Math.max(1, parseInt(limit, 10) || 10)
        const p = Math.max(1, parseInt(page, 10) || 1)
        const offset = (p - 1) * lim
        const listSql = `SELECT * FROM merchants${whereSql} ORDER BY sort ASC, createTime DESC LIMIT ${lim} OFFSET ${offset}`
        const list = await db.query(listSql, params)

        return { list: list || [], total, page: p, limit: lim }
    }
}

module.exports = new MerchantService()

const BaseService = require('./baseService')
const db = require('../db')

class ServiceService extends BaseService {
    constructor() {
        super('services')
    }

    /** 列表带分类名称（供管理端表格「分类」列展示） */
    async findAllWithCategory({ page = 1, limit = 20, sort = 's.createTime DESC', where = {} } = {}) {
        const lim = Math.max(1, parseInt(limit, 10) || 20)
        const p = Math.max(1, parseInt(page, 10) || 1)
        const offset = (p - 1) * lim
        const params = []
        let whereClause = '1=1'
        if (where.status != null) {
            whereClause += ' AND s.status = ?'
            params.push(where.status)
        }
        if (where.category_id != null && where.category_id !== '') {
            whereClause += ' AND s.category_id = ?'
            params.push(where.category_id)
        }
        if (where.name != null && where.name !== '') {
            whereClause += ' AND s.name LIKE ?'
            params.push('%' + where.name + '%')
        }

        const countSql = `SELECT COUNT(*) as total FROM services s WHERE ${whereClause}`
        const countRows = await db.query(countSql, params)
        const total = (countRows && countRows[0] && countRows[0].total) != null ? Number(countRows[0].total) : 0

        const safeSort = /^(?:s\.)?(?:sort|createTime|_id) (?:ASC|DESC)(?:, (?:s\.)?(?:sort|createTime|_id) (?:ASC|DESC))*$/.test(sort) ? sort : 's.createTime DESC'
        const sql = `SELECT s.*, c.name AS categoryName FROM services s LEFT JOIN service_categories c ON s.category_id = c._id WHERE ${whereClause} ORDER BY ${safeSort} LIMIT ${lim} OFFSET ${offset}`
        let list = await db.query(sql, params)
        list = normalizeListCategoryName(list)

        return { list, total, page: p, limit: lim }
    }


}

/** 统一分类名字段为 categoryName、category_id，并规范 images 为数组（兼容 MySQL 列名大小写与 JSON 字符串） */
function normalizeListCategoryName(list) {
    if (!list || !list.length) return list
    list.forEach((row) => {
        const name = row.categoryName ?? row.categoryname ?? null
        if (row.categoryname !== undefined) delete row.categoryname
        row.categoryName = name != null && name !== '' ? String(name) : null
        const cid = row.category_id ?? row.category_Id ?? null
        if (row.category_Id !== undefined) delete row.category_Id
        const num = cid != null && cid !== '' ? Number(cid) : NaN
        row.category_id = Number.isNaN(num) ? null : num
        if (typeof row.images === 'string') {
            try {
                row.images = JSON.parse(row.images)
            } catch {
                row.images = []
            }
        }
        if (!Array.isArray(row.images)) row.images = []
    })
    return list
}

module.exports = new ServiceService()

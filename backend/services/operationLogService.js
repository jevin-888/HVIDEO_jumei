const BaseService = require('./baseService')
const db = require('../db')

class OperationLogService extends BaseService {
    constructor() {
        super('operation_logs')
    }

    async findLogs({ page = 1, limit = 20, keyword, module, action, startDate, endDate }) {
        const offset = (page - 1) * limit
        const params = []
        let whereClause = '1=1'

        if (keyword) {
            whereClause += ` AND (adminName LIKE ? OR description LIKE ?)`
            params.push(`%${keyword}%`, `%${keyword}%`)
        }

        if (module) {
            whereClause += ` AND module = ?`
            params.push(module)
        }

        if (action) {
            whereClause += ` AND action = ?`
            params.push(action)
        }

        if (startDate) {
            whereClause += ` AND createTime >= ?`
            params.push(new Date(startDate))
        }

        if (endDate) {
            whereClause += ` AND createTime <= ?`
            params.push(new Date(endDate))
        }

        const countSql = `SELECT COUNT(*) as total FROM ${this.tableName} WHERE ${whereClause}`
        const countRows = await db.query(countSql, params)
        const total = (countRows && countRows[0]) ? Number(countRows[0].total) : 0

        const lim = Math.max(1, parseInt(limit, 10) || 20)
        const off = Math.max(0, (Math.max(1, parseInt(page, 10) || 1) - 1) * lim)
        const sql = `SELECT * FROM ${this.tableName} WHERE ${whereClause} ORDER BY createTime DESC LIMIT ${lim} OFFSET ${off}`

        const rows = await db.query(sql, params)

        return {
            list: rows,
            total,
            page: parseInt(page),
            limit: parseInt(limit)
        }
    }

    async findLoginLogs({ page = 1, limit = 20, keyword, startDate, endDate }) {
        const offset = (page - 1) * limit
        const params = []
        let whereClause = `action IN ('LOGIN', 'LOGOUT')`

        if (keyword) {
            whereClause += ` AND (adminName LIKE ? OR description LIKE ?)`
            params.push(`%${keyword}%`, `%${keyword}%`)
        }

        if (startDate) {
            whereClause += ` AND createTime >= ?`
            params.push(new Date(startDate))
        }

        if (endDate) {
            whereClause += ` AND createTime <= ?`
            params.push(new Date(endDate))
        }

        const countSql = `SELECT COUNT(*) as total FROM ${this.tableName} WHERE ${whereClause}`
        const countRows = await db.query(countSql, params)
        const total = (countRows && countRows[0]) ? Number(countRows[0].total) : 0

        const lim = Math.max(1, parseInt(limit, 10) || 20)
        const off = Math.max(0, (Math.max(1, parseInt(page, 10) || 1) - 1) * lim)
        const sql = `SELECT * FROM ${this.tableName} WHERE ${whereClause} ORDER BY createTime DESC LIMIT ${lim} OFFSET ${off}`

        const rows = await db.query(sql, params)

        return {
            list: rows,
            total,
            page: parseInt(page),
            limit: parseInt(limit)
        }
    }

}

module.exports = new OperationLogService()

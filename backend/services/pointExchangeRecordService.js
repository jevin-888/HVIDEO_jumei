const BaseService = require('./baseService')
const db = require('../db')
const crypto = require('crypto')

class PointExchangeRecordService extends BaseService {
    constructor() {
        super('point_exchange_records')
    }

    async ensureVerifyCode(record) {
        if (record.verifyCode) return record
        if (Number(record.status) !== 0) {
            return { ...record, verifyCode: `EXCHANGE_${record.exchangeId || record._id}` }
        }
        // 生产 verifyCode 字段为 VARCHAR(20)：VC + 18 位十六进制随机值。
        const code = `VC${crypto.randomBytes(9).toString('hex').toUpperCase()}`
        await db.query("UPDATE point_exchange_records SET verifyCode = ? WHERE _id = ? AND (verifyCode IS NULL OR verifyCode = '')", [code, record._id])
        const rows = await db.query('SELECT verifyCode FROM point_exchange_records WHERE _id = ?', [record._id])
        if (!rows[0]?.verifyCode) throw new Error('核销码生成失败，请重试')
        return { ...record, verifyCode: rows[0].verifyCode }
    }

    async verify(id, verifierOpenid = null) {
        const result = await db.query(
            'UPDATE point_exchange_records SET status = 1, verifyTime = NOW(), verifyOpenid = ? WHERE _id = ? AND status = 0',
            [verifierOpenid, id]
        )
        if (result.affectedRows !== 1) {
            const err = new Error('记录不存在、已核销或当前状态不可核销')
            err.status = 409
            throw err
        }
    }

    async findAll({ page = 1, limit = 10, where = {}, sort = 'per.createTime DESC' }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1)
        const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10))
        const offset = (pageNum - 1) * limitNum

        const conditions = ['1=1']
        const params = []

        // 【安全】必须过滤用户ID，防止用户看到其他人的兑换记录
        if (where.user_id !== undefined) {
            conditions.push('per.user_id = ?')
            params.push(where.user_id)
        }
        if (where.status !== undefined) {
            conditions.push('per.status = ?')
            params.push(where.status)
        }
        if (where.verifyCode !== undefined) {
            conditions.push('per.verifyCode = ?')
            params.push(where.verifyCode)
        }
        if (where.exchangeId !== undefined) {
            conditions.push('per.exchangeId = ?')
            params.push(where.exchangeId)
        }
        if (where._id !== undefined) {
            conditions.push('per._id = ?')
            params.push(where._id)
        }
        if (where.keyword) {
            conditions.push('(u.nickname LIKE ? OR u.phone LIKE ? OR u.memberCode LIKE ? OR pp.name LIKE ? OR per.name LIKE ? OR per.phone LIKE ?)')
            params.push(`%${where.keyword}%`, `%${where.keyword}%`, `%${where.keyword}%`, `%${where.keyword}%`, `%${where.keyword}%`, `%${where.keyword}%`)
        }

        const whereClause = conditions.join(' AND ')

        const countSql = `SELECT COUNT(*) as total FROM point_exchange_records per 
            LEFT JOIN users u ON per.user_id = u._id
            LEFT JOIN point_products pp ON per.product_id = pp._id
            WHERE ${whereClause}`
        const countRows = await db.query(countSql, params)
        const total = Number(countRows[0]?.total ?? 0)

        const sql = `SELECT per.*, 
            COALESCE(u.nickname, per.name) as userName, 
            COALESCE(u.phone, per.phone) as userPhone, 
            COALESCE(u.memberCode, (SELECT memberCode FROM users WHERE phone = per.phone LIMIT 1)) as memberCode,
            pp.name as productName, 
            pp.image as productImage
            FROM point_exchange_records per
            LEFT JOIN users u ON per.user_id = u._id
            LEFT JOIN point_products pp ON per.product_id = pp._id
            WHERE ${whereClause} ORDER BY ${sort} LIMIT ${limitNum} OFFSET ${offset}`
        const list = await db.query(sql, params)

        return { list, total, page: pageNum, limit: limitNum }
    }
}

module.exports = new PointExchangeRecordService()

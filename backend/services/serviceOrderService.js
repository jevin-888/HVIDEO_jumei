const BaseService = require('./baseService')
const db = require('../db')

class ServiceOrderService extends BaseService {
    constructor() {
        super('service_orders')
    }

    // 客户订单、管理列表和订单详情共用查询，维修员快照优先于当前资料。
    async findAll({ page = 1, limit = 10, where = {} } = {}) {
        const conditions = [], params = []
        for (const key of ['_id', 'user_id', 'status']) {
            if (where[key] !== undefined) {
                conditions.push(`so.${key} = ?`)
                params.push(where[key])
            }
        }
        for (const [key, column] of [['orderNo', 'orderNo'], ['phone', 'contactPhone']]) {
            if (where[key]) {
                conditions.push(`so.${column} LIKE ?`)
                params.push(`%${where[key]}%`)
            }
        }
        const clause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
        const counts = await db.query(`SELECT COUNT(*) AS total FROM service_orders so ${clause}`, params)
        const rows = await db.query(`
            SELECT so.*, u.nickname AS userName,
                COALESCE(so.repairmanName, r.name) AS repairmanName,
                COALESCE(so.repairmanPhone, r.phone) AS repairmanPhone,
                COALESCE(so.repairmanSpecialty, r.specialty) AS repairmanSpecialty
            FROM service_orders so
            LEFT JOIN users u ON so.user_id = u._id
            LEFT JOIN repairmen r ON so.repairman_id = r._id
            ${clause} ORDER BY so.createTime DESC, so._id DESC LIMIT ? OFFSET ?`,
            [...params, Number(limit), (Number(page) - 1) * Number(limit)])
        return { list: rows.map(row => this.normalizeRow(row)), total: Number(counts[0]?.total || 0), page: Number(page), limit: Number(limit) }
    }

    async findByIdWithDetails(id) {
        const result = await this.findAll({ where: { _id: id }, limit: 1 })
        return result.list[0] || null
    }

    normalizeRow(row) {
        const order = super.normalizeRow(row)
        if (!order) return order
        order.images = (Array.isArray(order.images) ? order.images : [order.images])
            .filter(url => typeof url === 'string' && url.trim())
        order.repairBeforeImage = order.repairBeforeImage || ''
        order.repairAfterImage = order.repairAfterImage || ''
        order.needsRepairPhotos = order.status === 3 && this.requiresRepairPhotos(order)
        if (order && order.service_id && !order.serviceName) {
            Object.assign(order, { serviceName: '该服务已下架', serviceImage: '', servicePrice: 0, serviceRemoved: true })
        }
        return order
    }

    requiresRepairPhotos(order) {
        return Boolean(order.repairman_id && !(order.repairBeforeImage && order.repairAfterImage))
    }

    updateIfCurrent(order, data, expected = {}) {
        return this.update(order._id, data, { status: order.status, repairman_id: order.repairman_id ?? null, ...expected })
    }

    async getReviews({ page = 1, limit = 10 }) {
        const offset = (page - 1) * limit
        // Review exists and not empty
        const whereClause = "review IS NOT NULL AND review != ''"

        const countSql = `SELECT COUNT(*) as total FROM ${this.tableName} WHERE ${whereClause}`
        const [countResult] = await db.query(countSql)
        const total = countResult.total || 0

        const sql = `SELECT *, review AS content FROM ${this.tableName} WHERE ${whereClause} ORDER BY completeTime DESC, createTime DESC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`

        const rows = await db.query(sql)

        return {
            list: rows,
            total,
            page: parseInt(page),
            limit: parseInt(limit)
        }
    }

    async deleteReview(id) {
        // Clear review and rating
        return await this.update(id, { review: '', rating: null })
    }
}

module.exports = new ServiceOrderService()

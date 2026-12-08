const BaseService = require('./baseService')
const db = require('../db')

class PointRecordService extends BaseService {
    constructor() {
        super('user_point_logs')
    }

    async getStatistics() {
        const rowsAdd = await db.query(`SELECT SUM(points) as total FROM ${this.tableName} WHERE type = 1`)
        const totalAdd = (rowsAdd && rowsAdd[0] && rowsAdd[0].total) || 0

        const rowsSub = await db.query(`SELECT SUM(points) as total FROM ${this.tableName} WHERE type = 2`)
        const totalSubtract = (rowsSub && rowsSub[0] && rowsSub[0].total) || 0

        const rowsUser = await db.query('SELECT COUNT(*) as total FROM users')
        const userCount = (rowsUser && rowsUser[0] && rowsUser[0].total) || 0

        const rowsExchange = await db.query('SELECT COUNT(*) as total FROM point_exchange_records')
        const exchangeCount = (rowsExchange && rowsExchange[0] && rowsExchange[0].total) || 0

        const today = new Date().toISOString().slice(0, 10)
        const rowsTodayAdd = await db.query(`SELECT COALESCE(SUM(points), 0) as total FROM ${this.tableName} WHERE type = 1 AND DATE(createTime) = ?`, [today])
        const rowsTodaySub = await db.query(`SELECT COALESCE(SUM(points), 0) as total FROM ${this.tableName} WHERE type = 2 AND DATE(createTime) = ?`, [today])
        const todayAdd = (rowsTodayAdd && rowsTodayAdd[0] && rowsTodayAdd[0].total) || 0
        const todayDeduct = (rowsTodaySub && rowsTodaySub[0] && rowsTodaySub[0].total) || 0

        return {
            totalPointsIssued: totalAdd,
            totalPointsConsumed: totalSubtract,
            currentPointsInCirculation: totalAdd - totalSubtract,
            userPointsAccountCount: userCount,
            exchangeOrderCount: exchangeCount,
            totalPoints: totalAdd - totalSubtract,
            totalUsers: userCount,
            todayAdd,
            todayDeduct
        }
    }

    async getTrend(days = 7) {
        const dates = []
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            dates.push(d.toISOString().slice(0, 10))
        }
        const result = []
        for (const date of dates) {
            const addRows = await db.query(`SELECT COALESCE(SUM(points), 0) as total FROM ${this.tableName} WHERE type = 1 AND DATE(createTime) = ?`, [date])
            const subRows = await db.query(`SELECT COALESCE(SUM(points), 0) as total FROM ${this.tableName} WHERE type = 2 AND DATE(createTime) = ?`, [date])
            result.push({
                date,
                add: (addRows && addRows[0] && addRows[0].total) || 0,
                deduct: (subRows && subRows[0] && subRows[0].total) || 0
            })
        }
        return result
    }
}

module.exports = new PointRecordService()

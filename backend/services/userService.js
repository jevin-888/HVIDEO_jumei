const BaseService = require('./baseService')
const db = require('../db')

class UserService extends BaseService {
    constructor() {
        super('users')
    }

    async findByOpenid(openid) {
        return this.findOne({ openid })
    }

    async findByMemberCode(memberCode) {
        return this.findOne({ memberCode })
    }

    async getPoints(userId) {
        const rows = await db.query('SELECT points FROM users WHERE _id = ?', [userId])
        return rows[0] ? rows[0].points : 0
    }

    async updatePoints(userId, points, type = 1) { // 1: add, 2: subtract
        const operator = type === 1 ? '+' : '-'
        const sql = `UPDATE users SET points = points ${operator} ? WHERE _id = ?`
        await db.query(sql, [points, userId])
        return this.findById(userId)
    }
}

module.exports = new UserService()

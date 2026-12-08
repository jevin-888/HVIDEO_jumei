const BaseService = require('./baseService')
const db = require('../db')

class ActivityService extends BaseService {
    constructor() {
        super('activities')
    }

    async findById(id) {
        const item = await super.findById(id)
        if (item) {
            const countRows = await db.query('SELECT COUNT(*) as total FROM activity_signups WHERE activity_id = ?', [id])
            item.signupCount = Number(countRows[0]?.total ?? 0)
        }
        return item
    }

    // Add signup methods
    async signup(activityId, userId, data) {
        const connection = await db.pool.getConnection()
        try {
            await connection.beginTransaction()
            
            // Check activity
            const [activities] = await connection.query('SELECT * FROM activities WHERE _id = ?', [activityId])
            const activity = activities[0]
            if (!activity) throw new Error('活动不存在')

            if (activity.isSignupRequired && activity.maxSignup > 0) {
                const [countRows] = await connection.query('SELECT COUNT(*) as total FROM activity_signups WHERE activity_id = ?', [activityId])
                const currentCount = Number(countRows[0]?.total ?? 0)
                if (currentCount >= activity.maxSignup) {
                    throw new Error('报名人数已满')
                }
            }

            // 检查重复报名（同一手机号+同一活动只能报名一次）
            const [duplicateRows] = await connection.query(
                'SELECT COUNT(*) as count FROM activity_signups WHERE activity_id = ? AND phone = ?',
                [activityId, data.phone]
            )
            if (duplicateRows[0].count > 0) {
                throw new Error('该手机号已报名过此活动')
            }

            const sql = 'INSERT INTO activity_signups (activity_id, user_id, name, phone) VALUES (?, ?, ?, ?)'
            await connection.query(sql, [activityId, userId, data.name, data.phone])
            
            await connection.commit()
            return { activityId, userId, ...data }
        } catch (err) {
            await connection.rollback()
            throw err
        } finally {
            connection.release()
        }
    }

    async getSignups(activityId) {
        const sql = `SELECT s.*, u.avatarUrl, u.nickname FROM activity_signups s LEFT JOIN users u ON s.user_id = u._id WHERE s.activity_id = ?`
        return await db.query(sql, [activityId])
    }

    async findAll({ page = 1, limit = 10, where = {}, sort = 'createTime DESC' }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1)
        const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10))
        const offset = (pageNum - 1) * limitNum

        const conditions = ['1=1']
        const params = []
        if (where.title) {
            conditions.push('a.title LIKE ?')
            params.push(`%${where.title}%`)
        }
        if (where.status !== undefined) {
            conditions.push('a.status = ?')
            params.push(where.status)
        }
        const whereClause = conditions.join(' AND ')

        const countSql = `SELECT COUNT(*) as total FROM activities a WHERE ${whereClause}`
        const countResult = await db.query(countSql, params)
        const total = (countResult && countResult[0]) ? countResult[0].total : 0

        const sql = `SELECT a.*, 
            (SELECT COUNT(*) FROM activity_signups s WHERE s.activity_id = a._id) as signupCount
            FROM activities a 
            WHERE ${whereClause} 
            ORDER BY a.createTime DESC 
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

    async findAllSignups({ page = 1, limit = 10, activityId, keyword }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1)
        const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 10))
        const offset = (pageNum - 1) * limitNum

        const conditions = ['1=1']
        const params = []
        if (activityId) {
            conditions.push('s.activity_id = ?')
            params.push(activityId)
        }
        if (keyword) {
            conditions.push('(s.name LIKE ? OR s.phone LIKE ?)')
            params.push(`%${keyword}%`, `%${keyword}%`)
        }
        const whereClause = conditions.join(' AND ')

        const countRows = await db.query(`SELECT COUNT(*) as total FROM activity_signups s WHERE ${whereClause}`, params)
        const total = Number(countRows[0]?.total ?? 0)

        const sql = `SELECT s.*, a.title as activityTitle,
            (SELECT COUNT(*) FROM activity_signups s2 WHERE s2.activity_id = s.activity_id) as signupCount
            FROM activity_signups s
            LEFT JOIN activities a ON s.activity_id = a._id
            WHERE ${whereClause} ORDER BY s.createTime DESC LIMIT ${limitNum} OFFSET ${offset}`
        const list = await db.query(sql, params)
        return { list, total, page: pageNum, limit: limitNum }
    }
    async findUserSignups(userId) {
        // 兼容匿名报名：用户登录后按当前手机号归档历史报名记录。
        const [users] = await db.query('SELECT phone FROM users WHERE _id = ?', [userId])
        if (users && users[0] && users[0].phone) {
            await db.query(
                'UPDATE activity_signups SET user_id = ? WHERE user_id = 0 AND phone = ?',
                [userId, users[0].phone]
            )
        }

        const sql = `
            SELECT s.*, COALESCE(a.title, '历史活动 (活动已结束或移除)') as activityTitle, 'activity' as type
            FROM activity_signups s
            LEFT JOIN activities a ON s.activity_id = a._id
            WHERE s.user_id = ?
            ORDER BY s.createTime DESC`
        return await db.query(sql, [userId])
    }
}

module.exports = new ActivityService()

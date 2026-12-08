const db = require('../db')

class BaseService {
    constructor(tableName) {
        this.tableName = tableName
        this._columnsCache = null
    }

    /**
     * 获取表的列信息（带缓存）
     * @param {boolean} forceRefresh 是否强制刷新缓存
     */
    async getTableColumns(forceRefresh = false) {
        if (this._columnsCache && !forceRefresh) {
            return this._columnsCache
        }
        try {
            const columns = await db.query(`DESCRIBE ${this.tableName}`)
            this._columnsCache = columns.map(col => col.Field)
            return this._columnsCache
        } catch (err) {
            console.error(`获取表 ${this.tableName} 列信息失败:`, err.message)
            return this._columnsCache || []
        }
    }

    /**
     * 过滤数据，只保留表中实际存在的字段
     */
    async filterValidFields(data) {
        let columns = await this.getTableColumns()
        if (!columns || columns.length === 0) {
            return data
        }
        
        // 自动管理的时间字段，不应该被手动更新
        const autoManagedFields = ['createTime', 'updateTime']
        
        const filtered = {}
        const dataKeys = Object.keys(data)
        
        // 第一次尝试：检查是否有字段不在当前列缓存中
        const missingFields = dataKeys.filter(key => !columns.includes(key) && !autoManagedFields.includes(key))
        
        if (missingFields.length > 0) {
            // 发现缺失字段，强制刷新一次缓存，防止是由于表结构变更导致的
            columns = await this.getTableColumns(true)
        }

        for (const key of dataKeys) {
            // 跳过自动管理的时间字段
            if (autoManagedFields.includes(key)) {
                continue
            }
            
            if (columns.includes(key)) {
                filtered[key] = data[key]
            } else {
                console.warn(`[BaseService] 字段 ${key} 在表 ${this.tableName} 中不存在，已跳过`)
            }
        }
        return filtered
    }

    // Find all records with optional pagination and conditions
    async findAll({ page = 1, limit = 20, sort = 'createTime DESC', where = {}, params = [] } = {}) {
        const offset = (page - 1) * limit
        let sql = `SELECT * FROM ${this.tableName}`

        // basic where clause construction (string based for now, can be improved)
        if (Object.keys(where).length > 0) {
            const conditions = Object.keys(where).map(key => `${key} = ?`).join(' AND ')
            sql += ` WHERE ${conditions}`
            // ensure params matches the order of keys in where
            params = Object.values(where)
        }

        // Count total
        const countSql = `SELECT COUNT(*) as total FROM ${this.tableName} ${Object.keys(where).length > 0 ? 'WHERE ' + Object.keys(where).map(key => `${key} = ?`).join(' AND ') : ''}`
        const countResult = await db.query(countSql, params)
        const total = (countResult && countResult[0]) ? countResult[0].total : 0

        // 只允许字母、数字、下划线和空格(用于 ASC/DESC)，防止 sort 注入
        const safeSort = /^\w+ (?:ASC|DESC)(?:,\s*\w+ (?:ASC|DESC))*$/i.test(sort) ? sort : 'createTime DESC'
        sql += ` ORDER BY ${safeSort} LIMIT ${parseInt(limit, 10)} OFFSET ${parseInt(offset, 10)}`


        const rows = await db.query(sql, params)
        const normalizedRows = rows.map(row => this.normalizeRow(row))

        return {
            list: normalizedRows,
            total,
            page: parseInt(page),
            limit: parseInt(limit)
        }
    }

    async findById(id) {
        const sql = `SELECT * FROM ${this.tableName} WHERE _id = ?`
        const rows = await db.query(sql, [id])
        return this.normalizeRow(rows[0])
    }

    async findOne(where = {}, params = []) {
        const keys = Object.keys(where)
        const values = Object.values(where)
        let sql = `SELECT * FROM ${this.tableName}`
        if (keys.length > 0) {
            const conditions = keys.map(key => `${key} = ?`).join(' AND ')
            sql += ` WHERE ${conditions}`
        }
        sql += ' LIMIT 1'
        const rows = await db.query(sql, values)
        return this.normalizeRow(rows[0])
    }

    async create(data) {
        // 过滤掉不存在的字段
        const filteredData = await this.filterValidFields(data)
        // 删除 _id 字段，因为它是自动生成的
        delete filteredData._id
        const processed = this.stringifyRow(filteredData)
        const keys = Object.keys(processed)
        if (keys.length === 0) {
            throw new Error('No valid fields to insert')
        }
        const values = Object.values(processed)
        const placeholders = keys.map(() => '?').join(', ')
        const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`
        const result = await db.query(sql, values)
        return { ...processed, _id: result.insertId }
    }

    async update(id, data, expected = {}) {
        // 过滤掉不存在的字段
        const filteredData = await this.filterValidFields(data)
        delete filteredData._id
        const processed = this.stringifyRow(filteredData)
        const keys = Object.keys(processed)
        if (keys.length === 0) return null
 
        const values = Object.values(processed)
        const setClause = keys.map(key => `${key} = ?`).join(', ')
        const guards = Object.keys(expected).map(key => ` AND ${key} <=> ?`).join('')
        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE _id = ?${guards}`
 
        const result = await db.query(sql, [...values, id, ...Object.values(expected)])
        if (guards && !result.affectedRows) return null
        return this.findById(id)
    }

    async delete(id) {
        const sql = `DELETE FROM ${this.tableName} WHERE _id = ?`
        return await db.query(sql, [id])
    }

    /**
     * Normalize database row (e.g. parse JSON fields)
     */
    normalizeRow(row) {
        if (!row) return row
        const jsonFields = ['images', 'tags', 'params', 'result', 'Images', 'location', 'permissions']
        jsonFields.forEach(field => {
            if (row[field] && typeof row[field] === 'string') {
                try {
                    row[field] = JSON.parse(row[field])
                } catch (e) {
                    // Silent fail
                }
            }
        })
        return row
    }

    /**
     * Stringify JSON fields before saving
     */
    stringifyRow(data) {
        if (!data) return data
        const out = { ...data }
        const jsonFields = ['images', 'tags', 'params', 'result', 'Images', 'location', 'permissions']
        jsonFields.forEach(field => {
            if (out[field] !== undefined && typeof out[field] === 'object' && out[field] !== null) {
                out[field] = JSON.stringify(out[field])
            }
        })
        return out
    }
}

module.exports = BaseService

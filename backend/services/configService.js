const db = require('../db')

const TABLE = 'system_config'

async function get(key) {
    const rows = await db.query('SELECT value FROM ' + TABLE + ' WHERE `key` = ? LIMIT 1', [key])
    if (!rows || !rows[0]) return null
    try {
        const v = rows[0].value
        if (typeof v === 'string' && (v.startsWith('{') || v.startsWith('['))) return JSON.parse(v)
        return v
    } catch {
        return rows[0].value
    }
}

async function getAll() {
    const rows = await db.query('SELECT * FROM ' + TABLE + ' ORDER BY _id')
    const obj = {}
    for (const row of rows || []) {
        try {
            obj[row.key] = row.value && (row.value.startsWith('{') || row.value.startsWith('[')) ? JSON.parse(row.value) : row.value
        } catch {
            obj[row.key] = row.value
        }
    }
    return obj
}

async function set(key, value) {
    const str = typeof value === 'object' ? JSON.stringify(value) : String(value)
    await db.query(
        'INSERT INTO ' + TABLE + ' (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updateTime = CURRENT_TIMESTAMP',
        [key, str]
    )
    return get(key)
}

module.exports = { get, getAll, set }

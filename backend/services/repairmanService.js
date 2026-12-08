const BaseService = require('./baseService')
const db = require('../db/index')

class RepairmanService extends BaseService {
  constructor() {
    super('repairmen')
  }

  async findAll({ page = 1, limit = 10, keyword = '', status = '' }) {
    const pageNum = parseInt(page) || 1
    const limitNum = parseInt(limit) || 10
    const offset = (pageNum - 1) * limitNum

    const conditions = []
    const params = []

    if (keyword) {
      conditions.push('(name LIKE ? OR phone LIKE ?)')
      params.push(`%${keyword}%`, `%${keyword}%`)
    }

    if (status !== '') {
      conditions.push('status = ?')
      params.push(status)
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
    
    const countSql = `SELECT COUNT(*) as total FROM repairmen ${whereClause}`
    const countResult = await db.query(countSql, params)
    const total = countResult[0]?.total || 0

    const paramsWithLimit = [...params, limitNum, offset]
    const sql = `SELECT * FROM repairmen ${whereClause} ORDER BY createTime DESC LIMIT ? OFFSET ?`
    const list = await db.query(sql, paramsWithLimit)

    return { list, total, page: pageNum, limit: limitNum }
  }
}

module.exports = new RepairmanService()

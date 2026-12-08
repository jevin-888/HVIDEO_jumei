/**
 * 仅确保默认管理员存在（不执行 schema）。
 * 部署时在「已用 mysql 导入 schema.sql」之后执行。
 * 用法：node scripts/ensure-default-admin.js
 */
require('dotenv').config()
const db = require('../db/index')
const bcrypt = require('bcryptjs')

async function main() {
  const adminCheck = await db.query('SELECT * FROM admins WHERE username = ?', ['admin'])
  if (adminCheck.length === 0) {
    const initialPassword = process.env.DEFAULT_ADMIN_PASSWORD
    if (!initialPassword || String(initialPassword).length < 8) {
      throw new Error('请设置至少 8 位的 DEFAULT_ADMIN_PASSWORD 后再创建默认管理员')
    }
    const hashed = await bcrypt.hash(String(initialPassword), 10)
    await db.query(
      'INSERT INTO admins (username, password, name, role) VALUES (?, ?, ?, ?)',
      ['admin', hashed, '超级管理员', 'super_admin']
    )
    console.log('✅ 默认管理员创建成功，请使用 DEFAULT_ADMIN_PASSWORD 登录并尽快修改')
  } else {
    console.log('⚠️  默认管理员已存在')
  }
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

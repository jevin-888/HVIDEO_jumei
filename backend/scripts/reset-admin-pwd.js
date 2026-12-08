/**
 * 重置管理员密码
 * 用法：在 backend 目录执行 node scripts/reset-admin-pwd.js [username] [newPassword]
 * 示例：node scripts/reset-admin-pwd.js admin "NewStrongPassword"
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })
const bcrypt = require('bcryptjs')
const db = require('../db')

async function main() {
  const username = process.argv[2]
  const newPassword = process.argv[3]
  if (!username || !newPassword || String(newPassword).length < 8) {
    throw new Error('用法: node scripts/reset-admin-pwd.js <username> <newPassword>，密码至少 8 位')
  }
  const hashed = await bcrypt.hash(String(newPassword), 10)
  await db.query('UPDATE admins SET password = ? WHERE username = ?', [hashed, username])
  const rows = await db.query('SELECT _id, username, name FROM admins WHERE username = ?', [username])
  const row = rows && rows[0]
  if (row) {
    console.log(`已重置 ${username} 的密码`)
  } else {
    console.log(`用户 ${username} 不存在`)
  }
  process.exit(0)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})

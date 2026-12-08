/**
 * 初始化 MySQL 数据库
 * 运行: node scripts/init-database.js
 */
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const db = require('../db/index')
const bcrypt = require('bcryptjs')

async function initDatabase() {
  try {
    console.log('开始初始化数据库...')
    
    // 读取数据库模式文件
    const schemaPath = path.join(__dirname, '../db/schema.sql')
    const schema = fs.readFileSync(schemaPath, 'utf8')
      .replace(/^\s*--.*$/gm, '')
    
    // 分割并执行每个 SQL 语句
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0)
    
    for (const statement of statements) {
      if (statement.trim()) {
        await db.query(statement)
        console.log('✓ 执行:', statement.substring(0, 50) + '...')
      }
    }
    
    console.log('✅ 数据库表结构创建完成')
    
    // 初始化默认管理员账号。生产和新环境必须显式提供初始密码。
    const adminCheck = await db.query('SELECT * FROM admins WHERE username = ?', ['admin'])
    if (adminCheck.length === 0) {
      const initialPassword = process.env.DEFAULT_ADMIN_PASSWORD
      if (!initialPassword || String(initialPassword).length < 8) {
        throw new Error('请设置至少 8 位的 DEFAULT_ADMIN_PASSWORD 后再初始化默认管理员')
      }
      const hashed = await bcrypt.hash(String(initialPassword), 10)
      await db.query(
        'INSERT INTO admins (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin', hashed, '超级管理员', 'super_admin']
      )
      console.log('✅ 默认管理员账号创建成功，请使用 DEFAULT_ADMIN_PASSWORD 登录并尽快修改')
    } else {
      console.log('⚠️  管理员账号已存在')
    }
    
    console.log('🎉 数据库初始化完成！')
    process.exit(0)
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error)
    process.exit(1)
  }
}

initDatabase()

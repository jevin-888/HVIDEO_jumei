const mysql = require('mysql2/promise')

const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']
const missingEnv = requiredEnv.filter((key) => !process.env[key])
if (missingEnv.length > 0) {
    throw new Error(`Missing required database environment variables: ${missingEnv.join(', ')}`)
}

// Database configuration
const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true // Enable multiple statements for critical init scripts
}

// Create connection pool
const pool = mysql.createPool(config)

// Helper function to execute queries
async function query(sql, params) {
    try {
        // 使用 query 而不是 execute，因为 execute 对 LIMIT/OFFSET 参数有严格类型要求
        const [rows, fields] = await pool.query(sql, params)
        return rows
    } catch (err) {
        console.error('Database query error:', err.message, '\nSQL:', sql)
        throw err
    }
}

// Export pool and helper
module.exports = {
    pool,
    query
}

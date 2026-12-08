/**
 * PM2配置文件
 * 用于生产环境进程管理
 */
module.exports = {
  apps: [{
    name: 'jumei-backend',
    script: './server.js',
    instances: 2, // 启动2个实例（根据CPU核心数调整）
    exec_mode: 'cluster', // 集群模式
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s'
  }]
}

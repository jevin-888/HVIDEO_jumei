const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./app');
const cron = require('node-cron');
const databaseService = require('./services/databaseService');

// 每天凌晨 2:00 自动备份数据库，并保留最近 7 天的备份
cron.schedule('0 2 * * *', async () => {
    console.log(`[${new Date().toLocaleString()}] 开始执行定时备份任务...`);
    try {
        const result = await databaseService.backup();
        console.log(`[Cron] 备份成功: ${result.fileName}`);
        
        const deletedCount = await databaseService.cleanOldBackups(7);
        if (deletedCount > 0) {
            console.log(`[Cron] 已自动清理 ${deletedCount} 个 7 天前的旧备份`);
        }
    } catch (err) {
        console.error('[Cron] 定时备份任务失败:', err.message);
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Jumei backend listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
});

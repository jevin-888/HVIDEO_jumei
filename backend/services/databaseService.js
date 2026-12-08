const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

class DatabaseService {
    constructor() {
        // 备份文件存储目录
        this.backupDir = path.join(__dirname, '../backups');
        if (!fs.existsSync(this.backupDir)) {
            fs.mkdirSync(this.backupDir, { recursive: true });
        }
    }

    /**
     * 执行数据库备份
     */
    async backup() {
        const date = new Date();
        const timestamp = date.getFullYear() + 
            String(date.getMonth() + 1).padStart(2, '0') + 
            String(date.getDate()).padStart(2, '0') + '_' +
            String(date.getHours()).padStart(2, '0') +
            String(date.getMinutes()).padStart(2, '0') +
            String(date.getSeconds()).padStart(2, '0');
        
        const fileName = `jumei_backup_${timestamp}.sql`;
        const filePath = path.join(this.backupDir, fileName);
        
        const host = process.env.DB_HOST || 'localhost';
        const user = process.env.DB_USER;
        const password = process.env.DB_PASSWORD;
        const dbName = process.env.DB_NAME;
        if (!user || !password || !dbName) {
            throw new Error('数据库备份缺少必要环境变量');
        }

        // 注意：在 Linux 环境下，密码带特殊字符建议用单引号包裹
        const cmd = `mysqldump -h ${host} -u ${user} -p'${password}' ${dbName} > "${filePath}"`;
        
        return new Promise((resolve, reject) => {
            exec(cmd, (error, stdout, stderr) => {
                if (error) {
                    process.env.NODE_ENV !== 'production' && console.error('Backup command error:', stderr);
                    reject(new Error('备份命令执行失败'));
                } else {
                    const stats = fs.statSync(filePath);
                    resolve({
                        fileName,
                        size: stats.size,
                        createTime: date
                    });
                }
            });
        });
    }

    /**
     * 获取备份文件列表
     */
    async getBackups() {
        if (!fs.existsSync(this.backupDir)) return [];
        
        const files = fs.readdirSync(this.backupDir);
        const backups = files
            .filter(f => f.endsWith('.sql'))
            .map(f => {
                const filePath = path.join(this.backupDir, f);
                const stats = fs.statSync(filePath);
                return {
                    fileName: f,
                    size: stats.size,
                    createTime: stats.mtime
                };
            })
            .sort((a, b) => b.createTime - a.createTime);
        
        return backups;
    }

    /**
     * 还原数据库
     */
    async restore(fileName) {
        const filePath = path.join(this.backupDir, fileName);
        if (!fs.existsSync(filePath)) {
            throw new Error('备份文件不存在');
        }

        const host = process.env.DB_HOST || 'localhost';
        const user = process.env.DB_USER;
        const password = process.env.DB_PASSWORD;
        const dbName = process.env.DB_NAME;
        if (!user || !password || !dbName) {
            throw new Error('数据库还原缺少必要环境变量');
        }

        const cmd = `mysql -h ${host} -u ${user} -p'${password}' ${dbName} < "${filePath}"`;
        
        return new Promise((resolve, reject) => {
            exec(cmd, (error, stdout, stderr) => {
                if (error) {
                    process.env.NODE_ENV !== 'production' && console.error('Restore command error:', stderr);
                    reject(new Error('还原命令执行失败'));
                } else {
                    resolve(true);
                }
            });
        });
    }

    /**
     * 删除备份文件
     */
    async deleteBackup(fileName) {
        const filePath = path.join(this.backupDir, fileName);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    }

    /**
     * 清理过期备份
     */
    async cleanOldBackups(days = 7) {
        try {
            const backups = await this.getBackups();
            const now = new Date();
            const threshold = days * 24 * 60 * 60 * 1000;
            
            let deletedCount = 0;
            for (const backup of backups) {
                if (now - new Date(backup.createTime) > threshold) {
                    await this.deleteBackup(backup.fileName);
                    deletedCount++;
                }
            }
            return deletedCount;
        } catch (err) {
            console.error('[DatabaseService] Cleanup old backups error:', err.message);
            return 0;
        }
    }
}

module.exports = new DatabaseService();

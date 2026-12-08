# 上传目录配置说明

## 当前生产配置（2026-09-19 核实）

### 上传目录位置
```
/var/data/jumei/uploads/
```

### 配置说明
- **后端配置**: 运行时读取 `backend/.env`，生产值为 `UPLOADS_DIR=/var/data/jumei/uploads`；上传写入与静态读取共用此目录。
- **Nginx 配置**: `location ^~ /api/` 与 `location ^~ /uploads/` 转发后端，避免图片后缀命中管理后台静态资源正则。`/api/uploads/` 是当前上传返回的统一地址，`/uploads/` 保留既有图片链接。
- **数据库存储**: 相对路径 `/api/uploads/文件名.png`
- **完整 URL**: `https://mjm.jumei2023.com/api/uploads/文件名.png`

### 目录用途
```
/var/data/jumei/uploads/          ← 当前持久化目录
/var/www/jumei/backend/.env       ← 当前配置来源
/var/www/jumei/backend/uploads/   ← 历史目录，不是当前上传写入位置
/var/www/jumei/admin/dist/        ← 管理后台构建产物
```

2026-09-19 修复历史目录迁移遗漏：从旧目录补齐 9 个文件，保留现网 7 个同名但内容不同的文件；旧目录完整备份并保留。修复后当前目录有 489 个条目，数量会随上传增加。不得根据旧文档将 `/var/data/jumei/uploads/` 删除或重建。

### 维护注意事项
1. 部署前核对实际进程环境与 `.env`，确认上传写入和图片读取使用同一个持久化目录。
2. 备份当前目录；有历史目录时先比对文件名与哈希，不能只备份当前目录就认为历史图片完整。
3. 不要再使用 `/tmp` 或其他临时目录存储上传文件
4. 发布包不得包含本地上传目录。迁移只补缺失文件，冲突保留并记录，禁止无依据覆盖。
5. 部署验证必须从数据库收集图片引用，检查线上 HTTP 状态、图片 Content-Type 及内容哈希；仅验证 JSON 接口成功不能证明图片可用。
6. 检查 Nginx 临时目录属主与实际 worker 用户一致。现网 worker 为 `www-data`，`/var/lib/nginx/{body,proxy,fastcgi,uwsgi,scgi}` 应为 `www-data:www-data`、权限 700。独立语法检查配置不得遗漏 `user` 并共享现网临时目录，以免默认用户重设目录属主。
7. 必须补充外网并发与慢速图片下载测试，校验完整长度及哈希；服务器本机快速下载不一定触发反向代理落盘，无法检出所有临时目录权限问题。

### 验证命令
```bash
# 检查 uploads 目录
ls /var/data/jumei/uploads/ | wc -l

# 检查配置
grep UPLOADS_DIR /var/www/jumei/backend/.env

# 测试图片访问
curl -I https://mjm.jumei2023.com/api/uploads/测试文件名.png
```

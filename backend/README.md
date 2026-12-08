# 居美后端 API

这是居美建材家居广场的自建后端服务，使用 Express + MySQL 构建，为微信小程序、维修员端和 Vue 管理后台提供 REST API。

## 技术栈

- Express.js
- MySQL (`mysql2/promise`)
- JWT 鉴权
- Multer 图片上传
- PM2 进程管理
- Nginx 反向代理

## 环境变量

后端启动时读取 `backend/.env`：

```env
PORT=3000
NODE_ENV=production
DB_HOST=localhost
DB_USER=...
DB_PASSWORD=...
DB_NAME=jumei
DB_PORT=3306
JWT_SECRET=...
WX_APPID=...
WX_SECRET=...
UPLOADS_DIR=/var/data/jumei/uploads
```

生产环境必须使用强 `JWT_SECRET`，并保证 `UPLOADS_DIR` 指向持久化目录，避免部署覆盖已上传图片。
源码只保留 `backend/.env.example` 模板，真实 `.env` 文件应由本机或服务器私有维护。

## 启动

```bash
npm install
npm run dev
npm start
```

默认端口为 `3000`。

## 主要 API

### 公开/小程序

- `GET /api/banners`
- `GET /api/mall-info`
- `GET /api/payment-config`
- `GET /api/merchants`
- `GET /api/activities`
- `GET /api/products`
- `GET /api/services/categories`
- `GET /api/services/list`

### 认证

- `POST /api/auth/wx-login`
- `POST /api/auth/bind-phone`
- `POST /api/auth/admin/login`
- `GET /api/auth/admin/me`

### 用户与积分

- `GET /api/users/profile`
- `PUT /api/users/profile`
- `GET /api/points/records`
- `GET /api/users/invite-stats`
- `GET /api/points/user-points`
- `GET /api/points/products`
- `POST /api/points/exchange`
- `POST /api/points/sign-in`
- `POST /api/points/share`

### 服务与维修员

- `POST /api/services/orders`
- `GET /api/services/orders`
- `GET /api/services/orders/:id`
- `PUT /api/services/orders/:id/complete`
- `POST /api/services/orders/:id/review`
- `POST /api/repairmen/login`
- `POST /api/repairmen/register`
- `GET /api/repairmen/me/orders`
- `PUT /api/repairmen/me/orders/:id/start`
- `PUT /api/repairmen/me/orders/:id/pending-pay`
- `PUT /api/repairmen/me/orders/:id/finish`

### 管理后台

- `GET /api/admin/stats`
- `GET /api/admin/config`
- `PUT /api/admin/config`
- `GET /api/admin/departments`
- `GET /api/admin/roles`
- `GET /api/admin/admins`
- `GET /api/admin/members`
- `GET /api/admin/merchants`
- `GET /api/admin/activities`
- `GET /api/service-manage/*`
- `GET /api/points-manage/*`

## 支付说明

当前未接入微信 JSAPI 支付。生产流程使用后台收款码：

- 管理后台保存 `payment_config`
- 小程序通过 `GET /api/payment-config` 展示二维码
- 旧 `/api/payment/*` 占位路由已删除，当前不提供微信 JSAPI 支付接口

## 数据库

基础建表脚本：

- `db/schema.sql`

生产幂等补丁：

- `db/production-fix-20260629.sql`

部署时建议先导入 `schema.sql`，再重复执行生产补丁，确保角色权限、维修员派单、核销码、报名核销、邀请字段等结构齐全。

## 部署

PM2：

```bash
cd /var/www/jumei/backend
npm install --production
pm2 start server.js --name jumei-backend
pm2 save
```

后续发版使用：

```bash
pm2 restart jumei-backend
```

部署后验证：

```bash
curl https://mjm.jumei2023.com/health
curl https://mjm.jumei2023.com/api/payment-config
pm2 list
pm2 logs jumei-backend --lines 100
nginx -t
```

## 注意事项

- 不要把生产上传目录放在会被部署脚本清空的代码目录下。
- `server.js` 不输出密钥、密钥长度或 `.env` 内容。
- 当前自动化测试为空，需要补充接口级测试。

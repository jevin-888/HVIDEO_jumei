# 居美建材家居广场

居美建材家居广场项目包含微信小程序用户端、维修员端、Vue 管理后台和自建 Node.js 后端。当前主架构为 **微信小程序 + Vue 3 + Express + MySQL + Nginx/PM2**，不依赖微信云开发数据库或云函数作为主业务后端。

## 当前架构

| 模块 | 目录 | 技术 | 说明 |
| --- | --- | --- | --- |
| 小程序用户端 | `miniprogram/` | 微信小程序原生 | 首页、商场、服务预约、积分商城、个人中心、核销与邀请 |
| 维修员端 | `miniprogram/pages/repairman/` | 微信小程序页面 | 维修员登录、接单后订单流转、扫码收款提示 |
| 管理后台 | `admin/` | Vue 3 + Vite + Element Plus | 系统、平台、会员、商家、活动、服务、积分商城管理 |
| 后端 API | `backend/` | Express + MySQL + JWT | REST API、文件上传、权限控制、数据库备份 |
| 数据库 | `backend/db/` | MySQL | 建表脚本、生产幂等补丁、迁移脚本 |
| 运维脚本 | `scripts/` | PowerShell/Markdown | 服务器登录说明、后端快速发版 |

线上入口：

- 管理后台和 API 域名：`https://mjm.jumei2023.com`
- API 基础路径：`https://mjm.jumei2023.com/api`
- 后端健康检查：`https://mjm.jumei2023.com/health`

## 主要功能

### 小程序端

- 首页：轮播图、商场信息、商家展示、活动和特价产品入口。
- 商场：商家列表、楼层/分类筛选、商家详情。
- 服务：服务分类、服务列表、服务详情、预约下单、订单列表、订单详情、完成与评价。
- 维修员：手机号密码登录、查看分配订单、开始作业、转待付款、完成作业。
- 积分商城：积分余额、商品分类、商品列表、商品详情、积分兑换、兑换记录和二维码核销码。
- 会员中心：个人资料、积分明细、服务订单、报名记录、邀请统计、核销与赠送积分。
- 活动/特价产品：列表、详情、报名、报名记录查看。

### 管理后台

- 系统管理：部门、角色、管理员、操作日志、登录日志、数据库备份。
- 平台管理：平台信息、轮播图、收款码配置。
- 会员管理：会员列表、详情、启停、核销员和积分管理员标记。
- 商家管理：商家列表、商家资料、楼层、推荐和状态。
- 活动管理：特惠活动、活动报名记录。
- 特价产品：产品管理、报名记录。
- 服务管理：服务分类、服务项目、服务订单、维修员、评价、积分规则。
- 积分商城：商品分类、积分商品、兑换记录、积分明细、积分统计。

## 支付状态

当前未接入微信 JSAPI 支付、退款或支付回调。生产支付能力为：

1. 管理后台在“平台管理 -> 收款设置”上传收款二维码并填写说明。
2. 小程序服务订单、订单详情和维修员订单页面通过 `/api/payment-config` 获取二维码。
3. 用户扫码支付后，由维修员或后台按线下流程确认订单状态。

微信 JSAPI 支付尚未接入，旧 `/api/payment/*` 占位路由已删除。当前收款码流程使用 `/api/payment-config`；后续接入微信支付需要单独实现商户配置、回调及对账/退款流程。

## 开发运行

### 后端

```powershell
cd D:\HVIDEO\jumei\backend
npm install
npm run dev
```

后端读取 `backend/.env`，关键配置包括：

- `PORT`
- `NODE_ENV`
- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `DB_PORT`
- `JWT_SECRET`
- `WX_APPID`
- `WX_SECRET`
- `UPLOADS_DIR`（生产建议为 `/var/data/jumei/uploads`）

可从 `backend/.env.example` 复制生成本机私有 `backend/.env`。不要把真实 `.env` 或生产密钥提交到源码目录。

### 管理后台

```powershell
cd D:\HVIDEO\jumei\admin
npm install
npm run dev
npm run build
```

后台请求使用相对路径 `/api`，本地开发由 Vite 代理，生产由 Nginx 代理到后端。

### 小程序

使用微信开发者工具打开 `D:\HVIDEO\jumei\miniprogram`。生产 API 域名在 `miniprogram/app.js` 中配置为 `https://mjm.jumei2023.com`。

## 数据库

主库为 MySQL，基础 schema 位于：

- `backend/db/schema.sql`

生产幂等补丁位于：

- `backend/db/production-fix-20260629.sql`

该补丁用于补齐角色权限字段、维修员派单字段、核销字段、兑换记录核销码、邀请字段等，可以重复执行。

## 部署

推荐使用定向安全部署，不使用会清空远端目录的完整重建脚本。

部署前先备份：

```bash
mysqldump -u <user> -p jumei > /var/www/jumei/backend/backups/jumei_before_deploy.sql
cp /var/www/jumei/backend/.env /var/www/jumei/backend/.env.bak
tar -czf /var/www/jumei/uploads_before_deploy.tar.gz /var/data/jumei/uploads
```

常规流程：

1. 本地构建管理后台：`cd D:\HVIDEO\jumei\admin && npm run build`
2. 上传后端变更文件和 `admin/dist`
3. 执行 `backend/db/production-fix-20260629.sql`
4. 确认生产 `.env` 使用 `NODE_ENV=production`、`DB_HOST=localhost`、`UPLOADS_DIR=/var/data/jumei/uploads`
5. `pm2 restart jumei-backend`
6. `nginx -t` 后 reload
7. 验证 `/health`、`/api/payment-config`、关键业务页面

## 验证命令

```powershell
cd D:\HVIDEO\jumei\backend
npm test -- --runInBand

cd D:\HVIDEO\jumei
Get-ChildItem backend -Recurse -Include *.js |
  Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
  ForEach-Object { node --check $_.FullName }

cd D:\HVIDEO\jumei\admin
npm run build
```

当前测试套件为空，`npm test` 只验证 Jest 能运行。上线前仍需要手动验证后台登录、收款码上传/保存、服务订单、维修员派单、积分兑换、报名核销和小程序首页。


## 2026-09-19：小程序12问题修复

逐项核对、接口契约、测试结果和发布顺序见 `docs/小程序12-修复记录-20260919.md`。
本次新增数据库补丁：`backend/db/production-fix-20260919.sql`，必须先执行再发布代码。
管理后台构建目录：`admin/dist`；小程序发布源目录：`miniprogram`。

## 2026-09-19：API 与重复代码清理

修改、测试与交付记录见 `docs/API与重复代码清理记录-20260919.md`，接口迁移见 `docs/API规范与迁移-20260919.md`，逐项路由与调用方见 `docs/API调用清单.md`。

2026-09-19 18:54 已完成生产后台部署及真实数据库/HTTPS 验证，免密登录、备份和恢复资料见 [服务器部署记录](docs/服务器部署记录-20260919.md)。最新交付包为 `releases/jumei-production-20260919.zip`。

19:13 修复品牌图片历史文件遗漏及 Nginx 图片映射；115 张图片的 230 个 HTTPS 地址检查通过，详见 [修复记录](docs/品牌图片404修复记录-20260919.md)。配置与记录增量包：`releases/jumei-image-fix-20260919.zip`；图片文件已在服务器补齐，不随源码打包。

本次已删除冗余旧接口，分页统一为 `page/limit`，更新使用 PUT。需配套发布三端，不能将旧客户端与新后端混用。长期检查：`node scripts/check-api-contract.cjs`、`node scripts/check-source-hygiene.cjs`。

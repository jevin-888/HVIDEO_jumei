# 居美建材家居广场 - 管理后台

## 项目简介

这是居美建材家居广场小程序的管理后台系统，基于 Vue 3 + Element Plus 开发，通过 HTTP 请求访问**自建后端 API**（Node.js + Express + MySQL），不依赖微信云开发。

## 技术栈

- **框架**: Vue 3
- **UI组件库**: Element Plus
- **状态管理**: Pinia
- **路由**: Vue Router
- **构建工具**: Vite
- **HTTP客户端**: Axios

## 功能模块

### 1. 系统管理
- 部门管理
- 角色管理
- 管理员管理
- 操作日志
- 登录日志

### 2. 平台管理
- 平台信息设置
- 轮播图管理

### 3. 会员管理
- 会员列表
- 会员详情
- 角色设置（核销员、积分管理员）

### 4. 商家管理
- 商家列表
- 商家信息管理

### 5. 特价产品管理
- 特价产品列表
- 报名记录查看

### 6. 服务管理
- 服务分类管理
- 服务管理
- 服务订单管理
- 服务评价管理
- 积分规则配置

### 7. 积分商城管理
- 商品分类管理
- 积分商品管理
- 兑换记录管理
- 积分明细查看
- 积分统计

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置后端API地址

#### 方式一：使用环境变量（推荐）

创建 `.env.development` 文件：
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

#### 方式二：修改配置文件

编辑 `src/utils/request.js`，修改 `baseURL`：
```javascript
baseURL: 'http://localhost:3000/api'
```

### 3. 启动后端服务

```bash
cd ../backend
npm install
npm run dev
```

后端服务运行在 `http://localhost:3000`

### 4. 运行前端开发服务器

```bash
npm run dev
```

访问 http://localhost:3001

### 5. 构建生产版本

```bash
npm run build
```

**注意**: 生产环境需要配置 `.env.production` 文件，设置正确的API地址。

## 项目结构

```
admin/
├── src/
│   ├── assets/          # 静态资源
│   ├── components/       # 公共组件
│   ├── layout/          # 布局组件
│   ├── router/          # 路由配置
│   ├── store/           # 状态管理
│   ├── styles/          # 全局样式
│   ├── utils/           # 工具函数
│   │   ├── api.js       # 自建后端 API 请求封装
│   │   └── request.js   # 请求相关工具（如有）
│   ├── views/           # 页面组件
│   │   ├── system/      # 系统管理
│   │   ├── platform/    # 平台管理
│   │   ├── members/     # 会员管理
│   │   ├── merchants/   # 商家管理
│   │   ├── products/    # 特价产品
│   │   ├── services/    # 服务管理
│   │   └── points/      # 积分商城
│   ├── App.vue          # 根组件
│   └── main.js          # 入口文件
├── index.html           # HTML模板
├── package.json         # 项目配置
└── vite.config.js       # Vite配置
```

## API调用说明

### HTTP API调用

管理后台通过调用后端HTTP接口来实现数据操作：

```javascript
import { getDepartments } from '@/api/admin'

// 调用API接口
const res = await getDepartments({
  page: 1,
  limit: 10,
  keyword: ''
})
```

### API接口列表

所有API接口封装在以下文件中：
- `src/api/admin.js` - 系统管理、平台管理、会员管理、商家管理、特价产品管理
- `src/api/service.js` - 服务管理相关
- `src/api/points.js` - 积分商城管理相关

### 接口格式

所有接口统一返回格式：
```json
{
  "code": 0,
  "data": {},
  "message": "成功"
}
```

## 注意事项

1. **后端服务**: 需要先启动后端服务（`backend`目录），默认端口3000
2. **API地址**: 确保前端配置的API地址与后端服务地址一致
3. **跨域问题**: 后端已配置CORS，开发环境无需额外配置
4. **认证方式**: 使用JWT Token认证，登录后Token存储在localStorage
5. **图片上传**: 图片上传使用Multer中间件，需要配置上传目录
6. **数据库**: 确保MySQL服务已启动并配置正确的连接地址

## 开发建议

1. **后端接口**: 管理后台接口由自建后端 `backend` 提供（见 `backend/routes/admin.js` 等）
2. **认证系统**: 实现JWT Token认证和权限验证
3. **错误处理**: 统一错误处理和响应格式
4. **数据验证**: 使用Joi或express-validator进行数据验证
5. **日志记录**: 添加操作日志和错误日志
6. **性能优化**: 添加数据缓存和查询优化
7. **安全加固**: 实现CSRF防护、XSS防护等安全措施

## 后续优化

- [ ] 实现完整的登录认证系统
- [ ] 添加权限控制
- [ ] 优化移动端体验
- [ ] 添加数据导出功能
- [ ] 实现图片上传功能
- [ ] 添加数据统计图表
- [ ] 优化加载性能

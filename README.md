# 校园食堂评分系统

[English](./README.en.md) | 简体中文

一个面向校园场景的食堂店铺/菜品评分系统。支持多楼栋多区域、用户提交、管理员审核、图片上传、评论、搜索、留言板、暗色模式、移动端适配。

## ✨ 功能

- **多级地点**：楼栋 → 区域（如 红楼 → 一楼 / 二楼）
- **店铺评分**：1-5 星评分 + 评论 + 店铺图片
- **菜品管理**：每个店铺可发布菜品，菜品独立评分，支持价格、口味
- **用户提交**：游客可提交店铺/菜品，管理员审核后公开
- **图片上传**：自动转 WebP + 压缩到 1280px / 80% 质量
- **全局搜索**：店铺和菜品名称、描述、口味
- **排序筛选**：按评分 / 评论数 / 最新排序
- **留言板**：用户可发表留言，管理员可置顶/删除
- **打赏支持**：后台上传收款二维码，前端展示打赏页面
- **暗色模式**：一键切换浅/暗主题
- **响应式设计**：桌面侧边栏 + 移动端汉堡菜单 + 底部 Tab 栏
- **管理后台**：审核、CRUD、评论管理、留言板管理、敏感词管理、系统设置、修改密码

## 🛠️ 技术栈

- **前端**: Next.js 14 + React 18 + TypeScript + shadcn/ui + Tailwind CSS + Font Awesome
- **后端**: Node.js + Express + TypeScript
- **数据库**: SQLite（better-sqlite3，WAL 模式）
- **图片**: sharp（自动压缩 + WebP 转换）
- **认证**: JWT + bcrypt（仅管理员登录，普通用户无需注册）

## 🚀 快速开始

### 前置要求

- Node.js ≥ 18
- npm

### 安装

```bash
# 后端
cd backend
npm install
cp .env.example .env   # 按需修改

# 前端
cd ../frontend
npm install
```

### 开发模式启动

```bash
# 终端 1：后端（端口 4001）
cd backend && npm run dev

# 终端 2：前端（端口 4000）
cd frontend && npm run dev
```

也可以一键启动：
- Windows: `start.bat`
- Linux / macOS: `./start.sh`

### 访问

- 前端：http://localhost:4000
- API：http://localhost:4001
- 管理后台：http://localhost:4000/admin/login（默认账号 `admin` / `admin123`，**首次登录后请立即修改**）

## 📦 生产部署

### 1. 服务器要求

- Linux + Node.js ≥ 18
- 建议 ≥ 1GB 内存
- 反向代理（Nginx 或 Caddy）+ HTTPS 证书

### 2. 配置环境变量

`backend/.env` 文件（**不要提交到 git**）：

```bash
NODE_ENV=production
PORT=4001

# 必填：JWT 密钥（≥32 字符随机串）
# 生成: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=<生成的随机字符串>

# 必填：CORS 白名单（多个用逗号分隔）
CORS_ORIGINS=https://food.yourschool.edu

# 必填（生产环境）：管理员密码
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<强密码，至少8位含字母和数字>
```

### 3. 编译

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

### 4. 用 PM2 启动

```bash
npm install -g pm2

# 启动前后端
pm2 start ecosystem.config.js --env production

# 查看状态
pm2 status

# 查看日志
pm2 logs

# 开机自启
pm2 startup
pm2 save
```

### 5. Nginx 反向代理（参考）

```nginx
server {
    listen 80;
    server_name food.yourschool.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name food.yourschool.edu;

    ssl_certificate     /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    client_max_body_size 12M;

    # 前端
    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 后端 API
    location /api/ {
        proxy_pass http://127.0.0.1:4001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # 用户上传的图片
    location /uploads/ {
        proxy_pass http://127.0.0.1:4001;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 6. 数据库备份（推荐）

```bash
# 单次备份
cd backend && npm run backup

# 每天凌晨 3 点自动备份（cron）
crontab -e
# 添加：
# 0 3 * * * cd /path/to/school_food/backend && /usr/bin/node scripts/backup.js >> ../logs/backup.log 2>&1
```

备份保留 14 天，存放在 `backend/data/backups/`。

## 🔒 安全说明

- ✅ 所有 SQL 使用参数化查询，防 SQL 注入
- ✅ 文件上传：sharp 校验图片头 + 内存暂存 + 随机文件名 + WebP 转换
- ✅ 评分 IP 限流：同 IP 24 小时内不能重复评同一店铺/菜品
- ✅ 登录限流：单 IP 15 分钟最多 10 次失败
- ✅ 上传限流：单 IP 每分钟最多 10 次
- ✅ 留言限流：单 IP 每分钟最多 1 条
- ✅ JSON body 限制 1MB
- ✅ helmet 安全头（CSP、防 clickjacking、MIME 嗅探等）
- ✅ JWT_SECRET 强制配置（生产环境未配置直接退出）
- ✅ 生产环境强制配置 ADMIN_PASSWORD
- ✅ 生产环境未配置 CORS_ORIGINS 会打印警告
- ✅ CORS 白名单（生产环境必须配置 `CORS_ORIGINS`）
- ✅ 评论/留言敏感词过滤 + 长度限制
- ✅ 敏感词可后台动态管理，支持一键扫描清除违规内容
- ✅ 数据库 bcrypt 密码哈希（cost=10）
- ✅ 密码策略：至少 8 位，必须包含字母和数字
- ✅ 输入长度校验：店铺名/菜品名 ≤ 50 字，描述 ≤ 500 字，留言 ≤ 300 字

## 🗂️ 项目结构

```
school_food/
├── backend/                    # Express 后端
│   ├── src/
│   │   ├── routes/             # API 路由
│   │   │   ├── areas.ts        # 区域 CRUD
│   │   │   ├── buildings.ts    # 楼栋 CRUD
│   │   │   ├── shops.ts        # 店铺 CRUD + 评分
│   │   │   ├── dishes.ts       # 菜品 CRUD + 评分
│   │   │   ├── ratings.ts      # 评分/评论管理
│   │   │   ├── auth.ts         # 管理员认证
│   │   │   ├── upload.ts       # 图片上传
│   │   │   ├── search.ts       # 全局搜索
│   │   │   ├── messages.ts     # 留言板
│   │   │   ├── settings.ts     # 系统设置（打赏二维码）
│   │   │   └── sensitive.ts    # 敏感词管理
│   │   ├── middleware/         # JWT 认证
│   │   ├── utils/              # IP/敏感词等工具
│   │   └── db.ts               # SQLite 初始化 + 迁移
│   ├── data/                   # 数据库文件 + 备份
│   ├── uploads/                # 用户上传的图片
│   ├── scripts/backup.js       # 备份脚本
│   └── .env.example
│
├── frontend/                   # Next.js 前端
│   └── src/
│       ├── app/                # App Router 页面
│       │   ├── page.tsx        # 首页
│       │   ├── area/[id]/      # 区域详情
│       │   ├── shop/[id]/      # 店铺详情
│       │   ├── dish/[id]/      # 菜品详情
│       │   ├── search/         # 搜索页
│       │   ├── submit/         # 提交店铺
│       │   ├── messages/       # 留言板
│       │   ├── tip/            # 打赏页面
│       │   └── admin/          # 管理后台
│       │       ├── login/      # 登录
│       │       ├── dashboard/  # 仪表盘
│       │       ├── shops/      # 店铺管理
│       │       ├── dishes/     # 菜品管理
│       │       ├── areas/      # 区域管理
│       │       ├── comments/   # 评论管理
│       │       ├── messages/   # 留言板管理
│       │       ├── settings/   # 系统设置
│       │       ├── sensitive/  # 敏感词管理
│       │       └── password/   # 修改密码
│       ├── components/         # 复用组件
│       └── lib/                # API 客户端 + 工具
│
├── ecosystem.config.js         # PM2 配置
├── start.bat / start.sh        # 开发启动脚本
└── README.md
```

## 📡 API 速览

完整 API 见各 `routes/*.ts` 源文件。下面是关键接口：

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/buildings` | 获取楼栋树（含区域） |
| GET | `/api/areas/:id/shops` | 获取区域内已审核店铺 |
| GET | `/api/shops/:id` | 店铺详情 + 前 10 条评论 |
| GET | `/api/shops/:id/ratings?offset=10` | 分页加载评论 |
| POST | `/api/shops` | 提交新店铺（待审核） |
| POST | `/api/ratings/:id` | 提交店铺评分 |
| GET | `/api/dishes/shop/:id` | 店铺的菜品列表 |
| GET | `/api/dishes/:id` | 菜品详情 |
| POST | `/api/dishes/:id/ratings` | 给菜品评分 |
| GET | `/api/search?q=` | 全局搜索 |
| GET | `/api/messages` | 获取留言列表 |
| POST | `/api/messages` | 发表留言 |
| GET | `/api/settings/tip` | 获取打赏二维码 |
| POST | `/api/upload` | 上传图片 |
| POST | `/api/auth/login` | 管理员登录 |
| POST | `/api/auth/change-password` | 修改密码（需登录） |

## 🤝 贡献

欢迎 Issue / PR。

## 📄 License

MIT

#!/bin/bash
# 校园食堂评分系统 - 服务器部署脚本
# 用法: 上传项目到服务器后，进入项目根目录执行 bash deploy.sh

set -e

echo "=== 校园食堂评分系统 - 部署 ==="
echo ""

# 检查 Node.js 版本
NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 18 ]; then
  echo "❌ 需要 Node.js >= 18，当前版本: $(node -v)"
  exit 1
fi
echo "✓ Node.js $(node -v)"

# 检查 .env
if [ ! -f backend/.env ]; then
  echo ""
  echo "⚠️  backend/.env 不存在，正在从 .env.example 复制..."
  cp backend/.env.example backend/.env
  echo "   请编辑 backend/.env 填写以下必填项："
  echo "   - JWT_SECRET (至少32位随机字符串)"
  echo "   - ADMIN_PASSWORD (至少8位，含字母和数字)"
  echo "   - CORS_ORIGINS (你的域名，如 https://food.example.com)"
  echo ""
  echo "   编辑完成后重新运行此脚本"
  exit 1
fi

# 检查必填环境变量
if ! grep -q "^JWT_SECRET=.\+" backend/.env; then
  echo "❌ backend/.env 中 JWT_SECRET 未设置"
  echo "   生成命令: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  exit 1
fi
if ! grep -q "^ADMIN_PASSWORD=.\+" backend/.env; then
  echo "❌ backend/.env 中 ADMIN_PASSWORD 未设置"
  exit 1
fi
echo "✓ backend/.env 配置检查通过"

# 安装后端依赖
echo ""
echo ">>> 安装后端依赖..."
cd backend
npm install --production=false
echo "✓ 后端依赖安装完成"

# 编译后端
echo ""
echo ">>> 编译后端..."
npm run build
echo "✓ 后端编译完成"

# 创建必要目录
mkdir -p data uploads logs
echo "✓ 目录创建完成"

# 安装前端依赖
echo ""
echo ">>> 安装前端依赖..."
cd ../frontend
npm install
echo "✓ 前端依赖安装完成"

# 编译前端
echo ""
echo ">>> 编译前端..."
npm run build
echo "✓ 前端编译完成"

# 创建前端日志目录
mkdir -p logs

# 安装 PM2
echo ""
echo ">>> 检查 PM2..."
cd ..
if ! command -v pm2 &> /dev/null; then
  echo "正在安装 PM2..."
  npm install -g pm2
fi
echo "✓ PM2 就绪"

# 启动服务
echo ""
echo ">>> 启动服务..."
pm2 start ecosystem.config.js --env production
echo ""
pm2 status
echo ""
echo "=== 部署完成 ==="
echo ""
echo "后续操作："
echo "  pm2 status          # 查看状态"
echo "  pm2 logs            # 查看日志"
echo "  pm2 restart all     # 重启服务"
echo "  pm2 startup         # 设置开机自启 (执行后按提示操作)"
echo "  pm2 save            # 保存进程列表"
echo ""
echo "然后配置雷池 WAF："
echo "  上游地址: http://127.0.0.1:3000"
echo "  域名: 你的域名"
echo "  （/api/ 和 /uploads/ 由 Next.js 自动转发到后端，无需额外配置）"

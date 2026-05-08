// PM2 ecosystem 配置
// 使用方法:
//   1. 先编译 TS:        cd backend && npm run build
//   2. 启动:             pm2 start ecosystem.config.js --env production
//   3. 查看状态:         pm2 status
//   4. 查看日志:         pm2 logs school-food-backend
//   5. 重启:             pm2 restart school-food-backend
//   6. 开机自启:         pm2 startup && pm2 save

module.exports = {
  apps: [
    {
      name: 'school-food-backend',
      cwd: './backend',
      script: './dist/index.js',
      instances: 1,                // SQLite 单写者，不能多实例
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',  // 内存超限自动重启
      watch: false,
      env: {
        NODE_ENV: 'development',
        PORT: 3001,          // ← 改这里
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,          // ← 改这里
        // 注意：生产环境的 JWT_SECRET / ADMIN_PASSWORD 等敏感配置
        // 请放在 backend/.env 文件中（PM2 会通过 dotenv 自动加载）
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
    },
    {
      name: 'school-food-frontend',
      cwd: './frontend',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000 -H 127.0.0.1',  // ← 改 3000 为前端端口
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      watch: false,
      env_production: {
        NODE_ENV: 'production',
      },
      error_file: './logs/frontend-error.log',
      out_file: './logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
    },
  ],
};

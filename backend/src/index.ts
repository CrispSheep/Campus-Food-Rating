import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import areasRouter from './routes/areas';
import buildingsRouter from './routes/buildings';
import shopsRouter from './routes/shops';
import ratingsRouter from './routes/ratings';
import authRouter from './routes/auth';
import dishesRouter from './routes/dishes';
import uploadRouter from './routes/upload';
import searchRouter from './routes/search';
import settingsRouter from './routes/settings';
import messagesRouter from './routes/messages';
import sensitiveRouter from './routes/sensitive';
import { getDb } from './db';

const app = express();
const PORT = process.env.PORT || 4001;

// Trust first proxy (nginx) so req.ip / X-Forwarded-For works
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "blob:"],
      fontSrc: ["'self'", "cdnjs.cloudflare.com"],
    },
  },
  // 允许跨源加载图片（前端 fetch 后端 /uploads/）
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS 配置：白名单（环境变量 CORS_ORIGINS 用逗号分隔，如 "https://example.com,https://admin.example.com"）
// 开发环境默认允许所有
const isProd = process.env.NODE_ENV === 'production';
const corsOrigins = process.env.CORS_ORIGINS;
if (corsOrigins) {
  const allowed = corsOrigins.split(',').map((s) => s.trim());
  app.use(cors({
    origin: (origin, cb) => {
      // 允许同源请求（无 origin 头），如服务端调用、Postman
      if (!origin) return cb(null, true);
      if (allowed.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin ${origin} 不在白名单`));
    },
  }));
} else {
  if (isProd) {
    console.warn('\n⚠️  生产环境未设置 CORS_ORIGINS，CORS 允许所有来源');
    console.warn('   请在 .env 中配置 CORS_ORIGINS=https://your-domain.com\n');
  }
  app.use(cors());
}
app.use(express.json({ limit: '1mb' }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// API Routes
app.use('/api/areas', areasRouter);
app.use('/api/buildings', buildingsRouter);
app.use('/api/shops', shopsRouter);
app.use('/api/ratings', ratingsRouter);
app.use('/api/auth', authRouter);
app.use('/api/dishes', dishesRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/search', searchRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/sensitive', sensitiveRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize database on startup
getDb();

app.listen(Number(PORT), '127.0.0.1', () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
});

export default app;

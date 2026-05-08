import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const isProd = process.env.NODE_ENV === 'production';
const DEFAULT_DEV_SECRET = 'dev_only_do_not_use_in_production';

function getSecret(): string {
  const fromEnv = process.env.JWT_SECRET;
  if (!fromEnv) {
    if (isProd) {
      console.error('\n❌ 致命错误: 生产环境必须设置 JWT_SECRET 环境变量');
      console.error('   建议: 在 .env 文件中设置一个长度 ≥32 的随机字符串');
      console.error('   生成方法: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"\n');
      process.exit(1);
    }
    console.warn('\n⚠️  警告: 未设置 JWT_SECRET，正在使用开发环境默认值');
    console.warn('   生产环境部署前请在 .env 中配置 JWT_SECRET\n');
    return DEFAULT_DEV_SECRET;
  }
  if (fromEnv.length < 32 && isProd) {
    console.error('\n❌ 致命错误: JWT_SECRET 长度不足 32 字符，安全性不够');
    console.error('   重新生成: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"\n');
    process.exit(1);
  }
  return fromEnv;
}

const JWT_SECRET = getSecret();

export interface AuthRequest extends Request {
  adminId?: number;
}

export function generateToken(adminId: number): string {
  return jwt.sign({ adminId }, JWT_SECRET, { expiresIn: '24h' });
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未授权，请先登录' });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { adminId: number };
    req.adminId = decoded.adminId;
    next();
  } catch {
    return res.status(401).json({ error: '令牌无效或已过期' });
  }
}

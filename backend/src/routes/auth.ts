import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db';
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// 简易登录限流：每 IP 每 15 分钟最多 10 次失败
const loginAttempts = new Map<string, number[]>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAIL = 10;

function getIp(req: any): string {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function recordFail(ip: string) {
  const now = Date.now();
  const log = (loginAttempts.get(ip) || []).filter((t) => now - t < LOGIN_WINDOW_MS);
  log.push(now);
  loginAttempts.set(ip, log);
}

function isLockedOut(ip: string): boolean {
  const now = Date.now();
  const log = (loginAttempts.get(ip) || []).filter((t) => now - t < LOGIN_WINDOW_MS);
  loginAttempts.set(ip, log);
  return log.length >= LOGIN_MAX_FAIL;
}

// POST /api/auth/login - 管理员登录
router.post('/login', (req, res) => {
  const ip = getIp(req);
  if (isLockedOut(ip)) {
    return res.status(429).json({ error: '尝试次数过多，请 15 分钟后再试' });
  }

  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  const db = getDb();
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username) as any;
  if (!admin) {
    recordFail(ip);
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const valid = bcrypt.compareSync(password, admin.password_hash);
  if (!valid) {
    recordFail(ip);
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const token = generateToken(admin.id);
  res.json({ token, username: admin.username });
});

// POST /api/auth/change-password - 修改密码
router.post('/change-password', authMiddleware, (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: '旧密码和新密码不能为空' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: '新密码长度至少 8 位' });
  }
  if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return res.status(400).json({ error: '新密码必须包含字母和数字' });
  }

  const db = getDb();
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.adminId) as any;
  if (!admin) return res.status(404).json({ error: '账户不存在' });

  if (!bcrypt.compareSync(oldPassword, admin.password_hash)) {
    return res.status(401).json({ error: '旧密码错误' });
  }

  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(newHash, req.adminId);
  res.json({ message: '密码修改成功' });
});

export default router;

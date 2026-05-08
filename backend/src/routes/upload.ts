import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import sharp from 'sharp';
import { getClientIp } from '../utils/ip';

const router = Router();

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 全局存储上限：512MB（防止撑爆服务器）
const MAX_TOTAL_SIZE = 512 * 1024 * 1024;
// 单文件原始大小上限（接收时）：10MB（再大的根本没必要传）
const MAX_FILE_SIZE = 10 * 1024 * 1024;
// 处理后目标尺寸
const TARGET_WIDTH = 1280;
const TARGET_QUALITY = 80;

// 用内存存储，sharp 处理后再写盘（避免恶意文件落到磁盘）
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    // 第一道：MIME 检查
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('只支持图片文件'));
    }
    cb(null, true);
  },
});

// 简易内存级 IP 限流：每 IP 每分钟最多 10 次上传
const uploadLog = new Map<string, number[]>();
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 10;

function rateLimitOk(ip: string): boolean {
  const now = Date.now();
  const log = (uploadLog.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (log.length >= RATE_MAX) return false;
  log.push(now);
  uploadLog.set(ip, log);
  return true;
}

function getDirSize(dir: string): number {
  let total = 0;
  for (const f of fs.readdirSync(dir)) {
    const stat = fs.statSync(path.join(dir, f));
    if (stat.isFile()) total += stat.size;
  }
  return total;
}

// POST /api/upload - 上传图片，返回URL
router.post('/', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '没有上传文件' });
  }

  const ip = getClientIp(req);
  if (!rateLimitOk(ip)) {
    return res.status(429).json({ error: '上传过于频繁，请稍后再试' });
  }

  // 检查总磁盘占用
  try {
    const total = getDirSize(uploadDir);
    if (total > MAX_TOTAL_SIZE) {
      return res.status(507).json({ error: '服务器存储空间不足，请联系管理员' });
    }
  } catch {
    // ignore
  }

  try {
    // sharp 验证文件头并压缩为 webp（统一格式 + 体积小）
    const meta = await sharp(req.file.buffer).metadata();
    if (!meta.format || !['jpeg', 'png', 'gif', 'webp', 'avif'].includes(meta.format)) {
      return res.status(400).json({ error: '不支持的图片格式' });
    }

    // 生成随机文件名（不含原始扩展名，防止路径注入）
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.webp`;
    const filepath = path.join(uploadDir, filename);

    let processor = sharp(req.file.buffer).rotate(); // 自动旋转 EXIF

    // 大图缩放
    if (meta.width && meta.width > TARGET_WIDTH) {
      processor = processor.resize({ width: TARGET_WIDTH, withoutEnlargement: true });
    }

    await processor
      .webp({ quality: TARGET_QUALITY })
      .toFile(filepath);

    res.json({ url: `/uploads/${filename}` });
  } catch (err: any) {
    console.error('Upload error:', err);
    return res.status(400).json({ error: '图片处理失败，请检查文件是否损坏' });
  }
});

export default router;

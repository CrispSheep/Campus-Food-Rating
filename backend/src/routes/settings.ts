import { Router } from 'express';
import { getDb } from '../db';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Public: get tip QR code URL
router.get('/tip', (_req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT value FROM site_settings WHERE key = ?').get('tip_qrcode') as
    | { value: string }
    | undefined;
  res.json({ url: row?.value || null });
});

// Admin: update tip QR code URL
router.put('/tip', authMiddleware, (req, res) => {
  const { url } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: '请提供二维码图片地址' });
  }
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO site_settings (key, value) VALUES (?, ?)').run('tip_qrcode', url);
  res.json({ success: true, url });
});

export default router;

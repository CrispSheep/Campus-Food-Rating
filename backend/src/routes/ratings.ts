import { Router } from 'express';
import { getDb } from '../db';
import { getClientIp } from '../utils/ip';
import { containsSensitive } from '../utils/sensitive';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import type { Response } from 'express';

const router = Router();

const COOLDOWN_HOURS = 24;
const MAX_COMMENT_LEN = 500;

// POST /api/ratings/:id - 提交店铺评分
router.post('/:id', (req, res) => {
  const { score, comment } = req.body;
  if (!score || !Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ error: '评分必须是1-5的整数' });
  }

  if (comment) {
    if (comment.length > MAX_COMMENT_LEN) {
      return res.status(400).json({ error: `评论不能超过 ${MAX_COMMENT_LEN} 字` });
    }
    const word = containsSensitive(comment);
    if (word) {
      return res.status(400).json({ error: '评论包含敏感词，请修改后重试' });
    }
  }

  const db = getDb();
  const shop = db.prepare('SELECT id FROM shops WHERE id = ? AND status = ?').get(req.params.id, 'approved');
  if (!shop) {
    return res.status(404).json({ error: '店铺不存在或未通过审核' });
  }

  const ip = getClientIp(req);

  // 同一 IP 24 小时内不能重复评同一店铺
  const recent = db.prepare(`
    SELECT id FROM ratings
    WHERE shop_id = ? AND client_ip = ?
      AND created_at > datetime('now', '-${COOLDOWN_HOURS} hours')
    LIMIT 1
  `).get(req.params.id, ip);

  if (recent) {
    return res.status(429).json({ error: `您已评价过该店铺，请 ${COOLDOWN_HOURS} 小时后再来` });
  }

  const result = db.prepare(
    'INSERT INTO ratings (shop_id, score, comment, client_ip) VALUES (?, ?, ?, ?)'
  ).run(req.params.id, score, comment || null, ip);

  res.status(201).json({ id: result.lastInsertRowid, message: '评分成功' });
});

// === Admin ===

// GET /api/ratings/admin/all?type=shop|dish - 获取所有评论（可筛选）
router.get('/admin/all', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const type = req.query.type as string;

  if (type === 'dish') {
    const items = db.prepare(`
      SELECT r.id, r.score, r.comment, r.created_at, r.client_ip,
        d.name as target_name, d.id as target_id, s.name as shop_name
      FROM dish_ratings r
      JOIN dishes d ON d.id = r.dish_id
      JOIN shops s ON s.id = d.shop_id
      WHERE r.comment IS NOT NULL AND r.comment != ''
      ORDER BY r.created_at DESC
      LIMIT 200
    `).all();
    return res.json({ type: 'dish', items });
  }

  const items = db.prepare(`
    SELECT r.id, r.score, r.comment, r.created_at, r.client_ip,
      s.name as target_name, s.id as target_id
    FROM ratings r
    JOIN shops s ON s.id = r.shop_id
    WHERE r.comment IS NOT NULL AND r.comment != ''
    ORDER BY r.created_at DESC
    LIMIT 200
  `).all();
  res.json({ type: 'shop', items });
});

// DELETE /api/ratings/:id?type=shop|dish - 删除评论
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const type = String(req.query.type || '');
  if (type !== 'dish' && type !== 'shop') {
    return res.status(400).json({ error: 'type 参数无效，必须是 shop 或 dish' });
  }
  const table = type === 'dish' ? 'dish_ratings' : 'ratings';
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) return res.status(400).json({ error: 'ID 无效' });
  const result = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  if (result.changes === 0) return res.status(404).json({ error: '评论不存在' });
  res.json({ message: '删除成功' });
});

export default router;

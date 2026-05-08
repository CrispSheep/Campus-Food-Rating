import { Router, Response } from 'express';
import { getDb } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { clearSensitiveCache } from '../utils/sensitive';

const router = Router();

// GET /api/sensitive - 获取所有敏感词
router.get('/', authMiddleware, (_req: AuthRequest, res: Response) => {
  const db = getDb();
  const rows = db.prepare('SELECT id, word, created_at FROM sensitive_words ORDER BY id DESC').all();
  res.json(rows);
});

// POST /api/sensitive - 添加敏感词
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const { word } = req.body;
  if (!word || typeof word !== 'string' || !word.trim()) {
    return res.status(400).json({ error: '请输入敏感词' });
  }
  const w = word.trim();
  if (w.length > 30) {
    return res.status(400).json({ error: '敏感词不能超过 30 字' });
  }

  const db = getDb();
  try {
    db.prepare('INSERT INTO sensitive_words (word) VALUES (?)').run(w);
    clearSensitiveCache();
    res.json({ success: true, word: w });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '该敏感词已存在' });
    }
    throw err;
  }
});

// DELETE /api/sensitive/:id - 删除敏感词
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM sensitive_words WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '敏感词不存在' });
  clearSensitiveCache();
  res.json({ success: true });
});

// POST /api/sensitive/scan - 扫描并清除包含指定敏感词的评论和留言
router.post('/scan', authMiddleware, (req: AuthRequest, res: Response) => {
  const { word } = req.body;
  if (!word || typeof word !== 'string' || !word.trim()) {
    return res.status(400).json({ error: '请输入要扫描的关键词' });
  }
  const w = word.trim();

  const db = getDb();

  // 删除包含该词的店铺评论
  const ratingsDeleted = db
    .prepare(`DELETE FROM ratings WHERE comment LIKE ?`)
    .run(`%${w}%`).changes;

  // 删除包含该词的菜品评论
  const dishRatingsDeleted = db
    .prepare(`DELETE FROM dish_ratings WHERE comment LIKE ?`)
    .run(`%${w}%`).changes;

  // 删除包含该词的留言（内容或昵称）
  const messagesDeleted = db
    .prepare(`DELETE FROM messages WHERE content LIKE ? OR nickname LIKE ?`)
    .run(`%${w}%`, `%${w}%`).changes;

  const total = ratingsDeleted + dishRatingsDeleted + messagesDeleted;

  res.json({
    word: w,
    ratings_deleted: ratingsDeleted,
    dish_ratings_deleted: dishRatingsDeleted,
    messages_deleted: messagesDeleted,
    total,
  });
});

export default router;

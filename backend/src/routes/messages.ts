import { Router } from 'express';
import { getDb } from '../db';
import { authMiddleware } from '../middleware/auth';
import { getClientIp } from '../utils/ip';
import { containsSensitive } from '../utils/sensitive';

const router = Router();

const MAX_CONTENT = 300;
const MAX_NICKNAME = 20;
const RATE_LIMIT_MS = 60_000; // 1 min

// Public: list messages (pinned first, then newest)
router.get('/', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, nickname, content, pinned, created_at
       FROM messages ORDER BY pinned DESC, created_at DESC LIMIT 200`
    )
    .all();
  res.json(rows);
});

// Public: post a message (IP rate-limited)
router.post('/', (req, res) => {
  const { nickname, content } = req.body;
  if (!nickname || typeof nickname !== 'string' || !nickname.trim()) {
    return res.status(400).json({ error: '请输入昵称' });
  }
  if (!content || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: '请输入留言内容' });
  }
  const nick = nickname.trim().slice(0, MAX_NICKNAME);
  const msg = content.trim().slice(0, MAX_CONTENT);

  if (msg.length < 1) {
    return res.status(400).json({ error: '留言内容不能为空' });
  }

  const sensitive = containsSensitive(msg);
  if (sensitive) {
    return res.status(400).json({ error: `内容包含敏感词: ${sensitive}` });
  }
  const nickSensitive = containsSensitive(nick);
  if (nickSensitive) {
    return res.status(400).json({ error: `昵称包含敏感词: ${nickSensitive}` });
  }

  const ip = getClientIp(req);

  // Rate limit: 1 per minute per IP
  const db = getDb();
  const recent = db
    .prepare('SELECT created_at FROM messages WHERE client_ip = ? ORDER BY created_at DESC LIMIT 1')
    .get(ip) as { created_at: string } | undefined;

  if (recent) {
    const elapsed = Date.now() - new Date(recent.created_at).getTime();
    if (elapsed < RATE_LIMIT_MS) {
      return res.status(429).json({ error: '发言太频繁，请稍后再试' });
    }
  }

  const result = db
    .prepare('INSERT INTO messages (nickname, content, client_ip) VALUES (?, ?, ?)')
    .run(nick, msg, ip);

  res.json({ id: Number(result.lastInsertRowid), nickname: nick, content: msg, pinned: 0 });
});

// Admin: toggle pin
router.put('/:id/pin', authMiddleware, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT pinned FROM messages WHERE id = ?').get(req.params.id) as
    | { pinned: number }
    | undefined;
  if (!row) return res.status(404).json({ error: '留言不存在' });

  const newPinned = row.pinned ? 0 : 1;
  db.prepare('UPDATE messages SET pinned = ? WHERE id = ?').run(newPinned, req.params.id);
  res.json({ id: Number(req.params.id), pinned: newPinned });
});

// Admin: delete
router.delete('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '留言不存在' });
  res.json({ success: true });
});

export default router;

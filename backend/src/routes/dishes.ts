import { Router, Response } from 'express';
import { getDb } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { getClientIp } from '../utils/ip';
import { containsSensitive } from '../utils/sensitive';

const router = Router();

// === Admin 路由必须在 /:id 前面 ===

// GET /api/dishes/admin/pending - 获取待审核菜品
router.get('/admin/pending', authMiddleware, (_req: AuthRequest, res: Response) => {
  const db = getDb();
  const dishes = db.prepare(`
    SELECT d.*, s.name as shop_name
    FROM dishes d
    JOIN shops s ON s.id = d.shop_id
    WHERE d.status = 'pending'
    ORDER BY d.created_at DESC
  `).all();
  res.json(dishes);
});

// POST /api/dishes/admin - 管理员添加菜品（直接approved）
router.post('/admin', authMiddleware, (req: AuthRequest, res: Response) => {
  const { shop_id, name, price, flavor, description, image_url } = req.body;
  if (!shop_id || !name) {
    return res.status(400).json({ error: '店铺ID和菜品名称不能为空' });
  }

  const db = getDb();
  const result = db.prepare(
    'INSERT INTO dishes (shop_id, name, price, flavor, description, image_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(shop_id, name, price ?? null, flavor || null, description || null, image_url || null, 'approved');

  res.status(201).json({ id: result.lastInsertRowid, message: '菜品添加成功' });
});

// PUT /api/dishes/:id/status - 审核菜品
router.put('/:id/status', authMiddleware, (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: '状态值无效' });
  }

  const db = getDb();
  const result = db.prepare('UPDATE dishes SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '菜品不存在' });
  }
  res.json({ message: status === 'approved' ? '已通过审核' : '已拒绝' });
});

// DELETE /api/dishes/:id - 删除菜品
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM dishes WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '菜品不存在' });
  }
  res.json({ message: '删除成功' });
});

// === 公开路由 ===

// GET /api/dishes/shop/:shopId - 获取某店铺的所有已审核菜品
router.get('/shop/:shopId', (req, res) => {
  const db = getDb();
  const dishes = db.prepare(`
    SELECT d.*,
      COALESCE(AVG(r.score), 0) as avg_rating,
      COUNT(r.id) as rating_count
    FROM dishes d
    LEFT JOIN dish_ratings r ON r.dish_id = d.id
    WHERE d.shop_id = ? AND d.status = 'approved'
    GROUP BY d.id
    ORDER BY avg_rating DESC, d.created_at DESC
  `).all(req.params.shopId);
  res.json(dishes);
});

// GET /api/dishes/:id - 获取菜品详情+评分
router.get('/:id', (req, res) => {
  const db = getDb();
  const dish = db.prepare(`
    SELECT d.*, s.name as shop_name,
      COALESCE(AVG(r.score), 0) as avg_rating,
      COUNT(r.id) as rating_count
    FROM dishes d
    JOIN shops s ON s.id = d.shop_id
    LEFT JOIN dish_ratings r ON r.dish_id = d.id
    WHERE d.id = ? AND d.status = 'approved'
    GROUP BY d.id
  `).get(req.params.id);

  if (!dish) {
    return res.status(404).json({ error: '菜品不存在' });
  }

  const ratings = db.prepare(`
    SELECT id, score, comment, created_at
    FROM dish_ratings WHERE dish_id = ?
    ORDER BY created_at DESC LIMIT 10
  `).all(req.params.id);

  res.json({ dish, ratings });
});

// GET /api/dishes/:id/ratings?offset=10 - 分页加载菜品评论
router.get('/:id/ratings', (req, res) => {
  const offset = Math.max(0, parseInt(req.query.offset as string) || 0);
  const limit = 10;
  const db = getDb();
  const ratings = db.prepare(`
    SELECT id, score, comment, created_at
    FROM dish_ratings WHERE dish_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).all(req.params.id, limit, offset);
  const total = db.prepare('SELECT COUNT(*) as c FROM dish_ratings WHERE dish_id = ?').get(req.params.id) as { c: number };
  res.json({ ratings, total: total.c, hasMore: offset + ratings.length < total.c });
});

// POST /api/dishes - 提交新菜品（普通用户，待审核）
router.post('/', (req, res) => {
  const { shop_id, name, price, flavor, description, image_url } = req.body;
  if (!shop_id || !name) {
    return res.status(400).json({ error: '店铺ID和菜品名称不能为空' });
  }
  if (typeof name === 'string' && name.length > 50) {
    return res.status(400).json({ error: '菜品名称不能超过 50 字' });
  }
  if (description && typeof description === 'string' && description.length > 500) {
    return res.status(400).json({ error: '描述不能超过 500 字' });
  }
  if (flavor && typeof flavor === 'string' && flavor.length > 50) {
    return res.status(400).json({ error: '口味标签不能超过 50 字' });
  }

  const db = getDb();
  const shop = db.prepare('SELECT id FROM shops WHERE id = ? AND status = ?').get(shop_id, 'approved');
  if (!shop) {
    return res.status(400).json({ error: '店铺不存在或未通过审核' });
  }

  const result = db.prepare(
    'INSERT INTO dishes (shop_id, name, price, flavor, description, image_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(shop_id, name, price ?? null, flavor || null, description || null, image_url || null, 'pending');

  res.status(201).json({ id: result.lastInsertRowid, message: '菜品已提交，等待审核' });
});

// POST /api/dishes/:id/ratings - 给菜品评分
router.post('/:id/ratings', (req, res) => {
  const { score, comment } = req.body;
  if (!score || !Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ error: '评分必须是1-5的整数' });
  }
  if (comment) {
    if (comment.length > 500) {
      return res.status(400).json({ error: '评论不能超过 500 字' });
    }
    if (containsSensitive(comment)) {
      return res.status(400).json({ error: '评论包含敏感词，请修改后重试' });
    }
  }

  const db = getDb();
  const dish = db.prepare('SELECT id FROM dishes WHERE id = ? AND status = ?').get(req.params.id, 'approved');
  if (!dish) {
    return res.status(404).json({ error: '菜品不存在或未通过审核' });
  }

  const ip = getClientIp(req);
  const recent = db.prepare(`
    SELECT id FROM dish_ratings
    WHERE dish_id = ? AND client_ip = ?
      AND created_at > datetime('now', '-24 hours')
    LIMIT 1
  `).get(req.params.id, ip);
  if (recent) {
    return res.status(429).json({ error: '您已评价过该菜品，请 24 小时后再来' });
  }

  const result = db.prepare(
    'INSERT INTO dish_ratings (dish_id, score, comment, client_ip) VALUES (?, ?, ?, ?)'
  ).run(req.params.id, score, comment || null, ip);

  res.status(201).json({ id: result.lastInsertRowid, message: '评分成功' });
});

export default router;

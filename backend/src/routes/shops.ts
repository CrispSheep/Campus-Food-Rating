import { Router, Response } from 'express';
import { getDb } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// === Admin 路由必须在 /:id 前面，否则会被 /:id 先匹配 ===

// GET /api/shops/admin/pending - 获取待审核店铺
router.get('/admin/pending', authMiddleware, (_req: AuthRequest, res: Response) => {
  const db = getDb();
  const shops = db.prepare(`
    SELECT s.*, a.name as area_name, b.name as building_name
    FROM shops s
    JOIN areas a ON a.id = s.area_id
    LEFT JOIN buildings b ON b.id = a.building_id
    WHERE s.status = 'pending'
    ORDER BY s.created_at DESC
  `).all();
  res.json(shops);
});

// GET /api/shops/admin/all - 管理员获取所有店铺
router.get('/admin/all', authMiddleware, (_req: AuthRequest, res: Response) => {
  const db = getDb();
  const shops = db.prepare(`
    SELECT s.*, a.name as area_name, b.name as building_name,
      COALESCE(AVG(r.score), 0) as avg_rating,
      COUNT(r.id) as rating_count
    FROM shops s
    JOIN areas a ON a.id = s.area_id
    LEFT JOIN buildings b ON b.id = a.building_id
    LEFT JOIN ratings r ON r.shop_id = s.id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `).all();
  res.json(shops);
});

// POST /api/shops/admin - 管理员添加店铺 (直接approved)
router.post('/admin', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, area_id, description, image_url } = req.body;
  if (!name || !area_id) {
    return res.status(400).json({ error: '店铺名称和区域不能为空' });
  }
  if (typeof name === 'string' && name.length > 50) {
    return res.status(400).json({ error: '店铺名称不能超过 50 字' });
  }
  if (description && typeof description === 'string' && description.length > 500) {
    return res.status(400).json({ error: '描述不能超过 500 字' });
  }

  const db = getDb();
  const area = db.prepare('SELECT id FROM areas WHERE id = ?').get(area_id);
  if (!area) {
    return res.status(400).json({ error: '所选区域不存在' });
  }

  const result = db.prepare(
    'INSERT INTO shops (name, area_id, description, image_url, status) VALUES (?, ?, ?, ?, ?)'
  ).run(name, area_id, description || null, image_url || null, 'approved');

  res.status(201).json({ id: result.lastInsertRowid, message: '店铺添加成功' });
});

// PUT /api/shops/:id - 管理员编辑店铺（名称/描述/图片/区域）
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, area_id, description, image_url } = req.body;
  if (!name || !area_id) {
    return res.status(400).json({ error: '店铺名称和区域不能为空' });
  }
  if (typeof name === 'string' && name.length > 50) {
    return res.status(400).json({ error: '店铺名称不能超过 50 字' });
  }
  if (description && typeof description === 'string' && description.length > 500) {
    return res.status(400).json({ error: '描述不能超过 500 字' });
  }

  const db = getDb();
  const area = db.prepare('SELECT id FROM areas WHERE id = ?').get(area_id);
  if (!area) {
    return res.status(400).json({ error: '所选区域不存在' });
  }

  const result = db.prepare(
    'UPDATE shops SET name = ?, area_id = ?, description = ?, image_url = ? WHERE id = ?'
  ).run(name, area_id, description || null, image_url || null, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '店铺不存在' });
  }
  res.json({ message: '店铺信息已更新' });
});

// PUT /api/shops/:id/status - 审核店铺
router.put('/:id/status', authMiddleware, (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: '状态值无效' });
  }

  const db = getDb();
  const result = db.prepare('UPDATE shops SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '店铺不存在' });
  }
  res.json({ message: status === 'approved' ? '已通过审核' : '已拒绝' });
});

// DELETE /api/admin/shops/:id - 删除店铺
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM shops WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '店铺不存在' });
  }
  res.json({ message: '删除成功' });
});

// === 公开路由 ===

// GET /api/shops/:id - 获取店铺详情+评分
router.get('/:id', (req, res) => {
  const db = getDb();
  const shop = db.prepare(`
    SELECT s.*, a.name as area_name,
      COALESCE(AVG(r.score), 0) as avg_rating,
      COUNT(r.id) as rating_count
    FROM shops s
    JOIN areas a ON a.id = s.area_id
    LEFT JOIN ratings r ON r.shop_id = s.id
    WHERE s.id = ? AND s.status = 'approved'
    GROUP BY s.id
  `).get(req.params.id);

  if (!shop) {
    return res.status(404).json({ error: '店铺不存在' });
  }

  const ratings = db.prepare(`
    SELECT id, score, comment, created_at
    FROM ratings WHERE shop_id = ?
    ORDER BY created_at DESC LIMIT 10
  `).all(req.params.id);

  const distribution = db.prepare(`
    SELECT score, COUNT(*) as count
    FROM ratings WHERE shop_id = ?
    GROUP BY score ORDER BY score DESC
  `).all(req.params.id);

  res.json({ shop, ratings, distribution });
});

// GET /api/shops/:id/ratings?offset=10 - 分页加载评论
router.get('/:id/ratings', (req, res) => {
  const offset = Math.max(0, parseInt(req.query.offset as string) || 0);
  const limit = 10;
  const db = getDb();

  const ratings = db.prepare(`
    SELECT id, score, comment, created_at
    FROM ratings WHERE shop_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).all(req.params.id, limit, offset);

  const total = db.prepare('SELECT COUNT(*) as c FROM ratings WHERE shop_id = ?').get(req.params.id) as { c: number };

  res.json({ ratings, total: total.c, hasMore: offset + ratings.length < total.c });
});

// POST /api/shops - 提交新店铺 (普通用户，状态为pending)
router.post('/', (req, res) => {
  const { name, area_id, description, image_url } = req.body;
  if (!name || !area_id) {
    return res.status(400).json({ error: '店铺名称和区域不能为空' });
  }
  if (typeof name === 'string' && name.length > 50) {
    return res.status(400).json({ error: '店铺名称不能超过 50 字' });
  }
  if (description && typeof description === 'string' && description.length > 500) {
    return res.status(400).json({ error: '描述不能超过 500 字' });
  }

  const db = getDb();
  const area = db.prepare('SELECT id FROM areas WHERE id = ?').get(area_id);
  if (!area) {
    return res.status(400).json({ error: '所选区域不存在' });
  }

  const result = db.prepare(
    'INSERT INTO shops (name, area_id, description, image_url, status) VALUES (?, ?, ?, ?, ?)'
  ).run(name, area_id, description || null, image_url || null, 'pending');

  res.status(201).json({
    id: result.lastInsertRowid,
    message: '店铺已提交，等待管理员审核'
  });
});

export default router;

import { Router, Response } from 'express';
import { getDb } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/areas - 获取所有区域（带楼栋信息）
router.get('/', (_req, res) => {
  const db = getDb();
  const areas = db.prepare(`
    SELECT a.*,
      b.name as building_name,
      (SELECT COUNT(*) FROM shops WHERE area_id = a.id AND status = 'approved') as shop_count
    FROM areas a
    LEFT JOIN buildings b ON b.id = a.building_id
    ORDER BY b.sort_order, a.sort_order, a.id
  `).all();
  res.json(areas);
});

// GET /api/areas/:id/shops - 获取某区域已审核的店铺
router.get('/:id/shops', (req, res) => {
  const db = getDb();
  const area = db.prepare(`
    SELECT a.*, b.name as building_name
    FROM areas a
    LEFT JOIN buildings b ON b.id = a.building_id
    WHERE a.id = ?
  `).get(req.params.id);
  if (!area) {
    return res.status(404).json({ error: '区域不存在' });
  }

  const shops = db.prepare(`
    SELECT s.*,
      COALESCE(AVG(r.score), 0) as avg_rating,
      COUNT(r.id) as rating_count
    FROM shops s
    LEFT JOIN ratings r ON r.shop_id = s.id
    WHERE s.area_id = ? AND s.status = 'approved'
    GROUP BY s.id
    ORDER BY avg_rating DESC
  `).all(req.params.id);

  res.json({ area, shops });
});

// POST /api/areas - 添加新区域 (管理员)
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, building_id, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: '区域名称不能为空' });
  }

  const db = getDb();
  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM areas WHERE building_id IS ?').get(building_id ?? null) as { m: number | null };
  const result = db.prepare(
    'INSERT INTO areas (name, building_id, description, sort_order) VALUES (?, ?, ?, ?)'
  ).run(name, building_id || null, description || null, (maxOrder.m ?? -1) + 1);
  res.status(201).json({ id: result.lastInsertRowid, name, building_id, description });
});

// PUT /api/areas/:id - 修改区域
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, building_id, description } = req.body;
  if (!name) return res.status(400).json({ error: '区域名称不能为空' });

  const db = getDb();
  const result = db.prepare(
    'UPDATE areas SET name = ?, building_id = ?, description = ? WHERE id = ?'
  ).run(name, building_id || null, description || null, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '区域不存在' });
  res.json({ message: '更新成功' });
});

// DELETE /api/admin/areas/:id - 删除区域 (管理员)
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM areas WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: '区域不存在' });
  }
  res.json({ message: '删除成功' });
});

export default router;

import { Router, Response } from 'express';
import { getDb } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/buildings - 获取所有楼栋（含其下区域和店铺数）
router.get('/', (_req, res) => {
  const db = getDb();
  const buildings = db.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM areas WHERE building_id = b.id) as area_count
    FROM buildings b
    ORDER BY b.sort_order, b.id
  `).all() as Array<{ id: number; name: string; description: string; sort_order: number; area_count: number }>;

  const areasByBuilding = db.prepare(`
    SELECT a.*,
      (SELECT COUNT(*) FROM shops WHERE area_id = a.id AND status = 'approved') as shop_count
    FROM areas a
    WHERE a.building_id = ?
    ORDER BY a.sort_order, a.id
  `);

  const result = buildings.map((b) => ({
    ...b,
    areas: areasByBuilding.all(b.id),
  }));

  res.json(result);
});

// POST /api/buildings - 添加新楼栋
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: '楼栋名称不能为空' });

  const db = getDb();
  try {
    const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM buildings').get() as { m: number | null };
    const result = db.prepare('INSERT INTO buildings (name, description, sort_order) VALUES (?, ?, ?)').run(
      name,
      description || null,
      (maxOrder.m ?? -1) + 1
    );
    res.status(201).json({ id: result.lastInsertRowid, name, description });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: '楼栋名称已存在' });
    }
    throw err;
  }
});

// PUT /api/buildings/:id - 修改楼栋
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: '楼栋名称不能为空' });

  const db = getDb();
  try {
    const result = db.prepare('UPDATE buildings SET name = ?, description = ? WHERE id = ?').run(
      name,
      description || null,
      req.params.id
    );
    if (result.changes === 0) return res.status(404).json({ error: '楼栋不存在' });
    res.json({ message: '更新成功' });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: '楼栋名称已存在' });
    }
    throw err;
  }
});

// DELETE /api/buildings/:id - 删除楼栋（级联：areas.building_id 置 NULL，店铺保留）
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM buildings WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '楼栋不存在' });
  res.json({ message: '删除成功' });
});

export default router;

import { Router } from 'express';
import { getDb } from '../db';

const router = Router();

// GET /api/search?q=xxx - 搜索店铺和菜品
router.get('/', (req, res) => {
  const q = (req.query.q as string || '').trim();
  if (!q) return res.json({ shops: [], dishes: [] });

  const db = getDb();
  const pattern = `%${q}%`;

  const shops = db.prepare(`
    SELECT s.id, s.name, s.description, s.image_url,
      a.name as area_name,
      COALESCE((SELECT AVG(score) FROM ratings WHERE shop_id = s.id), 0) as avg_rating
    FROM shops s
    JOIN areas a ON a.id = s.area_id
    WHERE s.status = 'approved'
      AND (s.name LIKE ? OR s.description LIKE ?)
    LIMIT 8
  `).all(pattern, pattern);

  const dishes = db.prepare(`
    SELECT d.id, d.name, d.price, d.image_url, d.flavor,
      s.name as shop_name
    FROM dishes d
    JOIN shops s ON s.id = d.shop_id
    WHERE d.status = 'approved' AND s.status = 'approved'
      AND (d.name LIKE ? OR d.description LIKE ? OR d.flavor LIKE ?)
    LIMIT 8
  `).all(pattern, pattern, pattern);

  res.json({ shops, dishes });
});

export default router;

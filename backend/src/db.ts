import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(__dirname, '..', 'data', 'school_food.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('synchronous = NORMAL');
    initSchema();
    migrateDb();
    seedDefaults();
    createIndexes();
  }
  return db;
}

function createIndexes() {
  db.exec(`
    -- shops: 按区域和状态筛选最频繁（首页/区域页）
    CREATE INDEX IF NOT EXISTS idx_shops_area_status ON shops(area_id, status);
    CREATE INDEX IF NOT EXISTS idx_shops_status ON shops(status);

    -- ratings: 计算店铺平均分时按 shop_id 聚合
    CREATE INDEX IF NOT EXISTS idx_ratings_shop ON ratings(shop_id);

    -- dishes: 按店铺和状态查询
    CREATE INDEX IF NOT EXISTS idx_dishes_shop_status ON dishes(shop_id, status);
    CREATE INDEX IF NOT EXISTS idx_dishes_status ON dishes(status);

    -- dish_ratings: 计算菜品平均分
    CREATE INDEX IF NOT EXISTS idx_dish_ratings_dish ON dish_ratings(dish_id);

    -- areas: 按楼栋分组查询
    CREATE INDEX IF NOT EXISTS idx_areas_building ON areas(building_id);

    -- messages: 置顶+时间排序
    CREATE INDEX IF NOT EXISTS idx_messages_pinned ON messages(pinned, created_at);
    CREATE INDEX IF NOT EXISTS idx_messages_ip ON messages(client_ip, created_at);
  `);

  // ratings/dish_ratings: 加 client_ip 列用于限流
  ensureColumn('ratings', 'client_ip', 'TEXT');
  ensureColumn('dish_ratings', 'client_ip', 'TEXT');

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_ratings_shop_ip ON ratings(shop_id, client_ip, created_at);
    CREATE INDEX IF NOT EXISTS idx_dish_ratings_dish_ip ON dish_ratings(dish_id, client_ip, created_at);
  `);
}

function ensureColumn(table: string, column: string, type: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS areas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      building_id INTEGER,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      area_id INTEGER NOT NULL,
      description TEXT,
      image_url TEXT,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      score INTEGER NOT NULL CHECK(score >= 1 AND score <= 5),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL,
      flavor TEXT,
      description TEXT,
      image_url TEXT,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS dish_ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dish_id INTEGER NOT NULL,
      score INTEGER NOT NULL CHECK(score >= 1 AND score <= 5),
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname TEXT NOT NULL,
      content TEXT NOT NULL,
      pinned INTEGER DEFAULT 0,
      client_ip TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sensitive_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function seedDefaults() {
  // Seed default admin
  const adminCount = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
  if (adminCount.count === 0) {
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD;
    const isProd = process.env.NODE_ENV === 'production';

    if (isProd && !password) {
      console.error('\n❌ 生产环境必须设置 ADMIN_PASSWORD 环境变量');
      console.error('   请在 .env 文件中配置 ADMIN_PASSWORD=<强密码>');
      console.error('   然后重启服务\n');
      process.exit(1);
    }

    const finalPassword = password || 'admin123';
    const hash = bcrypt.hashSync(finalPassword, 10);
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(username, hash);

    if (!password) {
      console.warn('\n⚠️  警告：正在使用默认管理员密码 admin123');
      console.warn('   生产环境请设置环境变量 ADMIN_USERNAME 和 ADMIN_PASSWORD');
      console.warn('   或登录后通过 /api/auth/change-password 修改\n');
    } else {
      console.log(`✓ 已创建管理员账户：${username}`);
    }
  }

  // Seed default sensitive words (only if empty)
  const wordCount = db.prepare('SELECT COUNT(*) as count FROM sensitive_words').get() as { count: number };
  if (wordCount.count === 0) {
    const defaults = ['法轮', '六四', '傻逼', '操你', '草你', '尼玛', '你妈', '滚蛋', '加微信', '加QQ', '加微', '威信', 'V信', '联系方式'];
    const insert = db.prepare('INSERT OR IGNORE INTO sensitive_words (word) VALUES (?)');
    db.transaction(() => {
      for (const w of defaults) insert.run(w);
    })();
  }

  // Seed default buildings & areas (only if empty)
  const buildingCount = db.prepare('SELECT COUNT(*) as count FROM buildings').get() as { count: number };
  const areaCount = db.prepare('SELECT COUNT(*) as count FROM areas').get() as { count: number };
  if (buildingCount.count === 0 && areaCount.count === 0) {
    const defaults: Array<{ name: string; areas: Array<[string, string]> }> = [
      { name: '红楼', areas: [['一楼', '红楼一层食堂'], ['二楼', '红楼二层食堂']] },
      { name: '白楼', areas: [['一楼', '白楼一层食堂'], ['二楼', '白楼二层食堂'], ['夹层', '白楼夹层区域']] },
      { name: '蓝楼', areas: [['一楼', '蓝楼一层食堂'], ['二楼', '蓝楼二层食堂']] },
      { name: '校外小吃街', areas: [['主街', '学校周边小吃街']] },
    ];

    const insertBuilding = db.prepare('INSERT INTO buildings (name, sort_order) VALUES (?, ?)');
    const insertArea = db.prepare('INSERT INTO areas (name, building_id, description, sort_order) VALUES (?, ?, ?, ?)');

    db.transaction(() => {
      defaults.forEach((b, bIdx) => {
        const result = insertBuilding.run(b.name, bIdx);
        const buildingId = Number(result.lastInsertRowid);
        b.areas.forEach(([name, desc], aIdx) => {
          insertArea.run(name, buildingId, desc, aIdx);
        });
      });
    })();
  }
}

// Migrate old schema: areas table without building_id, with UNIQUE on name
function migrateDb() {
  const cols = db.prepare(`PRAGMA table_info(areas)`).all() as Array<{ name: string }>;
  const hasBuilding = cols.some((c) => c.name === 'building_id');
  const hasSortOrder = cols.some((c) => c.name === 'sort_order');

  if (!hasBuilding) {
    db.exec(`ALTER TABLE areas ADD COLUMN building_id INTEGER REFERENCES buildings(id) ON DELETE SET NULL`);
  }
  if (!hasSortOrder) {
    db.exec(`ALTER TABLE areas ADD COLUMN sort_order INTEGER DEFAULT 0`);
  }

  // Old schema had UNIQUE on areas.name. Detect via index list and rebuild table without it.
  const indexes = db.prepare(`PRAGMA index_list(areas)`).all() as Array<{ name: string; unique: number }>;
  const hasUniqueOnName = indexes.some((idx) => {
    if (idx.unique !== 1) return false;
    const info = db.prepare(`PRAGMA index_info(${JSON.stringify(idx.name)})`).all() as Array<{ name: string }>;
    return info.length === 1 && info[0].name === 'name';
  });

  if (hasUniqueOnName) {
    db.exec(`
      CREATE TABLE areas_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        building_id INTEGER,
        description TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE SET NULL
      );
      INSERT INTO areas_new (id, name, building_id, description, sort_order, created_at)
        SELECT id, name, building_id, description, COALESCE(sort_order, 0), created_at FROM areas;
      DROP TABLE areas;
      ALTER TABLE areas_new RENAME TO areas;
    `);
  }

  // Migrate old "红楼一楼" etc. names into building+area structure
  const orphanAreas = db.prepare(`SELECT * FROM areas WHERE building_id IS NULL`).all() as Array<{
    id: number;
    name: string;
    description: string | null;
  }>;

  if (orphanAreas.length === 0) return;

  const buildingPatterns: Array<[string, RegExp]> = [
    ['红楼', /^红楼(.+)/],
    ['白楼', /^白楼(.+)/],
    ['蓝楼', /^蓝楼(.+)/],
  ];

  const getOrCreateBuilding = (name: string): number => {
    const existing = db.prepare('SELECT id FROM buildings WHERE name = ?').get(name) as { id: number } | undefined;
    if (existing) return existing.id;
    const result = db.prepare('INSERT INTO buildings (name) VALUES (?)').run(name);
    return Number(result.lastInsertRowid);
  };

  db.transaction(() => {
    for (const area of orphanAreas) {
      // 校外小吃街 -> 单独楼栋
      if (area.name === '校外小吃街') {
        const buildingId = getOrCreateBuilding('校外小吃街');
        db.prepare('UPDATE areas SET building_id = ?, name = ? WHERE id = ?').run(buildingId, '主街', area.id);
        continue;
      }

      let matched = false;
      for (const [bName, regex] of buildingPatterns) {
        const match = area.name.match(regex);
        if (match) {
          const buildingId = getOrCreateBuilding(bName);
          db.prepare('UPDATE areas SET building_id = ?, name = ? WHERE id = ?').run(buildingId, match[1], area.id);
          matched = true;
          break;
        }
      }

      // 不匹配的（如"中骏世界城"）保持为 orphan，前端会显示在"其他"分组
      if (!matched) continue;
    }
  })();
}

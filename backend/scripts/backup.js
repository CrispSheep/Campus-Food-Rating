/**
 * 数据库备份脚本
 * 用法: node scripts/backup.js
 *
 * 推荐配合 cron 使用：
 *   0 3 * * * cd /path/to/backend && node scripts/backup.js
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'school_food.db');
const BACKUP_DIR = path.join(__dirname, '..', 'data', 'backups');
const RETAIN_DAYS = 14; // 保留 14 天

if (!fs.existsSync(DB_PATH)) {
  console.error(`数据库文件不存在: ${DB_PATH}`);
  process.exit(1);
}

if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// 用 better-sqlite3 的 .backup() 方法做热备份（不锁库）
const Database = require('better-sqlite3');
const db = new Database(DB_PATH, { readonly: true });

const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const backupPath = path.join(BACKUP_DIR, `school_food_${ts}.db`);

db.backup(backupPath)
  .then(() => {
    db.close();
    const size = (fs.statSync(backupPath).size / 1024).toFixed(1);
    console.log(`✓ 备份完成: ${path.basename(backupPath)} (${size} KB)`);

    // 清理过期备份
    const cutoff = Date.now() - RETAIN_DAYS * 24 * 60 * 60 * 1000;
    let removed = 0;
    for (const f of fs.readdirSync(BACKUP_DIR)) {
      const full = path.join(BACKUP_DIR, f);
      const stat = fs.statSync(full);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full);
        removed++;
      }
    }
    if (removed > 0) console.log(`  清理了 ${removed} 个 ${RETAIN_DAYS} 天前的旧备份`);
  })
  .catch((err) => {
    console.error('备份失败:', err);
    db.close();
    process.exit(1);
  });

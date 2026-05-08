// 敏感词过滤 — 从数据库 sensitive_words 表读取
import { getDb } from '../db';

// 内存缓存，避免每次请求都查库
let cachedWords: string[] = [];
let cacheTime = 0;
const CACHE_TTL = 30_000; // 30 秒刷新一次

function getWords(): string[] {
  const now = Date.now();
  if (now - cacheTime > CACHE_TTL || cachedWords.length === 0) {
    try {
      const db = getDb();
      const rows = db.prepare('SELECT word FROM sensitive_words').all() as Array<{ word: string }>;
      cachedWords = rows.map((r) => r.word);
      cacheTime = now;
    } catch {
      // 数据库未初始化时用空列表
    }
  }
  return cachedWords;
}

/** 检测文本是否包含敏感词，返回匹配的词或 null */
export function containsSensitive(text: string): string | null {
  if (!text) return null;
  const lower = text.toLowerCase().replace(/\s/g, '');
  for (const word of getWords()) {
    if (lower.includes(word.toLowerCase())) return word;
  }
  return null;
}

/** 替换敏感词为星号（用于显示，可选） */
export function maskSensitive(text: string): string {
  if (!text) return text;
  let result = text;
  for (const word of getWords()) {
    const regex = new RegExp(word, 'gi');
    result = result.replace(regex, '*'.repeat(word.length));
  }
  return result;
}

/** 清除缓存（管理员修改敏感词后调用） */
export function clearSensitiveCache() {
  cachedWords = [];
  cacheTime = 0;
}

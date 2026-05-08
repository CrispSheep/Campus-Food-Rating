export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr.replace(' ', 'T') + (dateStr.endsWith('Z') ? '' : 'Z'));
  const diff = Date.now() - date.getTime();
  const sec = Math.floor(diff / 1000);

  if (sec < 60) return '刚刚';
  if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} 小时前`;
  if (sec < 86400 * 7) return `${Math.floor(sec / 86400)} 天前`;
  if (sec < 86400 * 30) return `${Math.floor(sec / 86400 / 7)} 周前`;
  if (sec < 86400 * 365) return `${Math.floor(sec / 86400 / 30)} 个月前`;
  return `${Math.floor(sec / 86400 / 365)} 年前`;
}

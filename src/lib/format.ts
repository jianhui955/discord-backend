/**
 * 统一的日期时间格式化。
 * 钉死时区（Asia/Shanghai）与 24 小时制，确保服务端渲染与浏览器 hydration
 * 输出完全一致，避免因时区差异导致的 hydration mismatch 崩溃。
 */
/** 格式化日期（不含时间），用于 birthday / dob 等 date 字段 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return new Date(value).toLocaleDateString("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** 将数据库 date 转为 <input type="date"> 所需的 YYYY-MM-DD */
export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return "";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : "";
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** 「3 分钟前」「2 天后」。超过 30 天显示日期。 */
export function formatRelative(value: string | null | undefined, now = Date.now()): string {
  if (!value) return "—";
  const diff = new Date(value).getTime() - now;
  const abs = Math.abs(diff);
  const suffix = diff < 0 ? "前" : "后";
  if (abs < 45_000) return diff < 0 ? "刚刚" : "马上";
  const minutes = Math.round(abs / 60_000);
  if (minutes < 60) return `${minutes} 分钟${suffix}`;
  const hours = Math.round(abs / 3_600_000);
  if (hours < 24) return `${hours} 小时${suffix}`;
  const days = Math.round(abs / 86_400_000);
  if (days <= 30) return `${days} 天${suffix}`;
  return formatDateTime(value);
}

/** 毫秒 → 「1.2 秒」「3 分 5 秒」 */
export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return `${ms} 毫秒`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} 秒`;
  const m = Math.floor(ms / 60_000);
  const s = Math.round((ms % 60_000) / 1000);
  return s ? `${m} 分 ${s} 秒` : `${m} 分`;
}

/** 分钟 → 「45 分钟」「2 小时 30 分钟」 */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`;
}

export function truncate(text: string | null | undefined, max = 60): string {
  const s = String(text ?? "");
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

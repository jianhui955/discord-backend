/** 公告：date 存周几 JSON 数组（1=周一 … 7=周日） */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAY_OPTIONS: { value: Weekday; label: string }[] = [
  { value: 1, label: "周一" },
  { value: 2, label: "周二" },
  { value: 3, label: "周三" },
  { value: 4, label: "周四" },
  { value: 5, label: "周五" },
  { value: 6, label: "周六" },
  { value: 7, label: "周日" },
];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  1: "周一",
  2: "周二",
  3: "周三",
  4: "周四",
  5: "周五",
  6: "周六",
  7: "周日",
};

export interface Announcement {
  id: string;
  content: string;
  /** 周几列表，1–7 */
  date: Weekday[];
  /** HH:MM */
  time: string;
  /** 投放频道 ID */
  channel_id: string;
  status: boolean;
  created_at: string;
}

/** 规范化公告 date（jsonb / 数组）为 1–7 */
export function normalizeWeekdays(raw: unknown): Weekday[] {
  let arr: unknown[] = [];
  if (raw == null) return [];
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      arr = raw.split(",").map((s) => s.trim());
    }
  }

  const out: Weekday[] = [];
  for (const v of arr) {
    const n = Number(v);
    if (n >= 1 && n <= 7 && !out.includes(n as Weekday)) {
      out.push(n as Weekday);
    }
  }
  return out.sort((a, b) => a - b);
}

export function mapAnnouncementRow(row: Record<string, unknown>): Announcement {
  const statusRaw = row.status;
  const status =
    typeof statusRaw === "boolean"
      ? statusRaw
      : Number(statusRaw) !== 0 && statusRaw !== false && statusRaw !== "false";

  return {
    id: String(row.id ?? ""),
    content: String(row.content ?? ""),
    date: normalizeWeekdays(row.date),
    time: String(row.time ?? "").trim(),
    channel_id: String(row.channel_id ?? "").trim(),
    status,
    created_at: String(row.created_at ?? ""),
  };
}

export function formatWeekdays(days: Weekday[]): string {
  if (!days.length) return "—";
  return days.map((d) => WEEKDAY_LABELS[d]).join("、");
}

/**
 * 下一次发送时间（马来西亚时间，bot 用的时区）。
 * 返回「今天 10:00」「周三 10:00」这样的文字；没有排期返回 null。
 */
export function nextRunLabel(a: Pick<Announcement, "date" | "time" | "status">, now = new Date()): string | null {
  if (!a.status || !a.date.length || !/^\d{2}:\d{2}$/.test(a.time)) return null;
  const local = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }));
  const todayIdx = ((local.getDay() + 6) % 7) + 1; // 1=周一
  const nowHHMM = `${String(local.getHours()).padStart(2, "0")}:${String(local.getMinutes()).padStart(2, "0")}`;
  for (let offset = 0; offset <= 7; offset++) {
    const day = (((todayIdx - 1 + offset) % 7) + 1) as Weekday;
    if (!a.date.includes(day)) continue;
    if (offset === 0 && a.time <= nowHHMM) continue;
    if (offset === 0) return `今天 ${a.time}`;
    if (offset === 1) return `明天 ${a.time}`;
    return `${WEEKDAY_LABELS[day]} ${a.time}`;
  }
  return null;
}

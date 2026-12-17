import { normalizeChannelIds } from "@/lib/domain/discord";

/** 关键词触发 / 随机回复规则（status: 1=启用, 0=禁用） */
export interface KeywordTrigger {
  id: number | string;
  keyword: string;
  channel_ids: string[];
  personality: string;
  percentage: number;
  status: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

/** 规范化 keyword_triggers 行 */
export function mapKeywordTriggerRow(row: Record<string, unknown>): KeywordTrigger {
  const pct = Number(row.percentage);
  return {
    id: row.id as number | string,
    keyword: String(row.keyword ?? ""),
    channel_ids: normalizeChannelIds(row.channel_ids),
    personality: String(row.personality ?? ""),
    percentage: Number.isFinite(pct) ? pct : 0,
    status: Number(row.status) === 0 ? 0 : 1,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    created_by: row.created_by != null ? String(row.created_by) : null,
  };
}

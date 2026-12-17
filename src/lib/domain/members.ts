export type MemberStatus = "active" | "inactive" | "banned";

export interface Member {
  id: string;
  username: string;
  email: string | null;
  dob: string | null;
  status: MemberStatus;
  note: string | null;
  /**
   * 人物介绍（DeepSeek 提示词用）
   * 用于生成回复/角色扮演时提供更完整的人设背景
   */
  introduce: string | null;
  /** 小名列表，DB 存 json/jsonb 数组 */
  nickname: string[] | null;
  /** Discord 用户 ID（sync-members 写入） */
  discord_id?: string | null;
  /** Discord 身份组 ID 列表（sync-members 写入 text[]） */
  roles?: string[] | null;
  /** Discord 头像（sync-members 写入） */
  avatar_url?: string | null;
  created_at: string;
}

export const STATUS_LABELS: Record<MemberStatus, string> = {
  active: "正常",
  inactive: "未激活",
  banned: "已封禁",
};

export const STATUS_TONES: Record<MemberStatus, "success" | "neutral" | "danger"> = {
  active: "success",
  inactive: "neutral",
  banned: "danger",
};

/** 只看月日（忽略年份），用于按生日排序；无效返回 null */
export function dobMonthDayKey(dob: string | null | undefined): number | null {
  const m = dob?.match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? month * 100 + day : null;
}

/** 距离下次生日还有几天（0 = 今天）；按马来西亚时区算 */
export function daysUntilBirthday(dob: string | null | undefined, now = new Date()): number | null {
  const m = dob?.match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!m) return null;
  const today = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }));
  today.setHours(0, 0, 0, 0);
  const next = new Date(today.getFullYear(), Number(m[1]) - 1, Number(m[2]));
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

/**
 * bot_jobs 任务类型（必须和 yanyun-code-bot/jobs.js 的 HANDLERS 保持一致）。
 * 客户端、服务端共用。
 */
export const JOB_TYPES = {
  sync_members: { label: "同步成员", group: "sync" },
  sync_roles: { label: "同步身份组", group: "sync" },
  sync_channels: { label: "同步频道", group: "sync" },
  sync_stickers: { label: "同步表情", group: "sync" },
  sync_all: { label: "全部同步", group: "sync" },
  send_announcement: { label: "立即发送公告", group: "content" },
  send_message: { label: "发送消息", group: "content" },
  publish_event: { label: "发布活动", group: "content" },
  repost_event: { label: "重发活动", group: "content" },
  create_poll: { label: "发起投票", group: "content" },
  run_code_auto: { label: "抓取兑换码", group: "content" },
  send_birthday: { label: "发送今日生日祝福", group: "content" },
  summarize_channel: { label: "频道总结", group: "ai" },
} as const;

export type JobType = keyof typeof JOB_TYPES;

/** 建任务的 server action 返回的数据 */
export type EnqueuedJob = { jobId: number };

export const JOB_STATUSES = ["pending", "running", "done", "failed", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  pending: "排队中",
  running: "执行中",
  done: "完成",
  failed: "失败",
  cancelled: "已取消",
};

export const JOB_STATUS_TONES: Record<JobStatus, "warning" | "info" | "success" | "danger" | "neutral"> = {
  pending: "warning",
  running: "info",
  done: "success",
  failed: "danger",
  cancelled: "neutral",
};

export type BotJob = {
  id: number;
  type: string;
  payload: Record<string, unknown>;
  status: JobStatus;
  result: Record<string, unknown> | null;
  error: string | null;
  attempts: number;
  created_by: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
};

export function jobLabel(type: string) {
  return (JOB_TYPES as Record<string, { label: string }>)[type]?.label ?? type;
}

export function isJobType(value: unknown): value is JobType {
  return typeof value === "string" && value in JOB_TYPES;
}

/** bot 写回的 result.message（给人看的一句话） */
export function jobResultMessage(job: Pick<BotJob, "result">) {
  const msg = job.result?.message;
  return typeof msg === "string" ? msg : null;
}

export type BotHeartbeat = {
  last_seen: string;
  started_at: string | null;
  bot_tag: string | null;
  version: string | null;
  guild_count: number | null;
  ws_ping: number | null;
};

/** 心跳超过 90 秒视为离线（bot 每 30 秒写一次） */
export const HEARTBEAT_STALE_MS = 90_000;

export function isBotOnline(hb: Pick<BotHeartbeat, "last_seen"> | null, now = Date.now()) {
  if (!hb) return false;
  return now - new Date(hb.last_seen).getTime() < HEARTBEAT_STALE_MS;
}

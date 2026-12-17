import "server-only";

import type { ActionContext } from "@/lib/actions/safe-action";
import { jobLabel, type EnqueuedJob, type JobType } from "@/lib/jobs";
import type { ActionResult } from "@/lib/actions/types";

/** 把任务放进 bot_jobs，bot 通过 Realtime（或 30 秒轮询）领取执行 */
export async function enqueueJob(
  ctx: ActionContext,
  type: JobType,
  payload: Record<string, unknown> = {},
): Promise<ActionResult<EnqueuedJob>> {
  const { data, error } = await ctx.supabase
    .from("bot_jobs")
    .insert({ type, payload, created_by: ctx.user.id })
    .select("id")
    .single();

  if (error) return { ok: false, error: `任务创建失败：${error.message}` };

  return {
    ok: true,
    message: `已交给 bot：${jobLabel(type)}`,
    data: { jobId: Number(data.id) },
  };
}

"use server";

import { z } from "zod";
import { defineAction, dbError } from "@/lib/actions/safe-action";
import { enqueueJob } from "@/lib/jobs-server";
import { JOB_TYPES, jobLabel, type JobType } from "@/lib/jobs";

const PATHS = ["/dashboard/jobs", "/dashboard"];

const SIMPLE_JOBS = [
  "sync_members",
  "sync_roles",
  "sync_channels",
  "sync_stickers",
  "sync_all",
  "run_code_auto",
  "send_birthday",
] as const satisfies readonly JobType[];

/** 不需要参数的任务（同步、抓码…），由按钮直接触发 */
export const runSimpleJob = defineAction(
  {
    schema: z.object({ type: z.enum(SIMPLE_JOBS) }),
    audit: (input) => ({ action: "job.create", target: input.type }),
    revalidate: PATHS,
  },
  async ({ type }, ctx) => enqueueJob(ctx, type),
);

export const cancelJob = defineAction(
  {
    schema: z.object({ id: z.coerce.number().int().positive() }),
    audit: (input) => ({ action: "job.cancel", target: String(input.id) }),
    revalidate: PATHS,
  },
  async ({ id }, ctx) => {
    const { data, error } = await ctx.supabase
      .from("bot_jobs")
      .update({ status: "cancelled", finished_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("id");
    if (error) return dbError(error);
    if (!data?.length) return { ok: false, error: "只能取消还在排队的任务。" };
    return { ok: true, message: "已取消" };
  },
);

/** 重试：复制一条新任务（保留原任务记录，方便追查） */
export const retryJob = defineAction(
  {
    schema: z.object({ id: z.coerce.number().int().positive() }),
    audit: (input) => ({ action: "job.retry", target: String(input.id) }),
    revalidate: PATHS,
  },
  async ({ id }, ctx) => {
    const { data: job, error } = await ctx.supabase
      .from("bot_jobs")
      .select("type, payload, status")
      .eq("id", id)
      .maybeSingle();
    if (error) return dbError(error);
    if (!job) return { ok: false, error: "找不到这个任务。" };
    if (!(job.type in JOB_TYPES)) return { ok: false, error: `未知任务类型：${job.type}` };
    if (job.status === "pending" || job.status === "running") {
      return { ok: false, error: "任务还没结束，不用重试。" };
    }
    const result = await enqueueJob(ctx, job.type as JobType, job.payload ?? {});
    if (result.ok) result.message = `已重新排队：${jobLabel(job.type)}`;
    return result;
  },
);

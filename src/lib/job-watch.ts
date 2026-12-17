"use client";

import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { jobLabel, jobResultMessage, type BotJob } from "@/lib/jobs";
import { uniqueChannelName } from "@/lib/realtime";

const WATCH_TIMEOUT_MS = 3 * 60_000;
const POLL_MS = 4_000;

/**
 * 跟踪一个 bot 任务直到结束，用 toast 显示进度和结果。
 * Realtime 推送优先，另外每 4 秒轮询一次兜底（Realtime 没开时也能用）。
 */
export function watchJob(jobId: number, type: string, onDone?: (job: BotJob) => void) {
  const supabase = createClient();
  const label = jobLabel(type);
  const toastId = toast.loading(`${label}：等待 bot 执行…`, {
    description: "bot 离线时会一直排队，上线后自动执行",
  });

  let finished = false;

  const channel = supabase
    .channel(uniqueChannelName(`job-${jobId}`))
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "bot_jobs", filter: `id=eq.${jobId}` },
      (payload) => handle(payload.new as BotJob),
    )
    .subscribe();

  function cleanup() {
    finished = true;
    clearInterval(pollTimer);
    clearTimeout(timeout);
    supabase.removeChannel(channel);
  }

  function handle(job: BotJob) {
    if (finished) return;
    if (job.status === "running") {
      toast.loading(`${label}：执行中…`, { id: toastId, description: undefined });
      return;
    }
    if (job.status === "done") {
      toast.success(`${label}：完成`, { id: toastId, description: jobResultMessage(job) ?? undefined });
    } else if (job.status === "failed") {
      toast.error(`${label}：失败`, { id: toastId, description: job.error ?? undefined });
    } else if (job.status === "cancelled") {
      toast.info(`${label}：已取消`, { id: toastId, description: undefined });
    } else {
      return;
    }
    cleanup();
    onDone?.(job);
  }

  const pollTimer = setInterval(async () => {
    const { data } = await supabase.from("bot_jobs").select("*").eq("id", jobId).maybeSingle();
    if (data) handle(data as BotJob);
  }, POLL_MS);

  const timeout = setTimeout(() => {
    if (finished) return;
    toast.info(`${label}：还在排队`, {
      id: toastId,
      description: "可以到「Bot 任务」页查看进度",
    });
    cleanup();
  }, WATCH_TIMEOUT_MS);
}

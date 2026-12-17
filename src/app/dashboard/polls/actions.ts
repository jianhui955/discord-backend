"use server";

import { defineAction } from "@/lib/actions/safe-action";
import { createPollSchema } from "./schemas";
import { enqueueJob } from "@/lib/jobs-server";

/** 规则和 bot 的 poll-command.js 一致，bot 端还会再校验一次 */
export const createPoll = defineAction(
  {
    schema: createPollSchema,
    audit: (i) => ({ action: "poll.create", target: i.question }),
    revalidate: ["/dashboard/polls"],
  },
  async (input, ctx) =>
    enqueueJob(ctx, "create_poll", {
      ...input,
      // datetime-local 给的是 2026-10-10T12:00，bot 按 UTC+8 解析
      end_time: input.end_time.replace("T", " "),
    }),
);

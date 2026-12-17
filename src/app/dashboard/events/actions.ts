"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";
import { enqueueJob } from "@/lib/jobs-server";

import { publishEventSchema } from "./schemas";

const PATHS = ["/dashboard/events", "/dashboard"];

export const updateEvent = defineAction(
  {
    schema: z.object({
      id: zId,
      title: z.string().trim().min(1, "标题不能为空").max(256, "标题最多 256 字"),
      content: z.string().trim().min(1, "内容不能为空").max(4096, "内容最多 4096 字"),
    }),
    audit: (i) => ({ action: "event.update", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id, title, content }, { supabase }) => {
    const { error } = await supabase.from("event").update({ title, content }).eq("id", id);
    if (error) return dbError(error);
    return {
      ok: true,
      message: "已保存。Discord 上的旧消息不会自动更新，需要的话点「重发」。",
    };
  },
);

export const deleteEvent = defineAction(
  {
    schema: z.object({ id: zId, title: z.string().optional() }),
    audit: (i) => ({ action: "event.delete", target: i.title ?? i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const guilds = await supabase.from("event_guild").delete().eq("event_id", id);
    if (guilds.error) return dbError(guilds.error);
    const { error } = await supabase.from("event").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除（Discord 上已发的消息不会被删除）" };
  },
);

/** 新建并发布活动：交给 bot 执行（bot 负责发消息、建按钮、写 event / event_guild） */
export const publishEvent = defineAction(
  {
    schema: publishEventSchema,
    audit: (i) => ({ action: "event.publish", target: i.title }),
    revalidate: PATHS,
  },
  async (input, ctx) => enqueueJob(ctx, "publish_event", input),
);

export const repostEvent = defineAction(
  {
    schema: z.object({
      event_id: zId,
      channel_id: z.string().trim().min(1, "请选择频道"),
    }),
    audit: (i) => ({ action: "event.repost", target: i.event_id }),
    revalidate: PATHS,
  },
  async (input, ctx) => enqueueJob(ctx, "repost_event", input),
);

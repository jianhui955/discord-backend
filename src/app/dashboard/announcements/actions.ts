"use server";

import { z } from "zod";
import { dbError, defineAction, zBoolish, zId } from "@/lib/actions/safe-action";
import { enqueueJob } from "@/lib/jobs-server";

import { announcementSchema } from "./schemas";

const PATHS = ["/dashboard/announcements"];

export const upsertAnnouncement = defineAction(
  {
    schema: announcementSchema,
    audit: (i) => ({ action: i.id ? "announcement.update" : "announcement.create", target: i.id || undefined }),
    revalidate: PATHS,
  },
  async ({ id, ...payload }, { supabase }) => {
    const { error } = id
      ? await supabase.from("announcements").update(payload).eq("id", id)
      : await supabase.from("announcements").insert(payload);
    if (error) return dbError(error);
    return { ok: true, message: id ? "公告已更新" : "公告已添加" };
  },
);

export const toggleAnnouncement = defineAction(
  {
    schema: z.object({ id: zId, status: z.boolean() }),
    audit: (i) => ({ action: "announcement.toggle", target: i.id, detail: { status: i.status } }),
    revalidate: PATHS,
  },
  async ({ id, status }, { supabase }) => {
    const { error } = await supabase.from("announcements").update({ status }).eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: status ? "已启用" : "已暂停" };
  },
);

export const deleteAnnouncement = defineAction(
  {
    schema: z.object({ id: zId }),
    audit: (i) => ({ action: "announcement.delete", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

/** 不等排期，现在就发一次 */
export const sendAnnouncementNow = defineAction(
  {
    schema: z.object({ id: zId }),
    audit: (i) => ({ action: "announcement.send_now", target: i.id }),
  },
  async ({ id }, ctx) => enqueueJob(ctx, "send_announcement", { announcement_id: id }),
);

/** 发一条临时消息到任意频道（不保存为定时公告） */
export const sendMessageNow = defineAction(
  {
    schema: z.object({
      channel_id: z.string().trim().min(1, "请选择频道"),
      content: z.string().trim().min(1, "内容不能为空").max(2000, "Discord 一条消息最多 2000 字"),
      mention_member_role: zBoolish.default(false),
    }),
    audit: (i) => ({ action: "message.send", target: i.channel_id }),
  },
  async (input, ctx) => enqueueJob(ctx, "send_message", input),
);

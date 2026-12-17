"use server";

import { z } from "zod";
import { dbError, defineAction, zBoolish, zId } from "@/lib/actions/safe-action";

const PATHS = ["/dashboard/companion-chats", "/dashboard"];

function expiryFrom(startIso: string, minutes: number) {
  return new Date(new Date(startIso).getTime() + minutes * 60_000).toISOString();
}

/**
 * 打开开关时记下 enabled_at，expires_at = enabled_at + duration_minutes。
 * 从关→开会重新计时；本来就开着时改持续时间，按原来的开始时间重算到期时间。
 * 到期后 bot 自己把开关关掉。
 */
export const upsertCompanionChat = defineAction(
  {
    schema: z.object({
      id: z.string().trim().default(""),
      channel_id: z.string().trim().min(1, "请选择频道"),
      prompt: z.string().trim().min(1, "提示词不能为空").max(6000, "最多 6000 字"),
      enabled: zBoolish.default(false),
      reply_rate: z.coerce.number({ message: "回复频率必须是数字" }).min(0, "最小 0").max(100, "最大 100"),
      duration_minutes: z.coerce
        .number({ message: "持续时间必须是数字" })
        .int("持续时间必须是整数分钟")
        .min(1, "至少 1 分钟")
        .max(60 * 24 * 30, "不能超过 30 天"),
    }),
    audit: (i) => ({ action: i.id ? "companion.update" : "companion.create", target: i.channel_id }),
    revalidate: PATHS,
  },
  async (input, { supabase }) => {
    let prevEnabled = false;
    let prevEnabledAt: string | null = null;

    if (input.id) {
      const { data, error } = await supabase
        .from("companion_chats")
        .select("enabled, enabled_at")
        .eq("id", input.id)
        .maybeSingle();
      if (error) return dbError(error);
      if (!data) return { ok: false, error: "找不到这条陪聊设置。" };
      prevEnabled = Boolean(data.enabled);
      prevEnabledAt = data.enabled_at ? String(data.enabled_at) : null;
    }

    let enabled_at: string | null = null;
    let expires_at: string | null = null;
    if (input.enabled) {
      enabled_at = prevEnabled && prevEnabledAt ? prevEnabledAt : new Date().toISOString();
      expires_at = expiryFrom(enabled_at, input.duration_minutes);
    }

    const payload = {
      channel_id: input.channel_id,
      prompt: input.prompt,
      enabled: input.enabled,
      reply_rate: input.reply_rate,
      duration_minutes: input.duration_minutes,
      enabled_at,
      expires_at,
    };
    const { error } = input.id
      ? await supabase.from("companion_chats").update(payload).eq("id", input.id)
      : await supabase.from("companion_chats").insert(payload);
    if (error) {
      if (error.code === "23505") return { ok: false, error: "这个频道已经有陪聊设置了，每个频道只能一条。" };
      return dbError(error);
    }
    return { ok: true, message: input.id ? "已保存" : "已添加" };
  },
);

export const toggleCompanionChat = defineAction(
  {
    schema: z.object({ id: zId, enabled: z.boolean() }),
    audit: (i) => ({ action: "companion.toggle", target: i.id, detail: { enabled: i.enabled } }),
    revalidate: PATHS,
  },
  async ({ id, enabled }, { supabase }) => {
    const { data, error: readError } = await supabase
      .from("companion_chats")
      .select("duration_minutes")
      .eq("id", id)
      .maybeSingle();
    if (readError) return dbError(readError);
    if (!data) return { ok: false, error: "找不到这条陪聊设置。" };

    const now = new Date().toISOString();
    const minutes = Number(data.duration_minutes) || 60;
    const patch = enabled
      ? { enabled: true, enabled_at: now, expires_at: expiryFrom(now, minutes) }
      : { enabled: false, enabled_at: null, expires_at: null };
    const { error } = await supabase.from("companion_chats").update(patch).eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: enabled ? `已开启，${minutes} 分钟后自动关闭` : "已关闭" };
  },
);

export const deleteCompanionChat = defineAction(
  {
    schema: z.object({ id: zId }),
    audit: (i) => ({ action: "companion.delete", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("companion_chats").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

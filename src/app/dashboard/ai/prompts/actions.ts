"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";

const PATHS = ["/dashboard/ai/prompts"];

/** 频道级 /ask 设置（conversations 表）。提示词留空 = 用全局人设 */
export const upsertConversation = defineAction(
  {
    schema: z.object({
      channel_id: z.string().trim().min(1, "请选择频道"),
      system_prompt: z.string().trim().max(20000, "最多 20000 字").default(""),
      max_history: z.coerce.number().int("必须是整数").min(1, "至少 1 条").max(200, "最多 200 条").default(40),
    }),
    audit: (i) => ({ action: "conversation.upsert", target: i.channel_id }),
    revalidate: PATHS,
  },
  async ({ channel_id, system_prompt, max_history }, { supabase }) => {
    const { error } = await supabase
      .from("conversations")
      .upsert({ channel_id, system_prompt: system_prompt || null, max_history }, { onConflict: "channel_id" });
    if (error) return dbError(error);
    return { ok: true, message: "已保存，下一条 /ask 就会生效" };
  },
);

export const deleteConversation = defineAction(
  {
    schema: z.object({ channel_id: zId }),
    audit: (i) => ({ action: "conversation.delete", target: i.channel_id }),
    revalidate: PATHS,
  },
  async ({ channel_id }, { supabase }) => {
    const { error } = await supabase.from("conversations").delete().eq("channel_id", channel_id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除，这个频道改回使用全局设置" };
  },
);

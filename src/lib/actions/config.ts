"use server";

import { z } from "zod";
import { dbError, defineAction } from "@/lib/actions/safe-action";

/**
 * config 表的布尔开关（目前只有 VOICE_TTS_ENABLED）。
 * bot 每 60 秒读一次（voice-tts-azure.js），所以最多一分钟内生效。
 */
export const setConfigFlag = defineAction(
  {
    schema: z.object({ name: z.enum(["VOICE_TTS_ENABLED"]), enabled: z.boolean() }),
    role: "admin",
    audit: (i) => ({ action: "config.update", target: i.name, detail: { enabled: i.enabled } }),
    revalidate: ["/dashboard/settings", "/dashboard/keyword-triggers"],
  },
  async ({ name, enabled }, { supabase }) => {
    const { error } = await supabase.from("config").upsert({ name, status: enabled }, { onConflict: "name" });
    if (error) return dbError(error);
    return { ok: true, message: enabled ? "已开启（约 1 分钟内生效）" : "已关闭（约 1 分钟内生效）" };
  },
);

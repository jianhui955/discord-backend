"use server";

import { z } from "zod";
import { dbError, defineAction } from "@/lib/actions/safe-action";
import { SETTING_DEF_BY_KEY, type SettingKind } from "@/lib/bot-settings";

const PATHS = ["/dashboard/settings", "/dashboard/ai/prompts", "/dashboard/events"];

const SNOWFLAKE = /^(\d{15,25})?$/;

function validate(kind: SettingKind, raw: unknown): { ok: true; value: unknown } | { ok: false; error: string } {
  switch (kind) {
    case "bool":
      return typeof raw === "boolean" ? { ok: true, value: raw } : { ok: false, error: "应为开关值" };
    case "channels": {
      if (!Array.isArray(raw)) return { ok: false, error: "应为频道列表" };
      const ids = [...new Set(raw.map((v) => String(v).trim()).filter(Boolean))];
      if (ids.some((id) => !SNOWFLAKE.test(id))) return { ok: false, error: "频道 ID 格式不对" };
      return { ok: true, value: ids };
    }
    case "channel":
    case "role":
    case "snowflake": {
      const v = String(raw ?? "").trim();
      return SNOWFLAKE.test(v) ? { ok: true, value: v } : { ok: false, error: "应为 15–25 位数字 ID，或留空" };
    }
    case "text":
    case "prompt": {
      const v = String(raw ?? "");
      if (v.length > 20000) return { ok: false, error: "最多 20000 字" };
      if (kind === "prompt" && !v.trim()) return { ok: false, error: "提示词不能为空；想用默认值请点「恢复默认」" };
      return { ok: true, value: v.trim() };
    }
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * 批量保存 bot_settings。和默认值相同的项存成 null（= 跟随 bot 代码里的默认值），
 * 这样以后 bot 更新默认值时会自动跟上。bot 通过 Realtime 立即收到新值。
 */
export const saveBotSettings = defineAction(
  {
    schema: z.object({ values: z.record(z.string(), z.unknown()) }),
    role: "admin",
    audit: (i) => ({ action: "settings.update", target: Object.keys(i.values).join(", "), detail: i.values }),
    revalidate: PATHS,
  },
  async ({ values }, { supabase, user }) => {
    const keys = Object.keys(values);
    if (!keys.length) return { ok: true, message: "没有改动" };

    const fieldErrors: Record<string, string> = {};
    const clean: Record<string, unknown> = {};
    for (const key of keys) {
      const def = SETTING_DEF_BY_KEY.get(key);
      if (!def) {
        fieldErrors[key] = "未知设置项";
        continue;
      }
      const r = validate(def.kind, values[key]);
      if (r.ok) clean[key] = r.value;
      else fieldErrors[key] = r.error;
    }
    if (Object.keys(fieldErrors).length) return { ok: false, error: "有设置项填写不正确", fieldErrors };

    const { data: existing, error: readError } = await supabase
      .from("bot_settings")
      .select("key, default_value")
      .in("key", keys);
    if (readError) return dbError(readError);
    const defaults = new Map((existing ?? []).map((r) => [r.key as string, r.default_value]));

    const now = new Date().toISOString();
    const rows = keys.map((key) => {
      const hasDefault = defaults.has(key);
      const value = hasDefault && same(clean[key], defaults.get(key)) ? null : clean[key];
      return { key, value, updated_at: now, updated_by: user.id };
    });
    const { error } = await supabase.from("bot_settings").upsert(rows, { onConflict: "key" });
    if (error) return dbError(error);

    const restart = keys.some((k) => SETTING_DEF_BY_KEY.get(k)?.restart);
    return { ok: true, message: restart ? "已保存。部分设置需要重启 bot 才会生效" : "已保存，bot 会立即生效" };
  },
);

export const resetBotSetting = defineAction(
  {
    schema: z.object({ key: z.string().min(1) }),
    role: "admin",
    audit: (i) => ({ action: "settings.reset", target: i.key }),
    revalidate: PATHS,
  },
  async ({ key }, { supabase, user }) => {
    const { error } = await supabase
      .from("bot_settings")
      .update({ value: null, updated_at: new Date().toISOString(), updated_by: user.id })
      .eq("key", key);
    if (error) return dbError(error);
    return { ok: true, message: "已恢复默认值" };
  },
);

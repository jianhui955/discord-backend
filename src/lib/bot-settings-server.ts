import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { effectiveValue, type BotSettingRow } from "@/lib/bot-settings";

/** 读全部 bot_settings。表不存在（还没执行迁移）时返回空。 */
export const getBotSettingRows = cache(async (): Promise<{ rows: BotSettingRow[]; error: { message: string } | null }> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bot_settings")
    .select("key, value, default_value, updated_at, updated_by");
  return { rows: (data ?? []) as BotSettingRow[], error: error ? { message: error.message } : null };
});

/** 某个设置当前生效的字符串值（频道 / 身份组 ID 等） */
export async function getSettingString(key: string): Promise<string> {
  const { rows } = await getBotSettingRows();
  const v = effectiveValue(rows.find((r) => r.key === key));
  return typeof v === "string" ? v : "";
}

"use server";

import { z } from "zod";
import { dbError, defineAction } from "@/lib/actions/safe-action";
import { parseRemindTimeInput } from "@/lib/domain/remind-time";
import { BIRTHDAY_EVENT_CODE, CODES_EVENT_CODE } from "@/lib/domain/reminders";

const PATHS = ["/dashboard/birthday-reminders", "/dashboard/codes"];

/**
 * event_remind 的开关 / 频道 / 时间。只改传入的字段，其余保持不变。
 * bot 每 30 秒读一次（event-remind.js），改完很快生效。
 */
export const updateEventRemind = defineAction(
  {
    schema: z.object({
      event_code: z.enum([BIRTHDAY_EVENT_CODE, CODES_EVENT_CODE]),
      remind: z.boolean().optional(),
      channel_id: z.string().trim().optional(),
      remind_time: z.string().optional(),
    }),
    audit: (i) => ({ action: "remind.update", target: i.event_code, detail: i }),
    revalidate: PATHS,
  },
  async (input, { supabase }) => {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.remind !== undefined) patch.remind = input.remind;
    if (input.channel_id !== undefined) patch.channel_id = input.channel_id || null;
    if (input.remind_time !== undefined) {
      const parsed = parseRemindTimeInput(input.remind_time);
      if (parsed.error) return { ok: false, error: parsed.error, fieldErrors: { remind_time: parsed.error } };
      patch.remind_time = parsed.times;
    }

    const { data: existing, error: readError } = await supabase
      .from("event_remind")
      .select("id")
      .eq("event_code", input.event_code)
      .maybeSingle();
    if (readError) return dbError(readError);

    const { error } = existing
      ? await supabase.from("event_remind").update(patch).eq("event_code", input.event_code)
      : await supabase.from("event_remind").insert({ event_code: input.event_code, remind: false, ...patch });
    if (error) return dbError(error);

    return {
      ok: true,
      message:
        input.remind === undefined ? "已保存" : input.remind ? "已开启" : "已关闭",
    };
  },
);

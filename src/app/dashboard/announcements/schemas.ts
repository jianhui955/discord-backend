/** 带 refine / transform 的 schema 放这里：
 * "use server" 文件里不能直接写普通箭头函数参数（Next 会当成 Server Action 检查）。 */
import { z } from "zod";
import { zBoolish, zHHMM } from "@/lib/actions/safe-action";
import { normalizeWeekdays } from "@/lib/domain/announcements";

export const announcementSchema = z.object({
      id: z.string().trim().default(""),
      content: z.string().trim().min(1, "公告内容不能为空").max(2000, "Discord 一条消息最多 2000 字"),
      date: z
        .array(z.string())
        .default([])
        .transform((v) => normalizeWeekdays(v))
        .refine((v) => v.length > 0, "请至少选择一天"),
      time: zHHMM,
      channel_id: z.string().trim().min(1, "请选择投放频道"),
      status: zBoolish.default(true),
    });

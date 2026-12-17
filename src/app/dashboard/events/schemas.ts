/** 带 refine / transform 的 schema 放这里：
 * "use server" 文件里不能直接写普通箭头函数参数（Next 会当成 Server Action 检查）。 */
import { z } from "zod";
import { zBoolish } from "@/lib/actions/safe-action";

const zDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "请选择日期");

export const publishEventSchema = z
      .object({
        title: z.string().trim().min(1, "标题不能为空").max(256, "标题最多 256 字"),
        content: z.string().trim().min(1, "内容不能为空").max(4096, "内容最多 4096 字"),
        channel_id: z.string().trim().min(1, "请选择发布频道"),
        date: zDate,
        end_date: z.string().trim().default(""),
        time: z.string().trim().default(""),
        speedrun: zBoolish.default(false),
      })
      .refine((v) => !v.end_date || v.end_date >= v.date, { message: "结束日期不能早于开始日期", path: ["end_date"] })
      .refine((v) => !v.time || /^\d{2}:\d{2}$/.test(v.time), { message: "时间格式应为 HH:MM", path: ["time"] });

/** 带 refine / transform 的 schema 放这里：
 * "use server" 文件里不能直接写普通箭头函数参数（Next 会当成 Server Action 检查）。 */
import { z } from "zod";

export const keywordTriggerSchema = z.object({
      id: z.string().trim().default(""),
      keyword: z.string().trim().min(1, "触发关键字不能为空").max(100),
      personality: z.string().trim().min(1, "回复性格不能为空").max(4000),
      channel_ids: z.array(z.string().trim().min(1)).default([]).refine((v) => v.length > 0, "请至少选择一个频道"),
      percentage: z.coerce.number({ message: "百分比必须是数字" }).min(0, "最小 0").max(100, "最大 100"),
      status: z.coerce.number().int().min(0).max(1).default(1),
    });

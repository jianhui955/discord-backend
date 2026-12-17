/** 带 refine / transform 的 schema 放这里：
 * "use server" 文件里不能直接写普通箭头函数参数（Next 会当成 Server Action 检查）。 */
import { z } from "zod";

export const createPollSchema = z.object({
      channel_id: z.string().trim().min(1, "请选择频道"),
      question: z.string().trim().min(1, "问题不能为空").max(300, "问题最多 300 字"),
      choices: z
        .string()
        .transform((s) =>
          s
            .split(/\r?\n/)
            .map((c) => c.trim())
            .filter(Boolean),
        )
        .pipe(
          z
            .array(z.string().max(55, "每个选项最多 55 字"))
            .min(1, "至少 1 个选项")
            .max(50, "最多 50 个选项"),
        ),
      end_time: z.string().trim().default(""),
      close_votes: z.coerce.number().int().min(0).max(100000).default(0),
    });

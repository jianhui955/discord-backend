"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";

const TABLES = { ask: "messages", companion: "companion_messages" } as const;
const zSource = z.enum(["ask", "companion"]);
const PATHS = ["/dashboard/ai/history", "/dashboard"];

/** 清空某个频道的对话记录：bot 之后回复时不再带上这些上下文 */
export const clearChannelHistory = defineAction(
  {
    schema: z.object({ source: zSource, channel_id: zId }),
    audit: (i) => ({ action: "history.clear", target: `${i.source}:${i.channel_id}` }),
    revalidate: PATHS,
  },
  async ({ source, channel_id }, { supabase }) => {
    const { error, count } = await supabase
      .from(TABLES[source])
      .delete({ count: "exact" })
      .eq("channel_id", channel_id);
    if (error) return dbError(error);
    return { ok: true, message: `已清空 ${count ?? 0} 条记录` };
  },
);

export const deleteHistoryMessage = defineAction(
  {
    schema: z.object({ source: zSource, id: zId }),
    audit: (i) => ({ action: "history.delete", target: `${i.source}:${i.id}` }),
    revalidate: PATHS,
  },
  async ({ source, id }, { supabase }) => {
    const { error } = await supabase.from(TABLES[source]).delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

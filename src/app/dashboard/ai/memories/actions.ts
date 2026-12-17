"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";

const PATHS = ["/dashboard/ai/memories"];

export const updateMemory = defineAction(
  {
    schema: z.object({ id: zId, content: z.string().trim().min(1, "内容不能为空").max(2000, "最多 2000 字") }),
    audit: (i) => ({ action: "memory.update", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id, content }, { supabase }) => {
    const { error } = await supabase
      .from("user_memories")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已保存" };
  },
);

export const deleteMemory = defineAction(
  {
    schema: z.object({ id: zId }),
    audit: (i) => ({ action: "memory.delete", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("user_memories").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

/** 忘掉某个成员的全部记忆 */
export const clearUserMemories = defineAction(
  {
    schema: z.object({ user_id: zId }),
    audit: (i) => ({ action: "memory.clear", target: i.user_id }),
    revalidate: PATHS,
  },
  async ({ user_id }, { supabase }) => {
    const { error, count } = await supabase.from("user_memories").delete({ count: "exact" }).eq("user_id", user_id);
    if (error) return dbError(error);
    return { ok: true, message: `已删除 ${count ?? 0} 条记忆` };
  },
);

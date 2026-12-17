"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";

import { keywordTriggerSchema } from "./schemas";

const PATHS = ["/dashboard/keyword-triggers"];

export const upsertKeywordTrigger = defineAction(
  {
    schema: keywordTriggerSchema,
    audit: (i) => ({ action: i.id ? "keyword.update" : "keyword.create", target: i.keyword }),
    revalidate: PATHS,
  },
  async ({ id, ...payload }, { supabase }) => {
    const row = { ...payload, channel_ids: [...new Set(payload.channel_ids)] };
    const { error } = id
      ? await supabase.from("keyword_triggers").update(row).eq("id", id)
      : await supabase.from("keyword_triggers").insert(row);
    if (error) return dbError(error);
    return { ok: true, message: id ? "规则已更新" : "规则已添加" };
  },
);

export const toggleKeywordTrigger = defineAction(
  {
    schema: z.object({ id: zId, status: z.union([z.literal(0), z.literal(1)]) }),
    audit: (i) => ({ action: "keyword.toggle", target: i.id, detail: { status: i.status } }),
    revalidate: PATHS,
  },
  async ({ id, status }, { supabase }) => {
    const { error } = await supabase.from("keyword_triggers").update({ status }).eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: status ? "已启用" : "已停用" };
  },
);

export const deleteKeywordTrigger = defineAction(
  {
    schema: z.object({ id: zId, keyword: z.string().optional() }),
    audit: (i) => ({ action: "keyword.delete", target: i.keyword ?? i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("keyword_triggers").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

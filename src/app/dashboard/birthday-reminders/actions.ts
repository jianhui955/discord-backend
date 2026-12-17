"use server";

import { z } from "zod";
import { dbError, defineAction, zBoolish, zId } from "@/lib/actions/safe-action";

const PATHS = ["/dashboard/birthday-reminders"];

export const upsertTemplate = defineAction(
  {
    schema: z.object({
      id: z.string().trim().default(""),
      content: z.string().trim().min(1, "模板内容不能为空").max(2000, "最多 2000 字"),
      status: zBoolish.default(true),
    }),
    audit: (i) => ({ action: i.id ? "birthday_template.update" : "birthday_template.create", target: i.id || undefined }),
    revalidate: PATHS,
  },
  async ({ id, content, status }, { supabase }) => {
    const { error } = id
      ? await supabase.from("birthday_reminder_templates").update({ content, status }).eq("id", id)
      : await supabase.from("birthday_reminder_templates").insert({ content, status });
    if (error) return dbError(error);
    return { ok: true, message: id ? "模板已更新" : "模板已添加" };
  },
);

export const toggleTemplate = defineAction(
  {
    schema: z.object({ id: zId, status: z.boolean() }),
    audit: (i) => ({ action: "birthday_template.toggle", target: i.id, detail: { status: i.status } }),
    revalidate: PATHS,
  },
  async ({ id, status }, { supabase }) => {
    const { error } = await supabase.from("birthday_reminder_templates").update({ status }).eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: status ? "已启用" : "已停用" };
  },
);

export const deleteTemplate = defineAction(
  {
    schema: z.object({ id: zId }),
    audit: (i) => ({ action: "birthday_template.delete", target: i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("birthday_reminder_templates").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

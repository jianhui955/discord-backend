"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";
import { parseNicknamesInput } from "@/lib/domain/member-nickname";

const PATHS = ["/dashboard/members", "/dashboard"];
const zStatus = z.enum(["active", "inactive", "banned"], { message: "状态取值非法" });

const memberSchema = z.object({
  id: z.string().trim().optional().default(""),
  username: z.string().trim().min(1, "用户名不能为空").max(100, "用户名太长"),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, "邮箱格式不对")
    .default(""),
  dob: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "生日格式应为 YYYY-MM-DD")
    .default(""),
  status: zStatus.default("active"),
  note: z.string().trim().max(1000).default(""),
  introduce: z.string().trim().max(4000, "人物介绍最多 4000 字").default(""),
  nickname: z.string().default(""),
});

export const upsertMember = defineAction(
  {
    schema: memberSchema,
    audit: (i) => ({ action: i.id ? "member.update" : "member.create", target: i.username }),
    revalidate: PATHS,
  },
  async (input, { supabase }) => {
    const nicknames = parseNicknamesInput(input.nickname);
    const payload = {
      username: input.username,
      email: input.email || null,
      dob: input.dob || null,
      status: input.status,
      note: input.note || null,
      introduce: input.introduce || null,
      nickname: nicknames.length ? nicknames : null,
    };
    const { error } = input.id
      ? await supabase.from("members").update(payload).eq("id", input.id)
      : await supabase.from("members").insert(payload);
    if (error) return dbError(error);
    return { ok: true, message: input.id ? "成员已更新" : "成员已添加" };
  },
);

export const deleteMember = defineAction(
  {
    schema: z.object({ id: zId, username: z.string().optional() }),
    audit: (i) => ({ action: "member.delete", target: i.username ?? i.id }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("members").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

export const setMembersStatus = defineAction(
  {
    schema: z.object({
      ids: z.array(zId).min(1, "请先选择成员").max(500),
      status: zStatus,
    }),
    audit: (i) => ({ action: "member.bulk_status", target: i.status, detail: { count: i.ids.length } }),
    revalidate: PATHS,
  },
  async ({ ids, status }, { supabase }) => {
    const { error } = await supabase.from("members").update({ status }).in("id", ids);
    if (error) return dbError(error);
    return { ok: true, message: `已更新 ${ids.length} 位成员` };
  },
);

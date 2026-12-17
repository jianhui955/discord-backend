"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";

const PATHS = ["/dashboard/codes", "/dashboard"];
const CODE_RE = /[A-Za-z0-9-]{6,40}/g;

/** 批量导入：和 bot 在兑换码频道里的规则一样（6–40 位字母数字和 -，统一大写），已存在的跳过 */
export const importCodes = defineAction(
  {
    schema: z.object({ text: z.string().min(1, "请粘贴兑换码") }),
    audit: () => ({ action: "codes.import" }),
    revalidate: PATHS,
  },
  async ({ text }, { supabase }) => {
    const codes = [...new Set((text.match(CODE_RE) ?? []).map((c) => c.toUpperCase()))];
    if (codes.length === 0) {
      return { ok: false, error: "没有找到兑换码（6–40 位字母、数字或 -）", fieldErrors: { text: "没有找到兑换码" } };
    }
    if (codes.length > 500) return { ok: false, error: "一次最多导入 500 个。" };

    const { data: existing, error: readError } = await supabase.from("codes").select("code").in("code", codes);
    if (readError) return dbError(readError);
    const have = new Set((existing ?? []).map((r) => String(r.code).toUpperCase()));
    const fresh = codes.filter((c) => !have.has(c));

    if (fresh.length) {
      const { error } = await supabase.from("codes").insert(fresh.map((code) => ({ code, status: "new" })));
      if (error) return dbError(error);
    }
    return { ok: true, message: `新增 ${fresh.length} 个，跳过已存在的 ${codes.length - fresh.length} 个` };
  },
);

export const deleteCode = defineAction(
  {
    schema: z.object({ id: zId, code: z.string() }),
    audit: (i) => ({ action: "codes.delete", target: i.code }),
    revalidate: PATHS,
  },
  async ({ id }, { supabase }) => {
    const { error } = await supabase.from("codes").delete().eq("id", id);
    if (error) return dbError(error);
    return { ok: true, message: "已删除" };
  },
);

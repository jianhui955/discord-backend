import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminContext, type AdminContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasRole, ROLE_LABELS, type AdminRole } from "@/lib/roles";
import type { ActionResult } from "@/lib/actions/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type ActionContext = AdminContext & { supabase: Supabase };

type AuditSpec<I> =
  | string
  | ((input: I, ctx: ActionContext) => { action: string; target?: string; detail?: unknown } | null);

type Options<S extends z.ZodType> = {
  schema: S;
  /** 最低角色，默认 editor */
  role?: AdminRole;
  /** 成功后写入审计日志 */
  audit?: AuditSpec<z.infer<S>>;
  /** 成功后刷新的路径 */
  revalidate?: string[];
};

/**
 * FormData → 普通对象。
 * 字段名以 [] 结尾的视为数组（例如 channel_ids[]），其他字段取最后一个值。
 */
export function formDataToObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    if (key.endsWith("[]")) {
      out[key.slice(0, -2)] = form.getAll(key).map(String);
    } else {
      const values = form.getAll(key);
      out[key] = String(values[values.length - 1] ?? "");
    }
  }
  return out;
}

function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export async function writeAudit(
  ctx: ActionContext,
  entry: { action: string; target?: string; detail?: unknown },
) {
  if (!ctx.rbacReady) return;
  const { error } = await ctx.supabase.from("audit_logs").insert({
    actor_id: ctx.user.id,
    actor_email: ctx.user.email ?? null,
    action: entry.action,
    target: entry.target ?? null,
    detail: entry.detail ?? null,
  });
  if (error) console.warn("[audit] 写入失败:", error.message);
}

/**
 * 定义一个 server action：鉴权 → zod 校验 → 执行 → 审计 → 刷新缓存。
 * 输入可以是普通对象，也可以是 FormData。
 */
export function defineAction<S extends z.ZodType, T = unknown>(
  options: Options<S>,
  handler: (input: z.infer<S>, ctx: ActionContext) => Promise<ActionResult<T> | void>,
) {
  const minRole = options.role ?? "editor";

  return async function action(raw: unknown): Promise<ActionResult<T>> {
    const admin = await getAdminContext();
    if (!admin) return { ok: false, error: "登录已过期，请重新登录。" };
    if (!hasRole(admin.role, minRole)) {
      return {
        ok: false,
        error: `没有权限：这个操作需要「${ROLE_LABELS[minRole]}」或以上角色。`,
      };
    }

    const input = raw instanceof FormData ? formDataToObject(raw) : raw;
    const parsed = options.schema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors = zodFieldErrors(parsed.error);
      return {
        ok: false,
        error: Object.values(fieldErrors)[0] ?? "输入有误。",
        fieldErrors,
      };
    }

    const ctx: ActionContext = { ...admin, supabase: await createClient() };

    let result: ActionResult<T>;
    try {
      result = (await handler(parsed.data, ctx)) ?? { ok: true };
    } catch (error) {
      console.error("[action] 执行失败:", error);
      return {
        ok: false,
        error: error instanceof Error ? error.message : "操作失败，请稍后再试。",
      };
    }

    if (result.ok) {
      if (options.audit) {
        const entry =
          typeof options.audit === "string"
            ? { action: options.audit, detail: parsed.data }
            : options.audit(parsed.data, ctx);
        if (entry) await writeAudit(ctx, entry);
      }
      for (const path of options.revalidate ?? []) revalidatePath(path);
    }

    return result;
  };
}

/** Supabase 报错 → ActionResult，把常见约束错误翻成中文 */
export function dbError(error: { code?: string; message: string }): ActionResult<never> {
  if (error.code === "23505") return { ok: false, error: "已存在相同的记录。" };
  if (error.code === "42501") return { ok: false, error: "数据库拒绝了这个操作（权限不足）。" };
  return { ok: false, error: error.message };
}

// ---------- 常用 zod 片段 ----------

export const zId = z.string().trim().min(1, "缺少 id");
export const zSnowflake = z
  .string()
  .trim()
  .regex(/^\d{15,21}$/, "Discord ID 格式不对（应为 15–21 位数字）");
export const zOptionalSnowflake = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{15,21}$/.test(v), "Discord ID 格式不对")
  .transform((v) => v || null);
export const zBoolish = z
  .union([z.boolean(), z.string()])
  .transform((v) => v === true || v === "true" || v === "1" || v === "on");
export const zHHMM = z
  .string()
  .trim()
  .regex(/^\d{1,2}:\d{2}$/, "时间格式应为 HH:MM")
  .refine((v) => {
    const [h, m] = v.split(":").map(Number);
    return h >= 0 && h <= 23 && m >= 0 && m <= 59;
  }, "时间超出范围：小时 0–23，分钟 0–59")
  .transform((v) => {
    const [h, m] = v.split(":").map(Number);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  });

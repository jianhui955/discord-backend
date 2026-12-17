"use server";

import { z } from "zod";
import { dbError, defineAction, zId } from "@/lib/actions/safe-action";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";
import { ADMIN_ROLES, hasRole } from "@/lib/roles";

const PATHS = ["/dashboard/users"];
const zRole = z.enum(ADMIN_ROLES as ["viewer", "editor", "admin", "owner"]);

function noServiceKey() {
  return { ok: false as const, error: "服务端没有配置 SUPABASE_SERVICE_ROLE_KEY，无法管理登录账号。" };
}

/** 新建登录账号并分配后台角色 */
export const createAuthUser = defineAction(
  {
    schema: z.object({
      email: z.email("邮箱格式不对"),
      password: z.string().min(8, "密码至少 8 位"),
      role: zRole.default("editor"),
    }),
    role: "admin",
    audit: (i) => ({ action: "user.create", target: i.email, detail: { role: i.role } }),
    revalidate: PATHS,
  },
  async ({ email, password, role }, ctx) => {
    if (!hasServiceRoleKey()) return noServiceKey();
    if (role === "owner" && ctx.role !== "owner") return { ok: false, error: "只有所有者能创建所有者。" };

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) return { ok: false, error: error.message };

    if (ctx.rbacReady) {
      const { error: roleError } = await ctx.supabase
        .from("admin_users")
        .upsert({ user_id: data.user.id, role }, { onConflict: "user_id" });
      if (roleError) return { ok: false, error: `账号已创建，但分配角色失败：${roleError.message}` };
    }
    return { ok: true, message: `已创建 ${email}` };
  },
);

export const setUserRole = defineAction(
  {
    schema: z.object({ user_id: zId, role: z.union([zRole, z.literal("none")]) }),
    role: "admin",
    audit: (i) => ({ action: "user.role", target: i.user_id, detail: { role: i.role } }),
    revalidate: PATHS,
  },
  async ({ user_id, role }, ctx) => {
    if (!ctx.rbacReady) return { ok: false, error: "请先执行 004_rbac.sql 迁移。" };
    if (user_id === ctx.user.id) return { ok: false, error: "不能修改自己的角色。" };
    if (role === "owner" && ctx.role !== "owner") return { ok: false, error: "只有所有者能授予所有者。" };

    const { data: current } = await ctx.supabase.from("admin_users").select("role").eq("user_id", user_id).maybeSingle();
    if (current?.role === "owner" && ctx.role !== "owner") {
      return { ok: false, error: "只有所有者能修改另一个所有者。" };
    }

    const { error } =
      role === "none"
        ? await ctx.supabase.from("admin_users").delete().eq("user_id", user_id)
        : await ctx.supabase.from("admin_users").upsert({ user_id, role }, { onConflict: "user_id" });
    if (error) return dbError(error);
    return { ok: true, message: role === "none" ? "已移除后台权限" : "角色已更新" };
  },
);

export const deleteAuthUser = defineAction(
  {
    schema: z.object({ id: zId, email: z.string().optional() }),
    role: "admin",
    audit: (i) => ({ action: "user.delete", target: i.email ?? i.id }),
    revalidate: PATHS,
  },
  async ({ id }, ctx) => {
    if (!hasServiceRoleKey()) return noServiceKey();
    if (id === ctx.user.id) return { ok: false, error: "不能删除自己。" };

    if (ctx.rbacReady) {
      const { data } = await ctx.supabase.from("admin_users").select("role").eq("user_id", id).maybeSingle();
      if (data?.role === "owner" && !hasRole(ctx.role, "owner")) {
        return { ok: false, error: "只有所有者能删除另一个所有者。" };
      }
    }

    const { error } = await createAdminClient().auth.admin.deleteUser(id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, message: "账号已删除" };
  },
);

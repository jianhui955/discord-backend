import "server-only";

import { cache } from "react";
import type { PostgrestError, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole, type AdminRole } from "@/lib/roles";

export type AdminContext = {
  user: User;
  /** null = 登录了但不在 admin_users 名单里 */
  role: AdminRole | null;
  /**
   * false = 还没执行 004_rbac.sql（admin_users 表不存在）。
   * 这时沿用旧行为：登录即最高权限，并在页面顶部提示执行迁移。
   */
  rbacReady: boolean;
};

/** Supabase / PostgREST 里「表不存在」的几种报错 */
export function isMissingTableError(error: PostgrestError | null | undefined) {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|could not find the table/i.test(error.message)
  );
}

/** 当前请求的登录用户 + 后台角色。同一次渲染里只查一次。 */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      return { user, role: "owner", rbacReady: false };
    }
    console.error("[auth] 读取 admin_users 失败:", error.message);
    return { user, role: null, rbacReady: true };
  }

  return {
    user,
    role: isAdminRole(data?.role) ? data.role : null,
    rbacReady: true,
  };
});

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/auth";
import { createAdminClient, hasServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasRole, isAdminRole, type AdminRole } from "@/lib/roles";
import { PageHeader } from "@/components/common/page-header";
import { Notice } from "@/components/common/notice";
import { UsersManager, type AccountRow } from "./users-manager";

export const metadata: Metadata = { title: "账号与权限" };
export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const admin = await getAdminContext();
  if (!hasRole(admin?.role, "admin")) redirect("/dashboard");

  const header = (
    <PageHeader title="账号与权限" description="谁能登录后台，以及各自能做什么。" />
  );

  if (!hasServiceRoleKey()) {
    return (
      <>
        {header}
        <Notice tone="warning" title="尚未配置 service_role 密钥">
          在服务端环境变量里加上 <code>SUPABASE_SERVICE_ROLE_KEY</code>（不要加 <code>NEXT_PUBLIC_</code> 前缀），重新部署后即可在这里管理账号。
        </Notice>
      </>
    );
  }

  const supabase = await createClient();
  const [{ data, error }, roles] = await Promise.all([
    createAdminClient().auth.admin.listUsers({ page: 1, perPage: 500 }),
    supabase.from("admin_users").select("user_id, role"),
  ]);

  const roleById = new Map<string, AdminRole>();
  for (const r of roles.data ?? []) if (isAdminRole(r.role)) roleById.set(String(r.user_id), r.role);

  const accounts: AccountRow[] = (data?.users ?? []).map((u) => ({
    id: u.id,
    email: u.email ?? "(无邮箱)",
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at ?? null,
    role: admin?.rbacReady ? (roleById.get(u.id) ?? null) : "owner",
  }));

  return (
    <>
      {header}
      {error ? <Notice tone="error" title="读取账号失败">{error.message}</Notice> : null}
      {!admin?.rbacReady ? (
        <Notice tone="warning" title="权限控制还没启用">执行 004_rbac.sql 后才能给每个账号分配角色。</Notice>
      ) : null}
      <UsersManager accounts={accounts} currentUserId={admin!.user.id} currentRole={admin!.role!} />
    </>
  );
}

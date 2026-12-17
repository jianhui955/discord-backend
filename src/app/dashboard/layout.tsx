import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { RoleProvider } from "@/components/shell/role-context";
import { Notice } from "@/components/common/notice";
import type { BotHeartbeat } from "@/lib/jobs";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminContext();
  if (!admin) redirect("/login");
  if (!admin.role) redirect("/forbidden");

  const supabase = await createClient();
  const { data: heartbeat } = await supabase
    .from("bot_heartbeat")
    .select("last_seen, started_at, bot_tag, version, guild_count, ws_ping")
    .eq("id", 1)
    .maybeSingle();

  return (
    <RoleProvider role={admin.role}>
      <div className="flex min-h-svh">
        <Sidebar role={admin.role} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            email={admin.user.email ?? "用户"}
            role={admin.role}
            heartbeat={(heartbeat as BotHeartbeat | null) ?? null}
          />
          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 lg:p-8">
            {!admin.rbacReady ? (
              <Notice tone="warning" title="还没启用权限控制">
                请在 Supabase SQL Editor 依次执行 <code>supabase/migrations</code> 里的 002–004。
                执行前，所有登录账号都拥有最高权限。
              </Notice>
            ) : null}
            {children}
          </main>
        </div>
      </div>
    </RoleProvider>
  );
}

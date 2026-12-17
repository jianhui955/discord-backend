import type { Metadata } from "next";
import { RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getRoles } from "@/lib/discord-data";
import { normalizeNicknames } from "@/lib/domain/member-nickname";
import type { Member } from "@/lib/domain/members";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { JobButton } from "@/components/common/job-button";
import { runSimpleJob } from "@/app/dashboard/jobs/actions";
import { MembersManager } from "./members-manager";

export const metadata: Metadata = { title: "成员" };
export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const supabase = await createClient();
  const [{ data, error }, roles] = await Promise.all([
    supabase.from("members").select("*").order("created_at", { ascending: false }),
    getRoles(),
  ]);

  const members: Member[] = ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as Member),
    discord_id: row.discord_id != null ? String(row.discord_id) : null,
    nickname: normalizeNicknames(row.nickname),
    roles: Array.isArray(row.roles) ? row.roles.map(String) : [],
  }));

  return (
    <>
      <PageHeader
        title="成员"
        description="服务器成员资料。小名和人物介绍会被 AI 用来认人、写回复。"
        actions={
          <JobButton action={runSimpleJob} input={{ type: "sync_members" }} jobType="sync_members" variant="outline">
            <RefreshCw /> 从 Discord 同步
          </JobButton>
        }
      />
      <LoadError error={error} tables={["members"]} />
      <MembersManager members={members} roles={roles} />
    </>
  );
}

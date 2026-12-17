import type { Metadata } from "next";
import { RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { JOB_STATUS_LABELS, JOB_STATUSES, JOB_TYPES, type BotHeartbeat, type BotJob } from "@/lib/jobs";
import { pageParam, param, rangeFor, type SearchParams } from "@/lib/search-params";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { JobButton } from "@/components/common/job-button";
import { FilterSelect, Pagination } from "@/components/common/url-controls";
import { runSimpleJob } from "./actions";
import { BotHealthCard, JobsTable } from "./jobs-client";

export const metadata: Metadata = { title: "Bot 任务" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const status = param(sp, "status");
  const type = param(sp, "type");
  const page = pageParam(sp);
  const [from, to] = rangeFor(page, PAGE_SIZE);

  const supabase = await createClient();
  let query = supabase.from("bot_jobs").select("*", { count: "exact" });
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("type", type);

  const [jobs, heartbeat, pending] = await Promise.all([
    query.order("created_at", { ascending: false }).range(from, to),
    supabase.from("bot_heartbeat").select("*").eq("id", 1).maybeSingle(),
    supabase.from("bot_jobs").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <>
      <PageHeader
        title="Bot 任务"
        description="后台让 bot 做的事都会排在这里。bot 在线时几秒内执行；离线时会排队，上线后自动补上。"
        actions={
          <>
            <JobButton action={runSimpleJob} input={{ type: "sync_channels" }} jobType="sync_channels" variant="outline">
              <RefreshCw /> 同步频道
            </JobButton>
            <JobButton action={runSimpleJob} input={{ type: "sync_all" }} jobType="sync_all">
              <RefreshCw /> 全部同步
            </JobButton>
          </>
        }
      />
      <LoadError error={jobs.error} tables={["bot_jobs", "bot_heartbeat"]} />
      <BotHealthCard initial={(heartbeat.data as BotHeartbeat | null) ?? null} pending={pending.count ?? 0} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <FilterSelect
          param="status"
          allLabel="全部状态"
          options={JOB_STATUSES.map((s) => ({ value: s, label: JOB_STATUS_LABELS[s] }))}
        />
        <FilterSelect
          param="type"
          allLabel="全部类型"
          className="sm:w-48"
          options={Object.entries(JOB_TYPES).map(([value, t]) => ({ value, label: t.label }))}
        />
      </div>
      <JobsTable jobs={(jobs.data ?? []) as BotJob[]} />
      <Pagination page={page} pageSize={PAGE_SIZE} total={jobs.count ?? 0} />
    </>
  );
}

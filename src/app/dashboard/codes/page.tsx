import type { Metadata } from "next";
import { Download, RefreshCw, Ticket } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { normalizeRemindTimeFromDb } from "@/lib/domain/remind-time";
import { CODES_EVENT_CODE } from "@/lib/domain/reminders";
import { ilikeTerm, pageParam, param, rangeFor, type SearchParams } from "@/lib/search-params";
import { formatDateTime, formatRelative } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { JobButton } from "@/components/common/job-button";
import { RemindSettingsCard } from "@/components/common/remind-settings-card";
import { Pagination, SearchInput } from "@/components/common/url-controls";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { runSimpleJob } from "@/app/dashboard/jobs/actions";
import { CodeRowActions, ImportCodesButton } from "./codes-client";

export const metadata: Metadata = { title: "兑换码" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function CodesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = param(sp, "q");
  const page = pageParam(sp);
  const [from, to] = rangeFor(page, PAGE_SIZE);

  const supabase = await createClient();
  let query = supabase.from("codes").select("id, code, status, created_at", { count: "exact" });
  if (q) query = query.ilike("code", ilikeTerm(q));

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [codes, remind, weekCount, channels] = await Promise.all([
    query.order("created_at", { ascending: false }).range(from, to),
    supabase.from("event_remind").select("*").eq("event_code", CODES_EVENT_CODE).maybeSingle(),
    supabase.from("codes").select("id", { count: "exact", head: true }).gte("created_at", since),
    getChannels(),
  ]);

  const rows = codes.data ?? [];

  return (
    <>
      <PageHeader
        title="兑换码"
        description="成员在兑换码频道发的码、以及 bot 定时自动抓到的码，都会记录在这里。"
        actions={
          <>
            <Button variant="outline" asChild>
              <a href="/dashboard/codes/export">
                <Download /> 导出 CSV
              </a>
            </Button>
            <ImportCodesButton />
            <JobButton action={runSimpleJob} input={{ type: "run_code_auto" }} jobType="run_code_auto">
              <RefreshCw /> 立即抓取
            </JobButton>
          </>
        }
      />
      <LoadError error={codes.error ?? remind.error} tables={["codes", "event_remind"]} />

      <RemindSettingsCard
        eventCode={CODES_EVENT_CODE}
        title="自动抓取"
        description="到了设置的时间，bot 会去抓最新兑换码，有新码就发到投放频道。"
        enabled={Boolean(remind.data?.remind)}
        channelId={remind.data?.channel_id ? String(remind.data.channel_id) : ""}
        times={normalizeRemindTimeFromDb(remind.data?.remind_time) ?? []}
        channels={channels}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          共 {codes.count ?? 0} 个{q ? "匹配" : ""}兑换码 · 近 7 天新增 {weekCount.count ?? 0} 个
        </p>
        <SearchInput placeholder="搜索兑换码…" />
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>兑换码</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>首次记录</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <EmptyState icon={Ticket} title={q ? "没有匹配的兑换码" : "还没有兑换码"} />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={String(r.id)}>
                  <TableCell className="font-mono font-medium">{r.code}</TableCell>
                  <TableCell>
                    <StatusBadge tone={r.status === "new" ? "info" : "neutral"}>{String(r.status ?? "—")}</StatusBadge>
                  </TableCell>
                  <TableCell className="text-muted-foreground" suppressHydrationWarning>
                    {formatDateTime(r.created_at)}
                    <span className="ml-2 text-xs">（{formatRelative(r.created_at)}）</span>
                  </TableCell>
                  <TableCell>
                    <CodeRowActions id={String(r.id)} code={String(r.code)} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
      <Pagination page={page} pageSize={PAGE_SIZE} total={codes.count ?? 0} />
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ListChecks, RotateCcw, X } from "lucide-react";
import { cancelJob, retryJob } from "./actions";
import {
  JOB_STATUS_LABELS,
  JOB_STATUS_TONES,
  jobLabel,
  jobResultMessage,
  type BotHeartbeat,
  type BotJob,
} from "@/lib/jobs";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatDuration, formatRelative } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { useHeartbeat } from "@/components/shell/bot-status";
import { useCan } from "@/components/shell/role-context";
import { uniqueChannelName } from "@/lib/realtime";

export function BotHealthCard({ initial, pending }: { initial: BotHeartbeat | null; pending: number }) {
  const { heartbeat: hb, online, now } = useHeartbeat(initial);
  const items = [
    ["状态", online ? "在线" : "离线"],
    ["账号", hb?.bot_tag ?? "—"],
    ["延迟", hb?.ws_ping != null ? `${hb.ws_ping} ms` : "—"],
    ["已运行", online && hb?.started_at ? formatDuration(now - new Date(hb.started_at).getTime()) : "—"],
    ["最后心跳", hb ? formatRelative(hb.last_seen, now) : "—"],
    ["排队中", `${pending} 个`],
  ];
  return (
    <Card className="py-4">
      <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-3 px-5">
        <Activity className={online ? "size-5 text-success" : "size-5 text-muted-foreground"} />
        {items.map(([k, v]) => (
          <div key={k}>
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="text-sm font-medium" suppressHydrationWarning>
              {v}
            </p>
          </div>
        ))}
        {hb?.version ? <p className="ml-auto text-xs text-muted-foreground">版本 {hb.version}</p> : null}
      </CardContent>
    </Card>
  );
}

function duration(job: BotJob) {
  if (!job.started_at || !job.finished_at) return null;
  return new Date(job.finished_at).getTime() - new Date(job.started_at).getTime();
}

export function JobsTable({ jobs }: { jobs: BotJob[] }) {
  const router = useRouter();
  const [viewing, setViewing] = useState<BotJob | null>(null);

  // bot_jobs 有任何变化就刷新列表
  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel(uniqueChannelName("jobs-page"))
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_jobs" }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), 400);
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return (
    <>
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-16">#</TableHead>
              <TableHead>任务</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="hidden md:table-cell">结果</TableHead>
              <TableHead className="hidden sm:table-cell">耗时</TableHead>
              <TableHead>创建</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={ListChecks} title="没有任务" description="在各页面点「同步」「立即发送」等按钮，就会在这里出现。" />
                </TableCell>
              </TableRow>
            ) : (
              jobs.map((j) => (
                <TableRow key={j.id} className="cursor-pointer" onClick={() => setViewing(j)}>
                  <TableCell className="font-mono text-xs text-muted-foreground">{j.id}</TableCell>
                  <TableCell className="font-medium">{jobLabel(j.type)}</TableCell>
                  <TableCell>
                    <StatusBadge tone={JOB_STATUS_TONES[j.status]}>{JOB_STATUS_LABELS[j.status]}</StatusBadge>
                  </TableCell>
                  <TableCell className="hidden max-w-sm truncate text-muted-foreground md:table-cell">
                    {j.status === "failed" ? <span className="text-destructive">{j.error}</span> : (jobResultMessage(j) ?? "—")}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                    {formatDuration(duration(j))}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground" suppressHydrationWarning>
                    {formatRelative(j.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
      <JobSheet job={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

function JobSheet({ job, onClose }: { job: BotJob | null; onClose: () => void }) {
  const canEdit = useCan("editor");
  const cancel = useAction(cancelJob, { onSuccess: onClose });
  const retry = useAction(retryJob, { onSuccess: onClose });

  return (
    <Sheet open={!!job} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {job ? (
          <>
            <SheetHeader>
              <SheetTitle>
                #{job.id} {jobLabel(job.type)}
              </SheetTitle>
              <SheetDescription>
                <StatusBadge tone={JOB_STATUS_TONES[job.status]}>{JOB_STATUS_LABELS[job.status]}</StatusBadge>
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4 pb-6 text-sm">
              <dl className="grid grid-cols-[6rem_1fr] gap-y-2">
                <dt className="text-muted-foreground">类型</dt>
                <dd className="font-mono">{job.type}</dd>
                <dt className="text-muted-foreground">创建</dt>
                <dd suppressHydrationWarning>{formatDateTime(job.created_at)}</dd>
                <dt className="text-muted-foreground">开始</dt>
                <dd suppressHydrationWarning>{formatDateTime(job.started_at)}</dd>
                <dt className="text-muted-foreground">结束</dt>
                <dd suppressHydrationWarning>{formatDateTime(job.finished_at)}</dd>
                <dt className="text-muted-foreground">耗时</dt>
                <dd>{formatDuration(duration(job))}</dd>
                <dt className="text-muted-foreground">尝试次数</dt>
                <dd>{job.attempts}</dd>
              </dl>
              {job.error ? (
                <div>
                  <p className="mb-1 font-medium text-destructive">错误</p>
                  <pre className="rounded-md bg-destructive/10 p-3 text-xs whitespace-pre-wrap">{job.error}</pre>
                </div>
              ) : null}
              <JsonBlock title="参数" value={job.payload} />
              {job.result ? <JsonBlock title="结果" value={job.result} /> : null}
              {canEdit ? (
                <div className="flex gap-2">
                  {job.status === "pending" ? (
                    <Button variant="outline" disabled={cancel.pending} onClick={() => void cancel.run({ id: job.id })}>
                      <X /> 取消任务
                    </Button>
                  ) : null}
                  {job.status === "failed" || job.status === "done" || job.status === "cancelled" ? (
                    <Button variant="outline" disabled={retry.pending} onClick={() => void retry.run({ id: job.id })}>
                      <RotateCcw /> 再执行一次
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div>
      <p className="mb-1 font-medium">{title}</p>
      <pre className="scrollbar-thin max-h-72 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Bot,
  MessagesSquare,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { daysUntilBirthday } from "@/lib/domain/members";
import { isBotOnline, jobLabel, JOB_STATUS_LABELS, JOB_STATUS_TONES as JOB_TONES, type BotHeartbeat, type BotJob } from "@/lib/jobs";
import { formatDuration, formatRelative } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { JobButton } from "@/components/common/job-button";
import { IconTile, type TileColor } from "@/components/common/icon-tile";
import { MiniBarChart } from "@/components/common/bar-chart";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { runSimpleJob } from "@/app/dashboard/jobs/actions";

export const metadata: Metadata = { title: "仪表盘" };
export const dynamic = "force-dynamic";

const TZ = "Asia/Kuala_Lumpur";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });

export default async function DashboardPage() {
  const supabase = await createClient();
  const since = new Date(Date.now() - 6 * 86_400_000);
  since.setHours(0, 0, 0, 0);
  const todayStart = new Date(`${dayKey(new Date())}T00:00:00+08:00`).toISOString();

  const [heartbeat, members, codesToday, codesWeek, companions, events, jobs, askMsgs, companionMsgs] =
    await Promise.all([
      supabase.from("bot_heartbeat").select("*").eq("id", 1).maybeSingle(),
      supabase.from("members").select("dob, status").eq("status", "active"),
      supabase.from("codes").select("id", { count: "exact", head: true }).gte("created_at", todayStart),
      supabase.from("codes").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString()),
      supabase.from("companion_chats").select("id", { count: "exact", head: true }).eq("enabled", true),
      supabase.from("event").select("id, title, created_at").order("created_at", { ascending: false }).limit(4),
      supabase.from("bot_jobs").select("*").order("created_at", { ascending: false }).limit(6),
      supabase.from("messages").select("created_at").eq("role", "user").gte("created_at", since.toISOString()).limit(5000),
      supabase.from("companion_messages").select("created_at").eq("role", "user").gte("created_at", since.toISOString()).limit(5000),
    ]);

  const hb = heartbeat.data as BotHeartbeat | null;
  const online = isBotOnline(hb);
  const activeMembers = members.data ?? [];
  const birthdaysThisWeek = activeMembers.filter((m) => {
    const d = daysUntilBirthday(m.dob as string | null);
    return d != null && d <= 7;
  }).length;

  // 近 7 天 AI 对话量（成员发给 bot 的消息数）
  const perDay = new Map<string, number>();
  for (let i = 6; i >= 0; i--) perDay.set(dayKey(new Date(Date.now() - i * 86_400_000)), 0);
  for (const row of [...(askMsgs.data ?? []), ...(companionMsgs.data ?? [])]) {
    const k = dayKey(new Date(row.created_at as string));
    if (perDay.has(k)) perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  const chart = [...perDay.entries()].map(([k, v]) => ({ label: k.slice(5).replace("-", "/"), hint: k, value: v }));
  const weekTotal = chart.reduce((s, d) => s + d.value, 0);

  return (
    <>
      <PageHeader
        title="仪表盘"
        description="白雲機器人的整体状况"
        actions={
          <>
            <JobButton action={runSimpleJob} input={{ type: "sync_all" }} jobType="sync_all" variant="outline">
              <RefreshCw /> 全部同步
            </JobButton>
            <Button asChild>
              <Link href="/dashboard/announcements">发公告</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Bot}
          label="Bot 状态"
          value={online ? "在线" : "离线"}
          color={online ? "green" : "red"}
          hint={
            hb
              ? online
                ? `延迟 ${hb.ws_ping ?? "—"}ms · 已运行 ${formatDuration(hb.started_at ? Date.now() - new Date(hb.started_at).getTime() : null)}`
                : `最后心跳 ${formatRelative(hb.last_seen)}`
              : "还没收到心跳"
          }
        />
        <StatCard icon={Users} color="blue" label="正常成员" value={activeMembers.length} hint={`7 天内 ${birthdaysThisWeek} 人生日`} href="/dashboard/members" />
        <StatCard icon={Ticket} color="purple" label="今日兑换码" value={codesToday.count ?? 0} hint={`近 7 天 ${codesWeek.count ?? 0} 个`} href="/dashboard/codes" />
        <StatCard icon={MessagesSquare} color="orange" label="陪聊中的频道" value={companions.count ?? 0} hint="到时间自动关闭" href="/dashboard/companion-chats" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>AI 对话量</CardTitle>
            <CardDescription>近 7 天成员发给 bot 的消息（/ask、点名回复、陪聊），共 {weekTotal} 条</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/ai/history">
                  查看记录 <ArrowRight />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <MiniBarChart data={chart} unit=" 条" ariaLabel="近 7 天每日 AI 对话量" height={140} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>最近任务</CardTitle>
            <CardDescription>后台交给 bot 执行的操作</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/jobs">
                  全部 <ArrowRight />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {(jobs.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">还没有任务</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {((jobs.data ?? []) as BotJob[]).map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                    <span className="truncate">{jobLabel(j.type)}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted-foreground" suppressHydrationWarning>
                        {formatRelative(j.created_at)}
                      </span>
                      <StatusBadge tone={JOB_TONES[j.status]}>{JOB_STATUS_LABELS[j.status]}</StatusBadge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>最新活动</CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/events">
                  全部 <ArrowRight />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {(events.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">还没有活动</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {(events.data ?? []).map((e) => (
                  <li key={String(e.id)} className="flex items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                    <span className="truncate">
                      <span className="mr-2 font-mono text-xs text-muted-foreground">#{e.id}</span>
                      {e.title}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground" suppressHydrationWarning>
                      {formatRelative(e.created_at as string)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>快捷入口</CardTitle>
          </CardHeader>
          <CardContent className="-my-1 divide-y divide-border/60 px-2">
            {[
              ["/dashboard/settings", "Bot 配置"],
              ["/dashboard/ai/prompts", "人设与提示词"],
              ["/dashboard/birthday-reminders", "生日提醒"],
              ["/dashboard/polls", "发起投票"],
              ["/dashboard/discord", "同步频道 / 身份组"],
              ["/dashboard/audit", "审计日志"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between px-3 py-2.5 text-sm transition-colors hover:bg-accent/50"
              >
                {label} <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatCard({
  icon,
  color,
  label,
  value,
  hint,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  color: TileColor;
  label: string;
  value: React.ReactNode;
  hint?: string;
  href?: string;
}) {
  const body = (
    <Card className={cn("h-full gap-3 py-4", href && "transition-colors hover:bg-accent/40")}>
      <CardContent className="space-y-3 px-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
          <IconTile icon={icon} color={color} size="md" /> {label}
        </div>
        <p className="text-3xl font-bold tracking-tight tabular-nums">{value}</p>
        {hint ? (
          <p className="text-xs text-muted-foreground" suppressHydrationWarning>
            {hint}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { pageParam, param, rangeFor, type SearchParams } from "@/lib/search-params";
import { channelLabel } from "@/lib/domain/discord";
import { cn } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { Pagination } from "@/components/common/url-controls";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClearHistoryButton, MessageList, type HistoryMessage } from "./history-client";

export const metadata: Metadata = { title: "对话记录" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const SOURCES = {
  ask: { table: "messages", label: "/ask 与点名回复" },
  companion: { table: "companion_messages", label: "陪聊" },
} as const;
type Source = keyof typeof SOURCES;

export default async function HistoryPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const source: Source = param(sp, "source") === "companion" ? "companion" : "ask";
  const page = pageParam(sp);
  const { table } = SOURCES[source];
  const supabase = await createClient();

  // 有记录的频道（取最近 5000 条去重）及各自条数
  const [recent, channels] = await Promise.all([
    supabase.from(table).select("channel_id").order("id", { ascending: false }).limit(5000),
    getChannels(),
  ]);
  const counts = new Map<string, number>();
  for (const r of recent.data ?? []) counts.set(String(r.channel_id), (counts.get(String(r.channel_id)) ?? 0) + 1);
  const channelIds = [...counts.keys()];
  const channelId = param(sp, "channel") || channelIds[0] || "";

  const [from, to] = rangeFor(page, PAGE_SIZE);
  const msgs = channelId
    ? await supabase
        .from(table)
        .select("*", { count: "exact" })
        .eq("channel_id", channelId)
        .order("id", { ascending: false })
        .range(from, to)
    : null;
  const messages = ((msgs?.data ?? []) as Record<string, unknown>[])
    .map(
      (m): HistoryMessage => ({
        id: String(m.id),
        role: String(m.role),
        user_id: String(m.user_id ?? ""),
        username: m.username ? String(m.username) : null,
        content: String(m.content ?? ""),
        created_at: String(m.created_at),
      }),
    )
    .reverse();

  const href = (s: Source, ch?: string) => `/dashboard/ai/history?source=${s}${ch ? `&channel=${ch}` : ""}`;

  return (
    <>
      <PageHeader title="对话记录" description="bot 用来当上下文的聊天记录。清空后 bot 会「忘掉」之前聊过的内容。" />
      <Tabs value={source}>
        <TabsList>
          {(Object.keys(SOURCES) as Source[]).map((s) => (
            <TabsTrigger key={s} value={s} asChild>
              <Link href={href(s)}>{SOURCES[s].label}</Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <LoadError error={recent.error ?? msgs?.error} tables={[table]} />

      {channelIds.length === 0 ? (
        <Card>
          <EmptyState icon={MessageCircle} title="还没有对话记录" />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
          <Card className="h-fit gap-0 py-2">
            <nav className="flex flex-col">
              {channelIds.map((id) => (
                <Link
                  key={id}
                  href={href(source, id)}
                  className={cn(
                    "flex items-center justify-between gap-2 px-4 py-2 text-sm transition-colors hover:bg-accent",
                    id === channelId && "bg-accent font-medium",
                  )}
                >
                  <span className="truncate">{channelLabel(id, channels)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{counts.get(id)}</span>
                </Link>
              ))}
            </nav>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{channelLabel(channelId, channels)}</CardTitle>
              <CardAction>
                <ClearHistoryButton source={source} channelId={channelId} total={msgs?.count ?? 0} />
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-4">
              <MessageList source={source} messages={messages} />
              <Pagination page={page} pageSize={PAGE_SIZE} total={msgs?.count ?? 0} />
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

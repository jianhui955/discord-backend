import type { Metadata } from "next";
import { Vote } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { formatDateTime, formatRelative } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { StatusBadge } from "@/components/common/status-badge";
import { BarList } from "@/components/common/bar-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChannelName } from "@/components/forms/discord-pickers";
import { CreatePollButton } from "./polls-client";

export const metadata: Metadata = { title: "投票" };
export const dynamic = "force-dynamic";

type PollRow = {
  message_id: string;
  channel_id: string;
  question: string;
  choices: unknown;
  votes: unknown;
  close_votes: number | null;
  end_at: string;
  ended: boolean;
};

function tally(row: PollRow) {
  const choices = Array.isArray(row.choices) ? row.choices.map(String) : [];
  const counts = Array(choices.length).fill(0) as number[];
  const votes = row.votes && typeof row.votes === "object" ? (row.votes as Record<string, unknown>) : {};
  for (const v of Object.values(votes)) {
    const i = Number(v);
    if (Number.isInteger(i) && i >= 0 && i < counts.length) counts[i]++;
  }
  return { choices, counts, voters: Object.keys(votes).length };
}

export default async function PollsPage() {
  const supabase = await createClient();
  const [{ data, error }, channels] = await Promise.all([
    supabase.from("custom_polls").select("*").order("updated_at", { ascending: false }).limit(60),
    getChannels(),
  ]);
  const polls = (data ?? []) as PollRow[];
  const now = Date.now();

  return (
    <>
      <PageHeader
        title="投票"
        description="从后台让 bot 在频道里发起投票。10 个选项以内用 Discord 原生投票（结果在 Discord 里看）；超过 10 个用按钮投票，结果显示在下面。"
        actions={<CreatePollButton channels={channels} />}
      />
      <LoadError error={error} tables={["custom_polls"]} />
      {polls.length === 0 ? (
        <Card>
          <EmptyState icon={Vote} title="还没有按钮投票" description="选项超过 10 个的投票会记录在这里" />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {polls.map((p) => {
            const { choices, counts, voters } = tally(p);
            const ended = p.ended || new Date(p.end_at).getTime() <= now;
            const ranked = choices
              .map((label, i) => ({ label, value: counts[i] }))
              .sort((a, b) => b.value - a.value);
            const shown = ranked.slice(0, 8);
            const rest = ranked.slice(8).reduce((s, d) => s + d.value, 0);
            return (
              <Card key={p.message_id}>
                <CardHeader>
                  <CardTitle className="leading-snug">{p.question}</CardTitle>
                  <CardDescription className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={ended ? "neutral" : "success"}>{ended ? "已结束" : "进行中"}</StatusBadge>
                    <ChannelName id={p.channel_id} channels={channels} />
                    <span suppressHydrationWarning>
                      · {ended ? `结束于 ${formatDateTime(p.end_at)}` : `${formatRelative(p.end_at)}结束`}
                    </span>
                    <span>· {voters} 人投票{p.close_votes ? ` / 满 ${p.close_votes} 人关闭` : ""}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <BarList
                    data={rest > 0 ? [...shown, { label: `其他 ${ranked.length - 8} 个选项`, value: rest }] : shown}
                    total={voters}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

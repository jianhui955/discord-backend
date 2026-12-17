"use client";

import { useMemo, useState } from "react";
import { CalendarDays, CalendarPlus, Pencil, Repeat2, Search, Trophy, Users } from "lucide-react";
import { deleteEvent, publishEvent, repostEvent, updateEvent } from "./actions";
import {
  SPEEDRUN_TIERS,
  eventSignupCount,
  type EventGuild,
  type GameRole,
  type GuildEvent,
} from "@/lib/domain/events";
import { SENDABLE_CHANNEL_TYPES, type Channel } from "@/lib/domain/discord";
import { formatDateTime } from "@/lib/format";
import { watchJob } from "@/lib/job-watch";
import type { ActionResult } from "@/lib/actions/types";
import type { EnqueuedJob } from "@/lib/jobs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { StatusBadge } from "@/components/common/status-badge";
import { Field } from "@/components/forms/action-form";
import { ChannelName, ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

/** 建任务后自动跟踪进度 */
function withWatch(action: (fd: FormData) => Promise<ActionResult<EnqueuedJob>>, type: string) {
  return async (fd: FormData) => {
    const r = await action(fd);
    if (r.ok && r.data) watchJob(r.data.jobId, type);
    return r;
  };
}

export function EventsManager({
  events,
  channels,
  gameRoles,
  repostChannelId,
}: {
  events: GuildEvent[];
  channels: Channel[];
  gameRoles: GameRole[];
  repostChannelId: string;
}) {
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<GuildEvent | null>(null);
  const [editing, setEditing] = useState<GuildEvent | null>(null);
  const [reposting, setReposting] = useState<GuildEvent | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) =>
      [e.id, e.title, e.content, ...e.guilds.map((g) => g.date)].join(" ").toLowerCase().includes(q),
    );
  }, [events, query]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">共 {events.length} 个活动</p>
        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索标题、内容、日期…" className="pl-8" />
        </div>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-16">ID</TableHead>
              <TableHead>活动</TableHead>
              <TableHead>日期</TableHead>
              <TableHead>报名</TableHead>
              <TableHead className="hidden md:table-cell">频道</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={CalendarDays} title={events.length ? "没有匹配的活动" : "还没有活动"} />
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((e) => {
                const g = e.guilds[0];
                return (
                  <TableRow key={e.id} className="cursor-pointer" onClick={() => setViewing(e)}>
                    <TableCell className="font-mono text-xs text-muted-foreground">#{e.id}</TableCell>
                    <TableCell className="max-w-xs">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium">{e.title}</p>
                        {e.speedrun ? (
                          <StatusBadge tone="warning" dot={false}>
                            竞速
                          </StatusBadge>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{e.content}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {g ? (
                        <>
                          {g.date}
                          {g.time && g.time !== "-" ? <span className="text-muted-foreground"> · {g.time}</span> : null}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="size-3.5 text-muted-foreground" />
                        {eventSignupCount(e.guilds)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden max-w-40 truncate md:table-cell">
                      <ChannelName id={e.channel_id} channels={channels} />
                    </TableCell>
                    <TableCell onClick={(ev) => ev.stopPropagation()}>
                      <RowActions
                        items={[
                          { label: "编辑文字", icon: Pencil, onSelect: () => setEditing(e) },
                          { label: "重发到 Discord", icon: Repeat2, onSelect: () => setReposting(e) },
                        ]}
                        remove={{
                          action: deleteEvent,
                          input: { id: e.id, title: e.title },
                          title: `删除活动 #${e.id}「${e.title}」？`,
                          description: "会删除活动和所有报名记录。Discord 上已经发出去的消息不会被删除。",
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <EventSheet event={viewing} gameRoles={gameRoles} channels={channels} onClose={() => setViewing(null)} />

      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`编辑活动 #${editing?.id ?? ""}`}
        description="只改数据库里的文字。要让 Discord 上也更新，保存后再「重发」。"
        action={updateEvent}
        size="lg"
      >
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <Field label="标题" name="title" required>
          <Input id="title" name="title" defaultValue={editing?.title} required />
        </Field>
        <Field label="内容" name="content" required>
          <Textarea id="content" name="content" rows={8} defaultValue={editing?.content} required />
        </Field>
      </FormDialog>

      <FormDialog
        open={!!reposting}
        onOpenChange={(o) => !o && setReposting(null)}
        title={`重发活动 #${reposting?.id ?? ""}`}
        description="bot 会用最新的文字和报名名单，重新发一条带报名按钮的消息。"
        action={withWatch(repostEvent, "repost_event")}
        submitLabel="重发"
        success={false}
      >
        <input type="hidden" name="event_id" value={reposting?.id ?? ""} />
        <Field label="发到哪个频道" name="channel_id" required>
          <ChannelPicker
            channels={channels}
            name="channel_id"
            defaultValue={repostChannelId || reposting?.channel_id || ""}
            types={SENDABLE_CHANNEL_TYPES}
            allowEmpty={false}
          />
        </Field>
      </FormDialog>
    </div>
  );
}

function EventSheet({
  event,
  gameRoles,
  channels,
  onClose,
}: {
  event: GuildEvent | null;
  gameRoles: GameRole[];
  channels: Channel[];
  onClose: () => void;
}) {
  return (
    <Sheet open={!!event} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {event ? (
          <>
            <SheetHeader>
              <SheetTitle>
                #{event.id} {event.title}
              </SheetTitle>
              <SheetDescription suppressHydrationWarning>
                创建于 {formatDateTime(event.created_at)} · <ChannelName id={event.channel_id} channels={channels} />
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-6 px-4 pb-6">
              <p className="rounded-md bg-muted/50 p-3 text-sm whitespace-pre-wrap">{event.content || "—"}</p>
              {event.guilds.length === 0 ? (
                <p className="text-sm text-muted-foreground">没有场次记录</p>
              ) : (
                event.guilds.map((g) => <GuildDetail key={g.id} guild={g} gameRoles={gameRoles} />)
              )}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function GuildDetail({ guild, gameRoles }: { guild: EventGuild; gameRoles: GameRole[] }) {
  const groups = useMemo(() => {
    const map = new Map<number | null, EventGuild["member"]>();
    for (const m of guild.member) map.set(m.game_role_id, [...(map.get(m.game_role_id) ?? []), m]);
    return [...map.entries()];
  }, [guild.member]);
  const roleById = new Map(gameRoles.map((r) => [r.id, r]));
  const people = new Set(guild.member.map((m) => m.user_id)).size;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">场次 #{guild.id}</span>
        <span className="text-muted-foreground">
          {guild.date}
          {guild.time && guild.time !== "-" ? ` · ${guild.time}` : ""}
        </span>
        <StatusBadge tone={guild.reminded ? "neutral" : "warning"}>{guild.reminded ? "已提醒" : "未提醒"}</StatusBadge>
        <span className="ml-auto text-muted-foreground">{people} 人报名</span>
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">暂无报名</p>
      ) : (
        <div className="space-y-2">
          {groups.map(([roleId, members]) => {
            const role = roleId != null ? roleById.get(roleId) : undefined;
            return (
              <div key={String(roleId)} className="rounded-md border p-2.5">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  {role ? `${role.icon ?? ""} ${role.name}` : "未选职业"} · {members.length}
                </p>
                <div className="flex flex-wrap gap-1">
                  {members.map((m, i) => (
                    <Badge key={`${m.user_id}-${i}`} variant="secondary" className="font-normal">
                      {m.username || m.user_id}
                    </Badge>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {guild.speedrun.length ? (
        <div className="rounded-md border p-2.5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Trophy className="size-3.5" /> 竞速榜
          </p>
          <div className="space-y-1.5">
            {SPEEDRUN_TIERS.map((tier) => {
              const list = guild.speedrun.filter((e) => e.tier === tier.key);
              if (!list.length) return null;
              return (
                <div key={tier.key} className="flex flex-wrap items-center gap-1 text-sm">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground">{tier.label}</span>
                  {list.map((e) => (
                    <Badge key={e.user_id} variant="outline" className="font-normal">
                      {e.username}
                    </Badge>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function PublishEventButton({ channels, defaultChannelId }: { channels: Channel[]; defaultChannelId: string }) {
  const canEdit = useCan("editor");
  if (!canEdit) return null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <FormDialog
      trigger={
        <Button>
          <CalendarPlus /> 发布活动
        </Button>
      }
      title="发布新活动"
      description="bot 会发一条带职业报名按钮的活动消息，和 /create-event 一样。"
      action={withWatch(publishEvent, "publish_event")}
      submitLabel="发布"
      success={false}
      size="lg"
    >
      <Field label="标题" name="title" required>
        <Input id="title" name="title" required maxLength={256} />
      </Field>
      <Field label="内容" name="content" required>
        <Textarea id="content" name="content" rows={6} required maxLength={4096} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="日期" name="date" required>
          <Input id="date" name="date" type="date" defaultValue={today} required />
        </Field>
        <Field label="结束日期" name="end_date" hint="多天活动才填">
          <Input id="end_date" name="end_date" type="date" />
        </Field>
        <Field label="时间" name="time" hint="不填 = 不限时间">
          <Input id="time" name="time" type="time" />
        </Field>
      </div>
      <Field label="发布频道" name="channel_id" required>
        <ChannelPicker
          channels={channels}
          name="channel_id"
          defaultValue={defaultChannelId}
          types={SENDABLE_CHANNEL_TYPES}
          allowEmpty={false}
        />
      </Field>
      <div className="flex items-center gap-2">
        <Checkbox id="speedrun" name="speedrun" value="true" />
        <Label htmlFor="speedrun" className="font-normal">
          竞速活动（显示上榜按钮）
        </Label>
      </div>
    </FormDialog>
  );
}

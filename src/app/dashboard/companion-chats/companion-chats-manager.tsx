"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History, MessagesSquare, Pencil, Plus, Timer } from "lucide-react";
import { deleteCompanionChat, toggleCompanionChat, upsertCompanionChat } from "./actions";
import type { CompanionChat } from "@/lib/domain/companion";
import type { Channel } from "@/lib/domain/discord";
import { formatMinutes } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { StatusBadge } from "@/components/common/status-badge";
import { Field } from "@/components/forms/action-form";
import { ChannelName, ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

/** 剩余时间，每 30 秒刷新 */
function Countdown({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 60_000));
  return <span suppressHydrationWarning>{left > 0 ? `剩 ${formatMinutes(left)}` : "即将关闭"}</span>;
}

export function CompanionChatsManager({ chats, channels }: { chats: CompanionChat[]; channels: Channel[] }) {
  const canEdit = useCan("editor");
  const [editing, setEditing] = useState<CompanionChat | null | undefined>(undefined);
  const toggle = useAction(toggleCompanionChat);
  const used = new Set(chats.map((c) => c.channel_id));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {chats.length} 个频道，{chats.filter((c) => c.enabled).length} 个正在陪聊
        </p>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/ai/history?source=companion">
              <History /> 陪聊记录
            </Link>
          </Button>
          {canEdit ? (
            <Button onClick={() => setEditing(null)}>
              <Plus /> 新增频道
            </Button>
          ) : null}
        </div>
      </div>

      {chats.length === 0 ? (
        <Card>
          <EmptyState icon={MessagesSquare} title="还没有陪聊频道" />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {chats.map((c) => (
            <Card key={c.id} className={cn("gap-3", c.enabled && "border-primary/40 ring-1 ring-primary/20")}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      <ChannelName id={c.channel_id} channels={channels} />
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>回复率 {c.reply_rate}%</span>
                      <span>·</span>
                      <span>持续 {formatMinutes(c.duration_minutes)}</span>
                    </p>
                  </div>
                  <Switch
                    checked={c.enabled}
                    disabled={!canEdit || toggle.pending}
                    onCheckedChange={(v) => void toggle.run({ id: c.id, enabled: v })}
                    aria-label="开关陪聊"
                  />
                </div>
                <p className="line-clamp-4 text-sm text-muted-foreground">{c.prompt}</p>
                <div className="flex items-center justify-between border-t pt-3">
                  {c.enabled && c.expires_at ? (
                    <StatusBadge tone="success">
                      <Timer className="size-3" />
                      <Countdown expiresAt={c.expires_at} />
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">已关闭</StatusBadge>
                  )}
                  <RowActions
                    items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(c) }]}
                    remove={{ action: deleteCompanionChat, input: { id: c.id }, title: "删除这个频道的陪聊设置？" }}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FormDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? "编辑陪聊" : "新增陪聊频道"}
        action={upsertCompanionChat}
        size="lg"
      >
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <Field label="频道" name="channel_id" required hint="每个频道只能有一条设置">
          {editing ? <input type="hidden" name="channel_id" value={editing.channel_id} /> : null}
          <ChannelPicker
            channels={channels.filter((ch) => ch.channel_id === editing?.channel_id || !used.has(ch.channel_id))}
            name={editing ? undefined : "channel_id"}
            defaultValue={editing?.channel_id ?? ""}
            types={["GuildText", "GuildVoice"]}
            disabled={!!editing}
            allowEmpty={false}
          />
        </Field>
        <Field label="人设提示词" name="prompt" required hint="bot 在这个频道怎么聊：身份、语气、话题、禁忌…">
          <Textarea id="prompt" name="prompt" rows={7} defaultValue={editing?.prompt ?? ""} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="回复率（%）" name="reply_rate" required hint="每条消息 bot 接话的概率">
            <Input id="reply_rate" name="reply_rate" type="number" min={0} max={100} step="any" defaultValue={editing?.reply_rate ?? 100} />
          </Field>
          <Field label="持续时间（分钟）" name="duration_minutes" required hint="开启后多久自动关闭">
            <Input id="duration_minutes" name="duration_minutes" type="number" min={1} step={1} defaultValue={editing?.duration_minutes ?? 60} />
          </Field>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="enabled" name="enabled" value="true" defaultChecked={editing?.enabled ?? false} />
          <Label htmlFor="enabled" className="font-normal">
            保存后立即开启
          </Label>
        </div>
      </FormDialog>
    </div>
  );
}

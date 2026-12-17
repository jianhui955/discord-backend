"use client";

import { useState } from "react";
import { CalendarClock, Megaphone, Pencil, Plus, Send } from "lucide-react";
import {
  deleteAnnouncement,
  sendAnnouncementNow,
  sendMessageNow,
  toggleAnnouncement,
  upsertAnnouncement,
} from "./actions";
import {
  WEEKDAY_OPTIONS,
  formatWeekdays,
  nextRunLabel,
  type Announcement,
  type Weekday,
} from "@/lib/domain/announcements";
import type { Channel, Sticker } from "@/lib/domain/discord";
import { SENDABLE_CHANNEL_TYPES } from "@/lib/domain/discord";
import { useAction } from "@/hooks/use-action";
import { watchJob } from "@/lib/job-watch";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { StatusBadge } from "@/components/common/status-badge";
import { Field } from "@/components/forms/action-form";
import { MessageEditor } from "@/components/forms/message-editor";
import { ChannelName, ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

const VARIABLES = [{ token: "{{role_id}}", label: "@成员身份组" }];

export function AnnouncementsManager({
  announcements,
  channels,
  stickers,
}: {
  announcements: Announcement[];
  channels: Channel[];
  stickers: Sticker[];
}) {
  const canEdit = useCan("editor");
  const [editing, setEditing] = useState<Announcement | null | undefined>(undefined);
  const toggle = useAction(toggleAnnouncement);
  const sendNow = useAction(sendAnnouncementNow, {
    success: false,
    onSuccess: (r) => r.data && watchJob(r.data.jobId, "send_announcement"),
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          共 {announcements.length} 条，启用 {announcements.filter((a) => a.status).length} 条
        </p>
        {canEdit ? (
          <Button onClick={() => setEditing(null)}>
            <Plus /> 新增公告
          </Button>
        ) : null}
      </div>

      {announcements.length === 0 ? (
        <Card>
          <EmptyState icon={Megaphone} title="还没有定时公告" />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {announcements.map((a) => {
            const next = nextRunLabel(a);
            return (
              <Card key={a.id} className={cn("gap-3", !a.status && "opacity-60")}>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge tone="info" dot={false}>
                      <CalendarClock className="size-3" />
                      {formatWeekdays(a.date)} · {a.time}
                    </StatusBadge>
                    <span className="text-muted-foreground">
                      <ChannelName id={a.channel_id} channels={channels} />
                    </span>
                    {next ? <span className="ml-auto text-muted-foreground" suppressHydrationWarning>下次：{next}</span> : null}
                  </div>
                  <p className="line-clamp-6 text-sm whitespace-pre-wrap">{a.content}</p>
                  <div className="flex items-center justify-between border-t pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={a.status}
                        disabled={!canEdit || toggle.pending}
                        onCheckedChange={(v) => void toggle.run({ id: a.id, status: v })}
                        aria-label="启用公告"
                      />
                      <span className="text-xs text-muted-foreground">{a.status ? "启用中" : "已暂停"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {canEdit ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={sendNow.pending}
                          onClick={() => void sendNow.run({ id: a.id })}
                        >
                          <Send /> 立即发送
                        </Button>
                      ) : null}
                      <RowActions
                        items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(a) }]}
                        remove={{ action: deleteAnnouncement, input: { id: a.id }, title: "删除这条公告？" }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AnnouncementDialog
        announcement={editing}
        channels={channels}
        stickers={stickers}
        onClose={() => setEditing(undefined)}
      />
    </div>
  );
}

function AnnouncementDialog({
  announcement,
  channels,
  stickers,
  onClose,
}: {
  announcement: Announcement | null | undefined;
  channels: Channel[];
  stickers: Sticker[];
  onClose: () => void;
}) {
  const [days, setDays] = useState<Weekday[]>([]);
  const [lastOpened, setLastOpened] = useState<Announcement | null | undefined>(undefined);
  // 每次打开时用这条公告的周几重置
  if (announcement !== lastOpened) {
    setLastOpened(announcement);
    setDays(announcement?.date ?? [1, 2, 3, 4, 5]);
  }

  return (
    <FormDialog
      open={announcement !== undefined}
      onOpenChange={(o) => !o && onClose()}
      title={announcement ? "编辑公告" : "新增公告"}
      action={upsertAnnouncement}
      size="lg"
    >
      {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}
      <input type="hidden" name="status" value={String(announcement?.status ?? true)} />
      {days.map((d) => (
        <input key={d} type="hidden" name="date[]" value={d} />
      ))}

      <Field label="公告内容" name="content" required hint="{{role_id}} 会替换成 @成员身份组（在「Bot 配置」里设置是哪个身份组）">
        <MessageEditor
          name="content"
          defaultValue={announcement?.content ?? ""}
          stickers={stickers}
          variables={VARIABLES}
          rows={6}
          required
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="投放频道" name="channel_id" required>
          <ChannelPicker
            channels={channels}
            name="channel_id"
            defaultValue={announcement?.channel_id ?? ""}
            types={SENDABLE_CHANNEL_TYPES}
            allowEmpty={false}
          />
        </Field>
        <Field label="发送时间（马来西亚时间）" name="time" required>
          <Input id="time" name="time" type="time" defaultValue={announcement?.time ?? "10:00"} required />
        </Field>
      </div>

      <Field label="每周哪几天发" name="date" required>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAY_OPTIONS.map((opt) => {
            const on = days.includes(opt.value);
            return (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={on ? "default" : "outline"}
                onClick={() =>
                  setDays((prev) =>
                    on ? prev.filter((d) => d !== opt.value) : [...prev, opt.value].sort((a, b) => a - b),
                  )
                }
              >
                {opt.label}
              </Button>
            );
          })}
          <Button type="button" size="sm" variant="ghost" onClick={() => setDays([1, 2, 3, 4, 5, 6, 7])}>
            每天
          </Button>
        </div>
      </Field>
    </FormDialog>
  );
}

/** 页面右上角：马上发一条消息（不保存为定时公告） */
export function SendMessageButton({ channels, stickers }: { channels: Channel[]; stickers: Sticker[] }) {
  const canEdit = useCan("editor");
  const [open, setOpen] = useState(false);
  if (!canEdit) return null;

  return (
    <FormDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline">
          <Send /> 发一条消息
        </Button>
      }
      title="让 bot 发一条消息"
      description="马上发送一次，不会保存为定时公告。"
      action={async (fd: FormData) => {
        const r = await sendMessageNow(fd);
        if (r.ok && r.data) watchJob(r.data.jobId, "send_message");
        return r;
      }}
      submitLabel="发送"
      success={false}
      size="lg"
    >
      <Field label="频道" name="channel_id" required>
        <ChannelPicker channels={channels} name="channel_id" types={SENDABLE_CHANNEL_TYPES} allowEmpty={false} />
      </Field>
      <Field label="内容" name="content" required>
        <MessageEditor name="content" stickers={stickers} variables={VARIABLES} rows={6} required />
      </Field>
      <div className="flex items-center gap-2">
        <Checkbox id="mention_member_role" name="mention_member_role" value="true" />
        <Label htmlFor="mention_member_role" className="font-normal">
          允许 {"{{role_id}}"} 真的 tag 到成员身份组（会通知所有人）
        </Label>
      </div>
    </FormDialog>
  );
}

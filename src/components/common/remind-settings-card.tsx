"use client";

import { useState } from "react";
import { Clock, Plus, X } from "lucide-react";
import { updateEventRemind } from "@/lib/actions/event-remind";
import { useAction } from "@/hooks/use-action";
import type { Channel } from "@/lib/domain/discord";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

type EventCode = "BIRTHDAY" | "CODES";

/** event_remind：开关 + 投放频道 + 每天的触发时间（马来西亚时间） */
export function RemindSettingsCard({
  eventCode,
  title,
  description,
  enabled,
  channelId,
  times,
  channels,
  children,
}: {
  eventCode: EventCode;
  title: string;
  description: React.ReactNode;
  enabled: boolean;
  channelId: string;
  times: string[];
  channels: Channel[];
  children?: React.ReactNode;
}) {
  const canEdit = useCan("editor");
  const { run, pending } = useAction(updateEventRemind);
  const [draftTime, setDraftTime] = useState("");

  function saveTimes(next: string[]) {
    const sorted = [...new Set(next)].sort();
    void run({ event_code: eventCode, remind_time: sorted.join(",") });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <div className="flex items-center gap-2">
            <Label htmlFor={`${eventCode}-switch`} className="text-sm text-muted-foreground">
              {enabled ? "已开启" : "已关闭"}
            </Label>
            <Switch
              id={`${eventCode}-switch`}
              checked={enabled}
              disabled={!canEdit || pending}
              onCheckedChange={(v) => void run({ event_code: eventCode, remind: v })}
            />
          </div>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>投放频道</Label>
          <ChannelPicker
            channels={channels}
            defaultValue={channelId}
            types={["GuildText", "GuildAnnouncement"]}
            disabled={!canEdit}
            onChange={(id) => void run({ event_code: eventCode, channel_id: id })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>每天触发时间（马来西亚时间）</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            {times.length === 0 ? <span className="text-sm text-muted-foreground">未设置</span> : null}
            {times.map((t) => (
              <Badge key={t} variant="secondary" className="gap-1 pr-1 font-mono">
                <Clock className="size-3" />
                {t}
                {canEdit ? (
                  <button
                    type="button"
                    className="rounded-sm p-0.5 hover:bg-background/60"
                    onClick={() => saveTimes(times.filter((x) => x !== t))}
                    aria-label={`删除 ${t}`}
                  >
                    <X className="size-3" />
                  </button>
                ) : null}
              </Badge>
            ))}
          </div>
          {canEdit ? (
            <form
              className="flex gap-2 pt-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draftTime) return;
                saveTimes([...times, draftTime]);
                setDraftTime("");
              }}
            >
              <Input type="time" value={draftTime} onChange={(e) => setDraftTime(e.target.value)} className="w-32" />
              <Button type="submit" variant="outline" size="sm" className="h-9" disabled={!draftTime || pending}>
                <Plus /> 添加
              </Button>
            </form>
          ) : null}
        </div>
        {children ? <div className="md:col-span-2">{children}</div> : null}
      </CardContent>
    </Card>
  );
}

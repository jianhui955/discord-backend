"use client";

import { useMemo, useState } from "react";
import { MessageSquareText, Pencil, Plus, Search } from "lucide-react";
import { deleteKeywordTrigger, toggleKeywordTrigger, upsertKeywordTrigger } from "./actions";
import type { KeywordTrigger } from "@/lib/domain/keyword-triggers";
import type { Channel } from "@/lib/domain/discord";
import { useAction } from "@/hooks/use-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { Field } from "@/components/forms/action-form";
import { ChannelMultiPicker, ChannelName } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

export function KeywordTriggersManager({
  triggers,
  channels,
}: {
  triggers: KeywordTrigger[];
  channels: Channel[];
}) {
  const canEdit = useCan("editor");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<KeywordTrigger | null | undefined>(undefined);
  const toggle = useAction(toggleKeywordTrigger);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? triggers.filter((t) => t.keyword.toLowerCase().includes(q) || t.personality.toLowerCase().includes(q))
      : triggers;
  }, [triggers, query]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索关键字或性格…" className="pl-8" />
        </div>
        {canEdit ? (
          <Button onClick={() => setEditing(null)}>
            <Plus /> 新增规则
          </Button>
        ) : null}
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>关键字</TableHead>
              <TableHead className="hidden lg:table-cell">回复性格</TableHead>
              <TableHead>频道</TableHead>
              <TableHead className="w-36">触发概率</TableHead>
              <TableHead className="w-16">启用</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={MessageSquareText} title={triggers.length ? "没有匹配的规则" : "还没有规则"} />
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={String(t.id)} className={t.status ? "" : "opacity-60"}>
                  <TableCell className="font-medium">{t.keyword}</TableCell>
                  <TableCell className="hidden max-w-sm truncate text-muted-foreground lg:table-cell">{t.personality}</TableCell>
                  <TableCell className="max-w-52">
                    <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
                      {t.channel_ids.slice(0, 2).map((id) => (
                        <ChannelName key={id} id={id} channels={channels} />
                      ))}
                      {t.channel_ids.length > 2 ? (
                        <span className="text-muted-foreground">+{t.channel_ids.length - 2}</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={t.percentage} className="h-1.5 w-16" />
                      <span className="text-xs tabular-nums">{t.percentage}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={t.status === 1}
                      disabled={!canEdit || toggle.pending}
                      onCheckedChange={(v) => void toggle.run({ id: String(t.id), status: v ? 1 : 0 })}
                      aria-label={`启用 ${t.keyword}`}
                    />
                  </TableCell>
                  <TableCell>
                    <RowActions
                      items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(t) }]}
                      remove={{
                        action: deleteKeywordTrigger,
                        input: { id: String(t.id), keyword: t.keyword },
                        title: `删除规则「${t.keyword}」？`,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <FormDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? `编辑规则「${editing.keyword}」` : "新增规则"}
        action={upsertKeywordTrigger}
        size="lg"
      >
        {editing ? <input type="hidden" name="id" value={String(editing.id)} /> : null}
        <input type="hidden" name="status" value={String(editing?.status ?? 1)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="触发关键字" name="keyword" required hint="消息里包含这个词就可能触发">
            <Input id="keyword" name="keyword" defaultValue={editing?.keyword ?? ""} placeholder="例如：晚安" required />
          </Field>
          <Field label="触发概率（%）" name="percentage" required hint="0–100；100 = 每次都回">
            <Input
              id="percentage"
              name="percentage"
              type="number"
              min={0}
              max={100}
              step="any"
              defaultValue={editing?.percentage ?? 30}
              required
            />
          </Field>
        </div>
        <Field label="生效频道" name="channel_ids" required hint="文字或语音频道都可以；语音频道会念出来（需开启语音 TTS）">
          <ChannelMultiPicker
            channels={channels}
            name="channel_ids[]"
            defaultValue={editing?.channel_ids ?? []}
            types={["GuildText", "GuildVoice", "GuildAnnouncement"]}
          />
        </Field>
        <Field label="回复性格" name="personality" required hint="AI 回复时用的人设和语气">
          <Textarea
            id="personality"
            name="personality"
            rows={5}
            defaultValue={editing?.personality ?? ""}
            placeholder="你是一个温柔、体贴的朋友……"
            required
          />
        </Field>
      </FormDialog>
    </div>
  );
}

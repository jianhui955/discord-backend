"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { deleteConversation, upsertConversation } from "./actions";
import type { Channel } from "@/lib/domain/discord";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { Field } from "@/components/forms/action-form";
import { ChannelName, ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

export type ConversationRow = { channel_id: string; system_prompt: string | null; max_history: number | null };

export function ConversationsManager({ rows, channels }: { rows: ConversationRow[]; channels: Channel[] }) {
  const canEdit = useCan("editor");
  const [editing, setEditing] = useState<ConversationRow | null | undefined>(undefined);
  const used = new Set(rows.map((r) => r.channel_id));

  return (
    <Card>
      <CardHeader>
        <CardTitle>频道单独设置（/ask）</CardTitle>
        <CardDescription>
          某个频道想要不同的人设或更长的上下文时在这里加。没有设置的频道使用全局人设、记住最近 40 条。
        </CardDescription>
        {canEdit ? (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              <Plus /> 添加频道
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">所有频道都在用全局设置。</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>频道</TableHead>
                <TableHead>人设</TableHead>
                <TableHead className="w-24">上下文</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.channel_id}>
                  <TableCell className="whitespace-nowrap">
                    <ChannelName id={r.channel_id} channels={channels} />
                  </TableCell>
                  <TableCell className="max-w-md truncate text-muted-foreground">
                    {r.system_prompt?.trim() || <span className="italic">全局人设</span>}
                  </TableCell>
                  <TableCell className="tabular-nums">{r.max_history ?? 40} 条</TableCell>
                  <TableCell>
                    <RowActions
                      items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(r) }]}
                      remove={{
                        action: deleteConversation,
                        input: { channel_id: r.channel_id },
                        title: "删除这个频道的单独设置？",
                        description: "删除后改用全局人设，对话记录不受影响。",
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <FormDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? "编辑频道设置" : "添加频道设置"}
        action={upsertConversation}
        size="lg"
      >
        <Field label="频道" name="channel_id" required>
          {editing ? <input type="hidden" name="channel_id" value={editing.channel_id} /> : null}
          <ChannelPicker
            channels={channels.filter((c) => c.channel_id === editing?.channel_id || !used.has(c.channel_id))}
            name={editing ? undefined : "channel_id"}
            defaultValue={editing?.channel_id ?? ""}
            disabled={!!editing}
            allowEmpty={false}
          />
        </Field>
        <Field label="人设提示词" name="system_prompt" hint="留空 = 使用全局人设">
          <Textarea
            id="system_prompt"
            name="system_prompt"
            rows={10}
            defaultValue={editing?.system_prompt ?? ""}
            className="font-mono text-[13px]"
          />
        </Field>
        <Field label="记住最近几条消息" name="max_history" hint="越多越连贯，但更慢、更贵。默认 40">
          <Input id="max_history" name="max_history" type="number" min={1} max={200} defaultValue={editing?.max_history ?? 40} className="w-32" />
        </Field>
      </FormDialog>
    </Card>
  );
}

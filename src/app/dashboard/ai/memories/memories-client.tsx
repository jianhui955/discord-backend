"use client";

import { useState } from "react";
import Link from "next/link";
import { Brain, Pencil, Trash2 } from "lucide-react";
import { clearUserMemories, deleteMemory, updateMemory } from "./actions";
import { formatRelative } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { ConfirmButton } from "@/components/common/confirm-button";
import { Field } from "@/components/forms/action-form";
import { useCan } from "@/components/shell/role-context";

export type MemoryRow = {
  id: number;
  user_id: string;
  speaker_id: string | null;
  guild_id: string | null;
  content: string;
  updated_at: string;
};

export function MemoriesTable({
  rows,
  names,
  filteredUser,
}: {
  rows: MemoryRow[];
  names: Record<string, string>;
  filteredUser: string;
}) {
  const canEdit = useCan("editor");
  const [editing, setEditing] = useState<MemoryRow | null>(null);
  const name = (id: string | null) => (id ? (names[id] ?? id) : "—");

  return (
    <>
      {filteredUser ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-4 py-2.5 text-sm">
          <span>
            只看 <span className="font-medium">{name(filteredUser)}</span> 的记忆 ·{" "}
            <Link href="/dashboard/ai/memories" className="text-primary hover:underline">
              看全部
            </Link>
          </span>
          {canEdit && rows.length ? (
            <ConfirmButton
              action={clearUserMemories}
              input={{ user_id: filteredUser }}
              title={`删除 ${name(filteredUser)} 的全部记忆？`}
              description="白云会彻底忘掉关于这个人的所有事情。"
              confirmLabel="全部删除"
              variant="outline"
              size="sm"
            >
              <Trash2 /> 全部忘掉
            </ConfirmButton>
          ) : null}
        </div>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-40">关于</TableHead>
              <TableHead>记忆</TableHead>
              <TableHead className="hidden w-32 md:table-cell">来源</TableHead>
              <TableHead className="w-28">更新</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState icon={Brain} title="没有记忆" />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <Link href={`/dashboard/ai/memories?user=${r.user_id}`} className="hover:underline">
                      {name(r.user_id)}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-normal">{r.content}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {r.speaker_id && r.speaker_id !== r.user_id ? `${name(r.speaker_id)} 说的` : "本人"}
                  </TableCell>
                  <TableCell className="text-muted-foreground" suppressHydrationWarning>
                    {formatRelative(r.updated_at)}
                  </TableCell>
                  <TableCell>
                    <RowActions
                      items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(r) }]}
                      remove={{ action: deleteMemory, input: { id: String(r.id) }, title: "删除这条记忆？" }}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`编辑关于 ${name(editing?.user_id ?? null)} 的记忆`}
        action={updateMemory}
      >
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <Field label="内容" name="content" required>
          <Textarea id="content" name="content" rows={4} defaultValue={editing?.content} required />
        </Field>
      </FormDialog>
    </>
  );
}

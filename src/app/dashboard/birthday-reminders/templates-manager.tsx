"use client";

import { useState } from "react";
import { MessageSquareHeart, Pencil, Plus } from "lucide-react";
import { deleteTemplate, toggleTemplate, upsertTemplate } from "./actions";
import type { BirthdayReminderTemplate } from "@/lib/domain/reminders";
import type { Sticker } from "@/lib/domain/discord";
import { formatDateTime } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { EmptyState, SectionHeader } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { Field } from "@/components/forms/action-form";
import { MessageEditor } from "@/components/forms/message-editor";
import { useCan } from "@/components/shell/role-context";

const VARIABLES = [
  { token: "{{username}}", label: "@成员" },
  { token: "{{dob}}", label: "生日" },
  { token: "{{discord_id}}", label: "ID" },
];

/** 预览：把变量换成示例值 */
function preview(content: string) {
  return content
    .replaceAll("{{username}}", "@小明")
    .replaceAll("{{dob}}", "3月14日")
    .replaceAll("{{discord_id}}", "123456789012345678");
}

export function TemplatesManager({
  templates,
  stickers,
}: {
  templates: BirthdayReminderTemplate[];
  stickers: Sticker[];
}) {
  const canEdit = useCan("editor");
  const [editing, setEditing] = useState<BirthdayReminderTemplate | null | undefined>(undefined);
  const toggle = useAction(toggleTemplate);
  const active = templates.filter((t) => t.status).length;

  return (
    <div className="space-y-3">
      <SectionHeader
        title="祝福模板"
        description={`共 ${templates.length} 个，启用 ${active} 个。每位寿星随机用一个启用中的模板。`}
        actions={
          canEdit ? (
            <Button onClick={() => setEditing(null)}>
              <Plus /> 新增模板
            </Button>
          ) : null
        }
      />

      {templates.length === 0 ? (
        <Card>
          <EmptyState icon={MessageSquareHeart} title="还没有模板" description="没有启用中的模板时，生日提醒不会发送。" />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {templates.map((t) => (
            <Card key={t.id} className={t.status ? "" : "opacity-60"}>
              <CardContent className="space-y-3">
                <p className="text-sm whitespace-pre-wrap">{preview(t.content)}</p>
                <div className="flex items-center justify-between border-t pt-3">
                  <span className="text-xs text-muted-foreground" suppressHydrationWarning>
                    {formatDateTime(t.created_at)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Switch
                      checked={t.status}
                      disabled={!canEdit || toggle.pending}
                      onCheckedChange={(v) => void toggle.run({ id: t.id, status: v })}
                      aria-label="启用模板"
                    />
                    <RowActions
                      items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(t) }]}
                      remove={{ action: deleteTemplate, input: { id: t.id }, title: "删除这个模板？" }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FormDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? "编辑模板" : "新增模板"}
        description="{{username}} 会变成 @寿星，{{dob}} 会变成「3月14日」这样的日期。"
        action={upsertTemplate}
        size="lg"
      >
        {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
        <input type="hidden" name="status" value={String(editing?.status ?? true)} />
        <Field label="模板内容" name="content" required>
          <MessageEditor
            name="content"
            defaultValue={editing?.content ?? ""}
            stickers={stickers}
            variables={VARIABLES}
            placeholder="🎂 {{username}} 生日快乐！今天是 {{dob}}，祝你……"
            required
          />
        </Field>
      </FormDialog>
    </div>
  );
}

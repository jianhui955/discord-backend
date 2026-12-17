"use client";

import { Upload } from "lucide-react";
import { deleteCode, importCodes } from "./actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { Field } from "@/components/forms/action-form";
import { useCan } from "@/components/shell/role-context";

export function ImportCodesButton() {
  if (!useCan("editor")) return null;
  return (
    <FormDialog
      trigger={
        <Button variant="outline">
          <Upload /> 批量导入
        </Button>
      }
      title="批量导入兑换码"
      description="直接粘贴整段文字，会自动找出里面的兑换码（6–40 位字母、数字或 -），已存在的会跳过。"
      action={importCodes}
      submitLabel="导入"
      success={false}
    >
      <Field label="内容" name="text" required>
        <Textarea id="text" name="text" rows={8} placeholder={"YYDS2026\nHAPPYNEWYEAR\n……"} className="font-mono" />
      </Field>
    </FormDialog>
  );
}

export function CodeRowActions({ id, code }: { id: string; code: string }) {
  return (
    <RowActions
      remove={{
        action: deleteCode,
        input: { id, code },
        title: `删除兑换码 ${code}？`,
        description: "删除后，下次有人再发这个码会被当成新码。",
      }}
    />
  );
}

"use client";

import { Vote } from "lucide-react";
import { createPoll } from "./actions";
import { SENDABLE_CHANNEL_TYPES, type Channel } from "@/lib/domain/discord";
import { watchJob } from "@/lib/job-watch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormDialog } from "@/components/common/form-dialog";
import { Field } from "@/components/forms/action-form";
import { ChannelPicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

export function CreatePollButton({ channels }: { channels: Channel[] }) {
  const canEdit = useCan("editor");
  if (!canEdit) return null;
  return (
    <FormDialog
      trigger={
        <Button>
          <Vote /> 发起投票
        </Button>
      }
      title="发起投票"
      description="由 bot 发到指定频道。时间按 UTC+8。"
      action={async (fd: FormData) => {
        const r = await createPoll(fd);
        if (r.ok && r.data) watchJob(r.data.jobId, "create_poll");
        return r;
      }}
      submitLabel="发起"
      success={false}
      size="lg"
    >
      <Field label="频道" name="channel_id" required>
        <ChannelPicker channels={channels} name="channel_id" types={SENDABLE_CHANNEL_TYPES} allowEmpty={false} />
      </Field>
      <Field label="问题" name="question" required>
        <Input id="question" name="question" maxLength={300} required />
      </Field>
      <Field label="选项" name="choices" required hint="一行一个，最多 50 个；超过 10 个会改用按钮投票">
        <Textarea id="choices" name="choices" rows={6} placeholder={"开\n不开"} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="结束时间" name="end_time" hint="不填 = 默认时长；最多 32 天内">
          <Input id="end_time" name="end_time" type="datetime-local" />
        </Field>
        <Field label="满多少人自动关闭" name="close_votes" hint="0 = 不限">
          <Input id="close_votes" name="close_votes" type="number" min={0} defaultValue={0} />
        </Field>
      </div>
    </FormDialog>
  );
}

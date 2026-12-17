import type { Metadata } from "next";
import { Cake, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getChannels, getStickers } from "@/lib/discord-data";
import { normalizeRemindTimeFromDb } from "@/lib/domain/remind-time";
import { BIRTHDAY_EVENT_CODE, type BirthdayReminderTemplate } from "@/lib/domain/reminders";
import { daysUntilBirthday } from "@/lib/domain/members";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { JobButton } from "@/components/common/job-button";
import { RemindSettingsCard } from "@/components/common/remind-settings-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { runSimpleJob } from "@/app/dashboard/jobs/actions";
import { TemplatesManager } from "./templates-manager";

export const metadata: Metadata = { title: "生日提醒" };
export const dynamic = "force-dynamic";

export default async function BirthdayRemindersPage() {
  const supabase = await createClient();
  const [remind, templates, members, channels, stickers] = await Promise.all([
    supabase.from("event_remind").select("*").eq("event_code", BIRTHDAY_EVENT_CODE).maybeSingle(),
    supabase.from("birthday_reminder_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("members").select("id, username, dob").eq("status", "active").not("dob", "is", null),
    getChannels(),
    getStickers(),
  ]);

  const upcoming = (members.data ?? [])
    .map((m) => ({ ...m, days: daysUntilBirthday(m.dob as string) }))
    .filter((m): m is typeof m & { days: number } => m.days != null && m.days <= 7)
    .sort((a, b) => a.days - b.days);

  const error = remind.error ?? templates.error ?? members.error;

  return (
    <>
      <PageHeader
        title="生日提醒"
        description="到点时，bot 给当天生日的「正常」状态成员随机挑一个启用中的模板发送祝福。"
        actions={
          <JobButton action={runSimpleJob} input={{ type: "send_birthday" }} jobType="send_birthday" variant="outline">
            <Send /> 立即发送今日祝福
          </JobButton>
        }
      />
      <LoadError error={error} tables={["event_remind", "birthday_reminder_templates"]} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RemindSettingsCard
            eventCode={BIRTHDAY_EVENT_CODE}
            title="提醒设置"
            description="对应 event_remind（BIRTHDAY）。到了设置的时间就检查一次当天生日。"
            enabled={Boolean(remind.data?.remind)}
            channelId={remind.data?.channel_id ? String(remind.data.channel_id) : ""}
            times={normalizeRemindTimeFromDb(remind.data?.remind_time) ?? []}
            channels={channels}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cake className="size-4" /> 未来 7 天生日
            </CardTitle>
            <CardDescription>来自成员资料的生日</CardDescription>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">这周没有人生日</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{m.username}</span>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="tabular-nums">{formatDate(m.dob as string).slice(5)}</span>
                      <StatusBadge tone={m.days === 0 ? "warning" : "neutral"} dot={false}>
                        {m.days === 0 ? "今天" : `${m.days} 天后`}
                      </StatusBadge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <TemplatesManager
        templates={(templates.data ?? []) as BirthdayReminderTemplate[]}
        stickers={stickers}
      />
    </>
  );
}

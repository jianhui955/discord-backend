import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getBotSettingRows } from "@/lib/bot-settings-server";
import { getChannels, getRoles } from "@/lib/discord-data";
import { SETTING_DEFS } from "@/lib/bot-settings";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { SettingsEditor } from "@/components/features/settings-editor";
import { ConversationsManager, type ConversationRow } from "./conversations-manager";

export const metadata: Metadata = { title: "人设与提示词" };
export const dynamic = "force-dynamic";

export default async function PromptsPage() {
  const supabase = await createClient();
  const [{ rows, error }, channels, roles, conv] = await Promise.all([
    getBotSettingRows(),
    getChannels(),
    getRoles(),
    supabase.from("conversations").select("channel_id, system_prompt, max_history"),
  ]);

  return (
    <>
      <PageHeader
        title="人设与提示词"
        description="白云的说话方式。全局人设对 /ask、被点名回复和陪聊生效；某些频道可以单独换一套。"
      />
      <LoadError error={error ?? conv.error} tables={["bot_settings", "conversations"]} />
      <SettingsEditor
        title="全局提示词"
        description="保存后 bot 立即使用新提示词。点「恢复默认」回到 bot 代码里的原版。"
        defs={SETTING_DEFS.filter((d) => d.group === "ai")}
        rows={rows}
        channels={channels}
        roles={roles}
      />
      <ConversationsManager rows={(conv.data ?? []) as ConversationRow[]} channels={channels} />
    </>
  );
}

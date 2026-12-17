import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { mapCompanionChatRow } from "@/lib/domain/companion";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { CompanionChatsManager } from "./companion-chats-manager";

export const metadata: Metadata = { title: "陪聊" };
export const dynamic = "force-dynamic";

export default async function CompanionChatsPage() {
  const supabase = await createClient();
  const [{ data, error }, channels] = await Promise.all([
    supabase.from("companion_chats").select("*").order("updated_at", { ascending: false }),
    getChannels(),
  ]);

  return (
    <>
      <PageHeader
        title="陪聊"
        description="在指定频道里让 bot 按设定的人设主动接话。开启后到了持续时间，bot 会自动关闭。"
      />
      <LoadError error={error} tables={["companion_chats"]} />
      <CompanionChatsManager
        chats={((data ?? []) as Record<string, unknown>[]).map(mapCompanionChatRow)}
        channels={channels}
      />
    </>
  );
}

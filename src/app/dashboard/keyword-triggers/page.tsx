import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getChannels } from "@/lib/discord-data";
import { getConfigFlag } from "@/lib/config-server";
import { mapKeywordTriggerRow } from "@/lib/domain/keyword-triggers";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { VoiceTtsCard } from "@/components/features/voice-tts-card";
import { KeywordTriggersManager } from "./keyword-triggers-manager";

export const metadata: Metadata = { title: "随机回复" };
export const dynamic = "force-dynamic";

export default async function KeywordTriggersPage() {
  const supabase = await createClient();
  const [{ data, error }, channels, tts] = await Promise.all([
    supabase.from("keyword_triggers").select("*").order("created_at", { ascending: false }),
    getChannels(),
    getConfigFlag("VOICE_TTS_ENABLED"),
  ]);

  return (
    <>
      <PageHeader
        title="随机回复"
        description="消息里出现关键字时，bot 按设定的概率用指定性格回一句。"
      />
      <LoadError error={error} tables={["keyword_triggers"]} />
      <VoiceTtsCard enabled={tts} />
      <KeywordTriggersManager
        triggers={((data ?? []) as Record<string, unknown>[]).map(mapKeywordTriggerRow)}
        channels={channels}
      />
    </>
  );
}

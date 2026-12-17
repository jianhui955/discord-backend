import type { Metadata } from "next";
import { getBotSettingRows } from "@/lib/bot-settings-server";
import { getChannels, getRoles } from "@/lib/discord-data";
import { getConfigFlag } from "@/lib/config-server";
import { SETTING_DEFS, SETTING_GROUPS, type SettingGroup } from "@/lib/bot-settings";
import { PageHeader } from "@/components/common/page-header";
import { LoadError, Notice } from "@/components/common/notice";
import { SettingsEditor } from "@/components/features/settings-editor";
import { VoiceTtsCard } from "@/components/features/voice-tts-card";

export const metadata: Metadata = { title: "Bot 设置" };
export const dynamic = "force-dynamic";

const GROUPS: SettingGroup[] = ["channels", "roles", "features", "advanced"];

export default async function SettingsPage() {
  const [{ rows, error }, channels, roles, tts] = await Promise.all([
    getBotSettingRows(),
    getChannels(),
    getRoles(),
    getConfigFlag("VOICE_TTS_ENABLED"),
  ]);

  return (
    <>
      <PageHeader
        title="Bot 设置"
        description="原本写死在 bot 代码里的频道、身份组和功能开关。保存后 bot 通过 Realtime 立即生效，不用重新部署。"
      />
      <LoadError error={error} tables={["bot_settings"]} />
      {!error && rows.length === 0 ? (
        <Notice tone="info" title="还没有默认值">
          新版 bot 第一次启动时会把代码里的默认值登记到这里。在那之前，这里填的值也会生效。
        </Notice>
      ) : null}
      <VoiceTtsCard enabled={tts} />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {GROUPS.map((g) => (
          <SettingsEditor
            key={g}
            title={SETTING_GROUPS[g].title}
            description={SETTING_GROUPS[g].description}
            defs={SETTING_DEFS.filter((d) => d.group === g)}
            rows={rows}
            channels={channels}
            roles={roles}
          />
        ))}
      </div>
    </>
  );
}

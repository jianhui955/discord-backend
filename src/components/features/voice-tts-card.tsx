"use client";

import { AudioLines } from "lucide-react";
import { setConfigFlag } from "@/lib/actions/config";
import { useAction } from "@/hooks/use-action";
import { IconTile } from "@/components/common/icon-tile";
import { SettingGroup, SettingRow } from "@/components/common/setting-row";
import { Switch } from "@/components/ui/switch";
import { useCan } from "@/components/shell/role-context";

/** 语音 TTS 开关（config.VOICE_TTS_ENABLED） */
export function VoiceTtsCard({ enabled }: { enabled: boolean }) {
  const canManage = useCan("admin");
  const { run, pending } = useAction(setConfigFlag);
  return (
    <SettingGroup>
      <SettingRow
        layout="inline"
        htmlFor="voice-tts"
        label={
          <span className="flex items-center gap-2.5">
            <IconTile icon={AudioLines} color="pink" /> 语音 TTS
          </span>
        }
        hint="随机回复在语音频道触发时，bot 进语音频道把回复念出来（Azure 语音）。需要「管理员」权限才能切换。"
      >
        <Switch
          id="voice-tts"
          checked={enabled}
          disabled={!canManage || pending}
          onCheckedChange={(v) => void run({ name: "VOICE_TTS_ENABLED", enabled: v })}
          aria-label="语音 TTS"
        />
      </SettingRow>
    </SettingGroup>
  );
}

"use client";

import { AudioLines } from "lucide-react";
import { setConfigFlag } from "@/lib/actions/config";
import { useAction } from "@/hooks/use-action";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useCan } from "@/components/shell/role-context";

/** 语音 TTS 开关（config.VOICE_TTS_ENABLED） */
export function VoiceTtsCard({ enabled }: { enabled: boolean }) {
  const canManage = useCan("admin");
  const { run, pending } = useAction(setConfigFlag);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AudioLines className="size-4" /> 语音 TTS
        </CardTitle>
        <CardDescription>
          随机回复在语音频道触发时，bot 进语音频道把回复念出来（Azure 语音）。需要「管理员」权限才能切换。
        </CardDescription>
        <CardAction>
          <Switch
            checked={enabled}
            disabled={!canManage || pending}
            onCheckedChange={(v) => void run({ name: "VOICE_TTS_ENABLED", enabled: v })}
            aria-label="语音 TTS"
          />
        </CardAction>
      </CardHeader>
    </Card>
  );
}

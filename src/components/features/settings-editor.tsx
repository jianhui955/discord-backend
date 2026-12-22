"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { resetBotSetting, saveBotSettings } from "@/lib/actions/settings";
import { effectiveValue, type BotSettingRow, type SettingDef } from "@/lib/bot-settings";
import { SENDABLE_CHANNEL_TYPES, type Channel, type DiscordRole } from "@/lib/domain/discord";
import { formatRelative } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { SettingGroup, SettingRow } from "@/components/common/setting-row";
import { ActionForm, SubmitButton, useFormState } from "@/components/forms/action-form";
import { ChannelMultiPicker, ChannelPicker, RolePicker } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

/** 没列出的类型用左右排列 */
const LAYOUTS: Partial<Record<SettingDef["kind"], "inline" | "stacked">> = {
  bool: "inline",
  prompt: "stacked",
  channels: "stacked",
};

const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

/** FormData → { values: { key: value } }，按每个设置项的类型取值 */
function collect(defs: SettingDef[], rows: Map<string, BotSettingRow>, fd: FormData) {
  const values: Record<string, unknown> = {};
  for (const def of defs) {
    let v: unknown;
    if (def.kind === "channels") v = fd.getAll(`${def.key}[]`).map(String);
    else if (def.kind === "bool") v = fd.get(def.key) === "true";
    else v = String(fd.get(def.key) ?? "");
    // bot 还没注册过默认值、而且这里也没填 → 不写，留给 bot 启动时登记
    const empty = v === "" || v === false || (Array.isArray(v) && v.length === 0);
    if (!rows.has(def.key) && empty) continue;
    values[def.key] = v;
  }
  return { values };
}

export function SettingsEditor({
  title,
  description,
  defs,
  rows,
  channels,
  roles,
}: {
  title: string;
  description?: string;
  defs: SettingDef[];
  rows: BotSettingRow[];
  channels: Channel[];
  roles: DiscordRole[];
}) {
  const canManage = useCan("admin");
  const byKey = new Map(rows.map((r) => [r.key, r]));
  // 数据变了（保存 / 恢复默认）就重新挂载表单，让 defaultValue 生效
  const version = defs.map((d) => byKey.get(d.key)?.updated_at ?? "").join("|");

  return (
    <ActionForm
      key={version}
      action={(fd: FormData) => saveBotSettings(collect(defs, byKey, fd))}
      success={false}
    >
      <fieldset disabled={!canManage} className="contents">
        <SettingGroup title={title} description={description}>
          {defs.map((def) => (
            <SettingField key={def.key} def={def} row={byKey.get(def.key)} channels={channels} roles={roles} />
          ))}
          <div className="flex justify-end px-4 py-3 text-sm text-muted-foreground">
            {canManage ? <SubmitButton>保存{title}</SubmitButton> : "需要「管理员」权限才能修改"}
          </div>
        </SettingGroup>
      </fieldset>
    </ActionForm>
  );
}

function SettingField({
  def,
  row,
  channels,
  roles,
}: {
  def: SettingDef;
  row: BotSettingRow | undefined;
  channels: Channel[];
  roles: DiscordRole[];
}) {
  const canManage = useCan("admin");
  const { fieldErrors } = useFormState();
  const reset = useAction(resetBotSetting);
  const value = effectiveValue(row);
  const custom = row != null && row.value != null;

  const label = (
    <span className="flex flex-wrap items-center gap-2">
      {def.label}
      {custom ? <Badge variant="secondary">已自定义</Badge> : row ? <Badge variant="outline">默认</Badge> : null}
      {def.restart ? <Badge variant="outline" className="border-warning/50 text-warning">需重启</Badge> : null}
    </span>
  );

  const hasHint = Boolean(def.help) || !row || custom;
  const hint = (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {def.help ? <span>{def.help}</span> : null}
      {!row ? <span className="text-warning">bot 还没登记这个设置（新版 bot 启动后会自动出现默认值）</span> : null}
      {custom ? (
        <span suppressHydrationWarning>{formatRelative(row.updated_at)}修改</span>
      ) : null}
      {custom && canManage ? (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs has-[>svg]:px-0"
          disabled={reset.pending}
          onClick={() => void reset.run({ key: def.key })}
        >
          <RotateCcw className="size-3" /> 恢复默认
        </Button>
      ) : null}
    </span>
  );

  return (
    <SettingRow
      label={label}
      htmlFor={def.key}
      hint={hasHint ? hint : null}
      error={fieldErrors[def.key]}
      layout={LAYOUTS[def.kind] ?? "split"}
    >
      <SettingControl def={def} value={value} channels={channels} roles={roles} />
    </SettingRow>
  );
}

function SettingControl({
  def,
  value,
  channels,
  roles,
}: {
  def: SettingDef;
  value: unknown;
  channels: Channel[];
  roles: DiscordRole[];
}) {
  const [checked, setChecked] = useState(value === true);
  switch (def.kind) {
    case "channel":
      return (
        <ChannelPicker
          channels={channels}
          name={def.key}
          id={def.key}
          defaultValue={str(value)}
          types={def.channelTypes ?? SENDABLE_CHANNEL_TYPES}
        />
      );
    case "channels":
      return (
        <ChannelMultiPicker
          channels={channels}
          name={`${def.key}[]`}
          defaultValue={arr(value)}
          types={def.channelTypes ?? SENDABLE_CHANNEL_TYPES}
        />
      );
    case "role":
      return <RolePicker roles={roles} name={def.key} defaultValue={str(value)} />;
    case "bool":
      return (
        <div className="flex items-center gap-2">
          <input type="hidden" name={def.key} value={String(checked)} />
          <Switch id={def.key} checked={checked} onCheckedChange={setChecked} />
          <span className="text-sm text-muted-foreground">{checked ? "开启" : "关闭"}</span>
        </div>
      );
    case "prompt":
      return <PromptArea name={def.key} defaultValue={str(value)} />;
    case "snowflake":
      return <Input id={def.key} name={def.key} defaultValue={str(value)} inputMode="numeric" placeholder="留空 = 不使用" className="font-mono" />;
    default:
      return <Input id={def.key} name={def.key} defaultValue={str(value)} />;
  }
}

function PromptArea({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [text, setText] = useState(defaultValue);
  return (
    <div className="space-y-1">
      <Textarea
        id={name}
        name={name}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={Math.min(18, Math.max(6, text.split("\n").length + 1))}
        className="font-mono text-[13px] leading-relaxed"
      />
      <p className="text-right text-xs text-muted-foreground tabular-nums">{text.length} 字</p>
    </div>
  );
}

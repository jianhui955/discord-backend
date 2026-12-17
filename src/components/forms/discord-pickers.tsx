"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Hash, Megaphone, MessagesSquare, Shield, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  CHANNEL_TYPE_LABELS,
  roleColorHex,
  type Channel,
  type DiscordRole,
} from "@/lib/domain/discord";

function ChannelIcon({ type, className }: { type?: string; className?: string }) {
  const Icon =
    type === "GuildVoice" || type === "GuildStageVoice"
      ? Volume2
      : type === "GuildAnnouncement"
        ? Megaphone
        : type === "GuildForum"
          ? MessagesSquare
          : Hash;
  return <Icon className={cn("size-3.5 shrink-0 text-muted-foreground", className)} />;
}

function groupByType(channels: Channel[]) {
  const groups = new Map<string, Channel[]>();
  for (const c of channels) {
    const list = groups.get(c.type) ?? [];
    list.push(c);
    groups.set(c.type, list);
  }
  return [...groups.entries()];
}

function useFiltered(channels: Channel[], types?: string[]) {
  return useMemo(
    () => (types?.length ? channels.filter((c) => types.includes(c.type)) : channels),
    [channels, types],
  );
}

/** 频道名（找不到时显示 id），用于表格展示 */
export function ChannelName({ id, channels }: { id: string | null | undefined; channels: Channel[] }) {
  if (!id) return <span className="text-muted-foreground">—</span>;
  const c = channels.find((x) => x.channel_id === id);
  return (
    <span className="inline-flex items-center gap-1">
      <ChannelIcon type={c?.type} />
      {c ? c.channel_name : <span className="font-mono text-xs text-muted-foreground">{id}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// 单选频道
// ---------------------------------------------------------------------------

export function ChannelPicker({
  channels,
  name,
  defaultValue = "",
  value: controlled,
  onChange,
  types,
  placeholder = "选择频道…",
  allowEmpty = true,
  disabled,
  id,
}: {
  channels: Channel[];
  name?: string;
  defaultValue?: string | null;
  value?: string;
  onChange?: (id: string) => void;
  types?: string[];
  placeholder?: string;
  allowEmpty?: boolean;
  disabled?: boolean;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue ?? "");
  const value = controlled ?? inner;
  const options = useFiltered(channels, types);
  const selected = channels.find((c) => c.channel_id === value);

  function pick(next: string) {
    setInner(next);
    onChange?.(next);
    setOpen(false);
  }

  return (
    <>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between font-normal"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {value ? (
                <>
                  <ChannelIcon type={selected?.type} />
                  <span className="truncate">{selected?.channel_name ?? `未知频道 ${value}`}</span>
                </>
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </span>
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder="搜索频道…" />
            <CommandList>
              <CommandEmpty>没有匹配的频道。先到「身份组 · 频道 · 表情」同步一下？</CommandEmpty>
              {allowEmpty && value ? (
                <CommandGroup>
                  <CommandItem value="__clear__" onSelect={() => pick("")}>
                    <X /> 清除选择
                  </CommandItem>
                </CommandGroup>
              ) : null}
              {groupByType(options).map(([type, list]) => (
                <CommandGroup key={type} heading={CHANNEL_TYPE_LABELS[type] ?? type}>
                  {list.map((c) => (
                    <CommandItem
                      key={c.channel_id}
                      value={`${c.channel_name} ${c.channel_id}`}
                      onSelect={() => pick(c.channel_id)}
                    >
                      <ChannelIcon type={c.type} />
                      <span className="truncate">{c.channel_name}</span>
                      <Check className={cn("ml-auto", value === c.channel_id ? "opacity-100" : "opacity-0")} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}

// ---------------------------------------------------------------------------
// 多选频道（name 请以 [] 结尾）
// ---------------------------------------------------------------------------

export function ChannelMultiPicker({
  channels,
  name,
  defaultValue = [],
  types,
  placeholder = "选择频道…",
}: {
  channels: Channel[];
  name: string;
  defaultValue?: string[];
  types?: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<string[]>(defaultValue);
  const options = useFiltered(channels, types);
  const byId = useMemo(() => new Map(channels.map((c) => [c.channel_id, c])), [channels]);

  function toggle(id: string) {
    setValues((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  }

  return (
    <div className="space-y-2">
      {values.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal">
            <span className={cn(values.length === 0 && "text-muted-foreground")}>
              {values.length ? `已选 ${values.length} 个频道` : placeholder}
            </span>
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder="搜索频道…" />
            <CommandList>
              <CommandEmpty>没有匹配的频道</CommandEmpty>
              {groupByType(options).map(([type, list]) => (
                <CommandGroup key={type} heading={CHANNEL_TYPE_LABELS[type] ?? type}>
                  {list.map((c) => {
                    const checked = values.includes(c.channel_id);
                    return (
                      <CommandItem
                        key={c.channel_id}
                        value={`${c.channel_name} ${c.channel_id}`}
                        onSelect={() => toggle(c.channel_id)}
                      >
                        <div
                          className={cn(
                            "flex size-4 items-center justify-center rounded-[4px] border",
                            checked ? "border-primary bg-primary text-primary-foreground" : "opacity-60",
                          )}
                        >
                          {checked ? <Check className="size-3 text-current" /> : null}
                        </div>
                        <ChannelIcon type={c.type} />
                        <span className="truncate">{c.channel_name}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {values.length ? (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => {
            const c = byId.get(v);
            return (
              <Badge key={v} variant="secondary" className="gap-1 pr-1">
                <ChannelIcon type={c?.type} className="size-3" />
                {c?.channel_name ?? v}
                <button
                  type="button"
                  onClick={() => toggle(v)}
                  className="rounded-sm p-0.5 hover:bg-background/60"
                  aria-label={`移除 ${c?.channel_name ?? v}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 身份组
// ---------------------------------------------------------------------------

export function RoleDot({ color }: { color: number | null | undefined }) {
  const hex = roleColorHex(color);
  return (
    <span
      className="inline-block size-2.5 shrink-0 rounded-full border"
      style={hex ? { backgroundColor: hex, borderColor: hex } : undefined}
    />
  );
}

export function RoleBadge({ role }: { role: DiscordRole }) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <RoleDot color={role.color} />
      {role.unicode_emoji ? `${role.unicode_emoji} ` : null}
      {role.name}
    </Badge>
  );
}

export function RolePicker({
  roles,
  name,
  defaultValue = "",
  placeholder = "选择身份组…",
}: {
  roles: DiscordRole[];
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue ?? "");
  const options = roles.filter((r) => !r.managed && r.name !== "@everyone");
  const selected = roles.find((r) => r.id === value);

  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal">
            <span className="flex min-w-0 items-center gap-1.5">
              {value ? (
                <>
                  {selected ? <RoleDot color={selected.color} /> : <Shield className="size-3.5" />}
                  <span className="truncate">{selected?.name ?? `未知身份组 ${value}`}</span>
                </>
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </span>
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder="搜索身份组…" />
            <CommandList>
              <CommandEmpty>没有匹配的身份组</CommandEmpty>
              <CommandGroup>
                {value ? (
                  <CommandItem value="__clear__" onSelect={() => { setValue(""); setOpen(false); }}>
                    <X /> 清除选择
                  </CommandItem>
                ) : null}
                {options.map((r) => (
                  <CommandItem key={r.id} value={`${r.name} ${r.id}`} onSelect={() => { setValue(r.id); setOpen(false); }}>
                    <RoleDot color={r.color} />
                    <span className="truncate">{r.name}</span>
                    <Check className={cn("ml-auto", value === r.id ? "opacity-100" : "opacity-0")} />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}

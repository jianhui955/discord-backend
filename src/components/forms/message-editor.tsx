"use client";

import { useMemo, useRef, useState } from "react";
import { Smile } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { discordStickerUrlCandidates, type Sticker } from "@/lib/domain/discord";

export type MessageVariable = { token: string; label: string };

/**
 * Discord 消息编辑器：文本框 + 服务器表情 + 变量快捷插入，带字数统计。
 * 通过 name 提交到表单。
 */
export function MessageEditor({
  name,
  defaultValue = "",
  stickers = [],
  variables = [],
  placeholder,
  rows = 5,
  maxLength = 2000,
  required,
}: {
  name: string;
  defaultValue?: string;
  stickers?: Sticker[];
  variables?: MessageVariable[];
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const ref = useRef<HTMLTextAreaElement>(null);

  function insert(text: string) {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    setValue(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + text.length;
      el?.setSelectionRange(pos, pos);
    });
  }

  return (
    <div className="rounded-md border shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      <Textarea
        ref={ref}
        id={name}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        required={required}
        className="resize-y border-0 shadow-none focus-visible:ring-0"
      />
      <div className="flex flex-wrap items-center gap-1.5 border-t px-2 py-1.5">
        {stickers.length ? <EmojiPicker stickers={stickers} onPick={insert} /> : null}
        {variables.map((v) => (
          <Button
            key={v.token}
            type="button"
            variant="ghost"
            size="xs"
            className="font-mono text-muted-foreground"
            onClick={() => insert(v.token)}
            title={`插入 ${v.token}`}
          >
            {v.label}
          </Button>
        ))}
        <span
          className={`ml-auto text-[11px] tabular-nums ${
            value.length > maxLength ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}

function EmojiPicker({ stickers, onPick }: { stickers: Sticker[]; onPick: (code: string) => void }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? stickers.filter((s) => s.pic_name.toLowerCase().includes(q)) : stickers;
  }, [stickers, query]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="xs" className="text-muted-foreground">
          <Smile /> 表情
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="start">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索表情…"
          className="mb-2 h-8"
        />
        <div className="scrollbar-thin grid max-h-64 grid-cols-6 gap-1 overflow-y-auto">
          {filtered.map((s) => (
            <StickerTile key={`${s.pic_discord_id}-${s.pic_code}`} sticker={s} onPick={onPick} />
          ))}
          {filtered.length === 0 ? (
            <p className="col-span-6 py-6 text-center text-xs text-muted-foreground">没有匹配的表情</p>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function StickerTile({ sticker, onPick }: { sticker: Sticker; onPick: (code: string) => void }) {
  const candidates = discordStickerUrlCandidates(sticker.pic_discord_id);
  const [index, setIndex] = useState(0);
  const src = candidates[index];

  return (
    <button
      type="button"
      title={`${sticker.pic_name}\n${sticker.pic_code}`}
      onClick={() => onPick(sticker.pic_code)}
      className="flex aspect-square items-center justify-center rounded-md p-1 transition-colors hover:bg-accent"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={sticker.pic_name}
          className="size-8 object-contain"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        <span className="truncate text-[9px] text-muted-foreground">{sticker.pic_name}</span>
      )}
    </button>
  );
}

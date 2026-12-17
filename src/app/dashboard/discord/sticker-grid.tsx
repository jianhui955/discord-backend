"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Smile } from "lucide-react";
import { toast } from "sonner";
import { discordStickerUrl, type Sticker } from "@/lib/domain/discord";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/common/page-header";

/** 表情墙：点一下复制 <:name:id>，可以直接贴进公告 */
export function StickerGrid({ stickers }: { stickers: Sticker[] }) {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const list = useMemo(
    () => (q ? stickers.filter((s) => s.pic_name.toLowerCase().includes(q.toLowerCase())) : stickers),
    [stickers, q],
  );

  if (stickers.length === 0) {
    return (
      <Card>
        <EmptyState icon={Smile} title="还没有表情数据" description="点「同步表情」从 Discord 拉取" />
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-3">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索表情名…" className="sm:w-64" />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
          {list.map((s) => (
            <button
              key={s.pic_discord_id}
              type="button"
              title={`${s.pic_code}\n点击复制`}
              onClick={async () => {
                await navigator.clipboard.writeText(s.pic_code);
                setCopied(s.pic_discord_id);
                toast.success(`已复制 ${s.pic_code}`);
                setTimeout(() => setCopied(null), 1200);
              }}
              className="group flex flex-col items-center gap-1 rounded-lg p-2 transition-colors hover:bg-accent"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={discordStickerUrl(s.pic_discord_id, 96)} alt={s.pic_name} className="size-10 object-contain" loading="lazy" />
              <span className="flex w-full items-center justify-center gap-0.5 truncate text-[10px] text-muted-foreground">
                {copied === s.pic_discord_id ? <Check className="size-3" /> : <Copy className="size-3 opacity-0 group-hover:opacity-100" />}
                <span className="truncate">{s.pic_name}</span>
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { isBotOnline, type BotHeartbeat } from "@/lib/jobs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatRelative } from "@/lib/format";
import { uniqueChannelName } from "@/lib/realtime";

/** 订阅 bot_heartbeat，实时显示 bot 是否在线 */
export function useHeartbeat(initial: BotHeartbeat | null) {
  const [heartbeat, setHeartbeat] = useState(initial);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(uniqueChannelName("bot-heartbeat"))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bot_heartbeat" },
        (payload) => {
          if (payload.new && "last_seen" in payload.new) {
            setHeartbeat(payload.new as BotHeartbeat);
          }
        },
      )
      .subscribe();

    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, []);

  return { heartbeat, online: isBotOnline(heartbeat, now), now };
}

export function BotStatusPill({ initial }: { initial: BotHeartbeat | null }) {
  const { heartbeat, online } = useHeartbeat(initial);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href="/dashboard/jobs"
          className="flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium transition-colors hover:bg-accent"
        >
          <span className="relative flex size-2">
            {online ? (
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            ) : null}
            <span className={cn("relative inline-flex size-2 rounded-full", online ? "bg-success" : "bg-muted-foreground/50")} />
          </span>
          <span className="hidden sm:inline">{online ? "Bot 在线" : "Bot 离线"}</span>
          {online && heartbeat?.ws_ping != null ? (
            <span className="hidden text-muted-foreground md:inline">{heartbeat.ws_ping}ms</span>
          ) : null}
        </Link>
      </TooltipTrigger>
      <TooltipContent>
        {heartbeat ? (
          <span suppressHydrationWarning>
            {heartbeat.bot_tag ?? "bot"} · 最后心跳 {formatRelative(heartbeat.last_seen)}
          </span>
        ) : (
          "还没收到心跳：请部署新版 bot 并执行 003 迁移"
        )}
      </TooltipContent>
    </Tooltip>
  );
}

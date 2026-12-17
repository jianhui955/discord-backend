"use client";

import { Bot, Trash2, X } from "lucide-react";
import { clearChannelHistory, deleteHistoryMessage } from "./actions";
import { formatDateTime } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/common/confirm-button";
import { useCan } from "@/components/shell/role-context";

export type HistoryMessage = {
  id: string;
  role: string;
  user_id: string;
  username: string | null;
  content: string;
  created_at: string;
};

type Source = "ask" | "companion";

export function ClearHistoryButton({ source, channelId, total }: { source: Source; channelId: string; total: number }) {
  const canEdit = useCan("editor");
  if (!canEdit || !total) return null;
  return (
    <ConfirmButton
      action={clearChannelHistory}
      input={{ source, channel_id: channelId }}
      title={`清空这个频道的 ${total} 条记录？`}
      description="bot 会忘掉这个频道之前的对话上下文。此操作无法撤销。"
      confirmLabel="清空"
      variant="outline"
      size="sm"
    >
      <Trash2 /> 清空
    </ConfirmButton>
  );
}

export function MessageList({ source, messages }: { source: Source; messages: HistoryMessage[] }) {
  const canEdit = useCan("editor");
  const del = useAction(deleteHistoryMessage);
  if (!messages.length) return <p className="text-sm text-muted-foreground">没有记录</p>;

  return (
    <ul className="space-y-3">
      {messages.map((m) => {
        const bot = m.role === "assistant";
        return (
          <li key={m.id} className={cn("group flex gap-2", bot && "flex-row-reverse")}>
            <div
              className={cn(
                "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                bot ? "bg-primary/10" : m.role === "system" ? "bg-warning/10" : "bg-muted",
              )}
            >
              <p className="mb-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                {bot ? <Bot className="size-3" /> : null}
                <span className="font-medium">{bot ? "白云" : m.username || m.user_id || m.role}</span>
                <span suppressHydrationWarning>{formatDateTime(m.created_at)}</span>
              </p>
              <p className="break-words whitespace-pre-wrap">{m.content}</p>
            </div>
            {canEdit ? (
              <Button
                variant="ghost"
                size="icon"
                className="size-7 self-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                disabled={del.pending}
                onClick={() => void del.run({ source, id: m.id })}
                aria-label="删除这条"
              >
                <X />
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

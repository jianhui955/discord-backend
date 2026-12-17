"use client";

import { useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/common/confirm-button";
import { useCan } from "@/components/shell/role-context";

export type RowAction = {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
};

/**
 * 表格行末尾的「…」菜单：若干普通操作 + 一个需要确认的删除。
 * 只读角色看不到。
 */
export function RowActions<I, T>({
  items = [],
  remove,
}: {
  items?: RowAction[];
  remove?: {
    action: (input: I) => Promise<ActionResult<T>>;
    input: I;
    title: string;
    description?: React.ReactNode;
    label?: string;
  };
}) {
  const canEdit = useCan("editor");
  const [confirming, setConfirming] = useState(false);
  if (!canEdit) return null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="更多操作">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <DropdownMenuItem key={item.label} onSelect={item.onSelect}>
                {Icon ? <Icon /> : null}
                {item.label}
              </DropdownMenuItem>
            );
          })}
          {remove ? (
            <>
              {items.length ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
                <Trash2 /> {remove.label ?? "删除"}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {remove ? (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          action={remove.action}
          input={remove.input}
          title={remove.title}
          description={remove.description ?? "删除后无法恢复。"}
          confirmLabel={remove.label ?? "删除"}
        />
      ) : null}
    </div>
  );
}

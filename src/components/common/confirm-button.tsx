"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useAction } from "@/hooks/use-action";
import type { ActionResult } from "@/lib/actions/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ConfirmProps<I, T> = {
  action: (input: I) => Promise<ActionResult<T>>;
  input: I;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  success?: string | false;
  onSuccess?: (result: Extract<ActionResult<T>, { ok: true }>) => void;
};

/**
 * 受控的确认弹窗。下拉菜单里的「删除」要用这个（渲染在菜单外面），
 * 否则菜单一关，弹窗也跟着卸载了。
 */
export function ConfirmDialog<I, T>({
  open,
  onOpenChange,
  action,
  input,
  title,
  description,
  confirmLabel = "确认",
  destructive = true,
  success,
  onSuccess,
}: ConfirmProps<I, T> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { run, pending } = useAction(action, {
    success,
    onSuccess: (r) => {
      onOpenChange(false);
      onSuccess?.(r);
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>取消</AlertDialogCancel>
          <AlertDialogAction
            className={cn(destructive && buttonVariants({ variant: "destructive" }))}
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              void run(input);
            }}
          >
            {pending ? <Loader2 className="animate-spin" /> : null}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** 按钮 + 确认弹窗 */
export function ConfirmButton<I, T>({
  action,
  input,
  title,
  description,
  confirmLabel,
  destructive,
  success,
  onSuccess,
  children,
  ...buttonProps
}: ConfirmProps<I, T> & { children: React.ReactNode } & Omit<
    React.ComponentProps<typeof Button>,
    "onClick" | "children"
  >) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button {...buttonProps} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        action={action}
        input={input}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        destructive={destructive}
        success={success}
        onSuccess={onSuccess}
      />
    </>
  );
}

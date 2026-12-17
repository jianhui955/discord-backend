"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/actions/types";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { cn } from "@/lib/utils";

/**
 * 弹窗表单：trigger 打开，提交成功自动关闭。
 * 内容在每次打开时重新挂载，所以 defaultValue 总是最新的。
 */
export function FormDialog<T>({
  trigger,
  title,
  description,
  action,
  submitLabel = "保存",
  success,
  size = "md",
  children,
  open: controlledOpen,
  onOpenChange,
}: {
  trigger?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action: (input: FormData) => Promise<ActionResult<T>>;
  submitLabel?: string;
  success?: string | false;
  size?: "md" | "lg" | "xl";
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;
  const setOpen = onOpenChange ?? setInnerOpen;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent
        className={cn(
          "max-h-[90svh] overflow-y-auto",
          size === "lg" && "sm:max-w-2xl",
          size === "xl" && "sm:max-w-4xl",
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {open ? (
          <ActionForm action={action} success={success} onSuccess={() => setOpen(false)}>
            {children}
            <DialogFooter className="pt-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  取消
                </Button>
              </DialogClose>
              <SubmitButton>{submitLabel}</SubmitButton>
            </DialogFooter>
          </ActionForm>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

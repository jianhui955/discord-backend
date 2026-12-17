"use client";

import { createContext, useContext, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAction } from "@/hooks/use-action";
import type { ActionResult } from "@/lib/actions/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type FormState = { pending: boolean; fieldErrors: Record<string, string> };

const FormContext = createContext<FormState>({ pending: false, fieldErrors: {} });

/**
 * 统一的表单：提交 FormData 给 server action，成功 / 失败自动 toast，
 * 字段错误显示在对应 <Field name> 下面。
 * 多选字段请把 name 写成 xxx[]，服务端会转成数组。
 */
export function ActionForm<T>({
  action,
  onSuccess,
  success,
  className,
  children,
}: {
  action: (input: FormData) => Promise<ActionResult<T>>;
  onSuccess?: () => void;
  success?: string | false;
  className?: string;
  children: React.ReactNode;
}) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction(action, {
    success,
    onSuccess: () => {
      setFieldErrors({});
      onSuccess?.();
    },
    onError: (r) => setFieldErrors(r.fieldErrors ?? {}),
  });

  return (
    <FormContext.Provider value={{ pending, fieldErrors }}>
      <form
        className={cn("space-y-4", className)}
        onSubmit={(e) => {
          e.preventDefault();
          void run(new FormData(e.currentTarget));
        }}
      >
        {children}
      </form>
    </FormContext.Provider>
  );
}

export function useFormState() {
  return useContext(FormContext);
}

export function Field({
  label,
  name,
  required,
  hint,
  className,
  children,
}: {
  label: React.ReactNode;
  /** 用来显示这个字段的校验错误 */
  name?: string;
  required?: boolean;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const { fieldErrors } = useFormState();
  const error = name ? fieldErrors[name] : undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={name} className="text-sm">
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  children = "保存",
  className,
  variant,
}: {
  children?: React.ReactNode;
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const { pending } = useFormState();
  return (
    <Button type="submit" disabled={pending} className={className} variant={variant}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      {children}
    </Button>
  );
}

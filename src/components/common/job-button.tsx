"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "@/hooks/use-action";
import { watchJob } from "@/lib/job-watch";
import type { ActionResult } from "@/lib/actions/types";
import type { EnqueuedJob } from "@/lib/jobs";
import { Button } from "@/components/ui/button";
import { useCan } from "@/components/shell/role-context";

/**
 * 让 bot 执行一个任务的按钮：建任务 → 实时跟踪 → toast 结果 → 刷新页面数据。
 * 只读角色看不到。
 */
export function JobButton<I>({
  action,
  input,
  jobType,
  children,
  ...buttonProps
}: {
  action: (input: I) => Promise<ActionResult<EnqueuedJob>>;
  input: I;
  jobType: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const router = useRouter();
  const canEdit = useCan("editor");
  const { run, pending } = useAction(action, {
    success: false,
    onSuccess: (r) => {
      if (r.data) watchJob(r.data.jobId, jobType, () => router.refresh());
    },
  });

  if (!canEdit) return null;

  return (
    <Button {...buttonProps} disabled={pending || buttonProps.disabled} onClick={() => void run(input)}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      {children}
    </Button>
  );
}

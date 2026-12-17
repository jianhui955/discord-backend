"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions/types";

type Options<T> = {
  /** 成功时的提示；false = 不提示 */
  success?: string | false;
  onSuccess?: (result: Extract<ActionResult<T>, { ok: true }>) => void;
  onError?: (result: Extract<ActionResult<T>, { ok: false }>) => void;
};

/**
 * 调用 server action 并自动 toast。
 * server action 里调用了 revalidatePath 时，页面数据会自动刷新。
 */
export function useAction<I, T = unknown>(
  action: (input: I) => Promise<ActionResult<T>>,
  options: Options<T> = {},
) {
  const [pending, startTransition] = useTransition();
  const { success, onSuccess, onError } = options;

  const run = useCallback(
    (input: I) =>
      new Promise<ActionResult<T>>((resolve) => {
        startTransition(async () => {
          let result: ActionResult<T>;
          try {
            result = await action(input);
          } catch (error) {
            result = {
              ok: false,
              error: error instanceof Error ? error.message : "网络错误，请重试。",
            };
          }
          if (result.ok) {
            if (success !== false) toast.success(result.message ?? success ?? "已保存");
            onSuccess?.(result);
          } else {
            toast.error(result.error);
            onError?.(result);
          }
          resolve(result);
        });
      }),
    [action, success, onSuccess, onError],
  );

  return { run, pending };
}

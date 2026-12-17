/** 所有 server action 的统一返回值（客户端、服务端共用） */
export type ActionResult<T = unknown> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type Action<I = unknown, T = unknown> = (input: I) => Promise<ActionResult<T>>;

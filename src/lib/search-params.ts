/** 服务端页面解析 searchParams 的小工具 */

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function param(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export function pageParam(sp: Record<string, string | string[] | undefined>): number {
  return Math.max(1, parseInt(param(sp, "page"), 10) || 1);
}

export function rangeFor(page: number, pageSize: number): [number, number] {
  const from = (page - 1) * pageSize;
  return [from, from + pageSize - 1];
}

/** 用于 PostgREST ilike：转义 % _ , ( ) 这些特殊字符 */
export function ilikeTerm(q: string): string {
  return `%${q.replace(/[%_\\]/g, (m) => `\\${m}`).replace(/[,()]/g, " ")}%`;
}

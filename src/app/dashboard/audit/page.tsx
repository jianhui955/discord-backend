import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAdminContext } from "@/lib/auth";
import { ilikeTerm, pageParam, param, rangeFor, type SearchParams } from "@/lib/search-params";
import { formatDateTime, formatRelative } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { LoadError, Notice } from "@/components/common/notice";
import { FilterSelect, Pagination, SearchInput } from "@/components/common/url-controls";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AuditDetail } from "./audit-detail";

export const metadata: Metadata = { title: "审计日志" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

/** action 前缀 → 中文分类 */
const AREAS: Record<string, string> = {
  member: "成员",
  birthday_template: "生日模板",
  remind: "提醒设置",
  codes: "兑换码",
  announcement: "公告",
  message: "发消息",
  event: "活动",
  poll: "投票",
  keyword: "随机回复",
  companion: "陪聊",
  conversation: "频道人设",
  history: "对话记录",
  memory: "用户记忆",
  settings: "Bot 设置",
  config: "功能开关",
  job: "Bot 任务",
  user: "账号权限",
};

type AuditRow = {
  id: number;
  actor_email: string | null;
  action: string;
  target: string | null;
  detail: unknown;
  created_at: string;
};

export default async function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const area = param(sp, "area");
  const q = param(sp, "q");
  const page = pageParam(sp);
  const [from, to] = rangeFor(page, PAGE_SIZE);
  const admin = await getAdminContext();

  const supabase = await createClient();
  let query = supabase.from("audit_logs").select("*", { count: "exact" });
  if (area) query = query.like("action", `${area}.%`);
  if (q) query = query.or(`actor_email.ilike.${ilikeTerm(q)},target.ilike.${ilikeTerm(q)}`);
  const { data, error, count } = await query.order("created_at", { ascending: false }).range(from, to);
  const rows = (data ?? []) as AuditRow[];

  return (
    <>
      <PageHeader title="审计日志" description="后台里每一次修改都会记在这里：谁、什么时候、改了什么。" />
      {!admin?.rbacReady ? (
        <Notice tone="warning" title="审计日志未启用">执行 004_rbac.sql 迁移后开始记录。</Notice>
      ) : null}
      <LoadError error={error} tables={["audit_logs"]} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput placeholder="搜索操作人或对象…" className="sm:w-72" />
        <FilterSelect
          param="area"
          allLabel="全部类别"
          options={Object.entries(AREAS).map(([value, label]) => ({ value, label }))}
        />
      </div>
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-40">时间</TableHead>
              <TableHead>操作人</TableHead>
              <TableHead>操作</TableHead>
              <TableHead>对象</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState icon={ScrollText} title="没有记录" />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => {
                const [prefix, verb] = r.action.split(".");
                return (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground" title={formatDateTime(r.created_at)} suppressHydrationWarning>
                      {formatRelative(r.created_at)}
                    </TableCell>
                    <TableCell className="max-w-48 truncate">{r.actor_email ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="text-muted-foreground">{AREAS[prefix] ?? prefix} · </span>
                      <span className="font-mono text-xs">{verb ?? r.action}</span>
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">{r.target ?? "—"}</TableCell>
                    <TableCell>{r.detail != null ? <AuditDetail detail={r.detail} /> : null}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </>
  );
}

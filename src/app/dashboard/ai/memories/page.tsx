import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ilikeTerm, pageParam, param, rangeFor, type SearchParams } from "@/lib/search-params";
import { PageHeader } from "@/components/common/page-header";
import { LoadError } from "@/components/common/notice";
import { Pagination, SearchInput } from "@/components/common/url-controls";
import { MemoriesTable, type MemoryRow } from "./memories-client";

export const metadata: Metadata = { title: "用户记忆" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;

export default async function MemoriesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = param(sp, "q");
  const user = param(sp, "user");
  const page = pageParam(sp);
  const [from, to] = rangeFor(page, PAGE_SIZE);
  const supabase = await createClient();

  let query = supabase.from("user_memories").select("*", { count: "exact" });
  if (user) query = query.eq("user_id", user);
  if (q) query = /^\d{15,25}$/.test(q) ? query.eq("user_id", q) : query.ilike("content", ilikeTerm(q));
  const { data, error, count } = await query.order("updated_at", { ascending: false }).range(from, to);
  const rows = (data ?? []) as MemoryRow[];

  // 用 members.discord_id 把 ID 换成名字
  const ids = [...new Set(rows.flatMap((r) => [r.user_id, r.speaker_id].filter(Boolean) as string[]))];
  const names: Record<string, string> = {};
  if (ids.length) {
    const { data: members } = await supabase.from("members").select("discord_id, username").in("discord_id", ids);
    for (const m of members ?? []) if (m.discord_id) names[String(m.discord_id)] = String(m.username);
  }

  return (
    <>
      <PageHeader
        title="用户记忆"
        description="白云在聊天中记下的关于每个成员的事实，回复时会参考。记错了可以在这里改或删。"
      />
      <LoadError error={error} tables={["user_memories"]} />
      <SearchInput placeholder="搜索记忆内容，或输入 Discord ID…" />
      <MemoriesTable rows={rows} names={names} filteredUser={user} />
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </>
  );
}

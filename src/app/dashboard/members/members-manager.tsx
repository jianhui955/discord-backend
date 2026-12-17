"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Cake, Pencil, Plus, Search, Users } from "lucide-react";
import { deleteMember, setMembersStatus, upsertMember } from "@/app/dashboard/members/actions";
import {
  STATUS_LABELS,
  STATUS_TONES,
  daysUntilBirthday,
  dobMonthDayKey,
  type Member,
  type MemberStatus,
} from "@/lib/domain/members";
import type { DiscordRole } from "@/lib/domain/discord";
import { formatNicknamesInput } from "@/lib/domain/member-nickname";
import { formatDate, toDateInputValue } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState } from "@/components/common/page-header";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { Field } from "@/components/forms/action-form";
import { RoleBadge } from "@/components/forms/discord-pickers";
import { useCan } from "@/components/shell/role-context";

const PAGE_SIZE = 50;
const STATUS_OPTIONS = Object.entries(STATUS_LABELS) as [MemberStatus, string][];
type DobSort = "none" | "asc" | "desc" | "upcoming";

export function MembersManager({ members, roles }: { members: Member[]; roles: DiscordRole[] }) {
  const canEdit = useCan("editor");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<MemberStatus | "all">("active");
  const [roleId, setRoleId] = useState("all");
  const [dobSort, setDobSort] = useState<DobSort>("none");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Member | null | undefined>(undefined);

  const roleById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles]);
  const hoisted = useMemo(() => roles.filter((r) => r.hoist), [roles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = members;
    if (status !== "all") list = list.filter((m) => m.status === status);
    if (roleId !== "all") list = list.filter((m) => m.roles?.includes(roleId));
    if (q) {
      list = list.filter(
        (m) =>
          m.username.toLowerCase().includes(q) ||
          (m.email ?? "").toLowerCase().includes(q) ||
          (m.discord_id ?? "").includes(q) ||
          (m.nickname ?? []).some((n) => n.toLowerCase().includes(q)),
      );
    }
    if (dobSort === "none") return list;
    const key = dobSort === "upcoming" ? (m: Member) => daysUntilBirthday(m.dob) : (m: Member) => dobMonthDayKey(m.dob);
    return [...list].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      if (ka == null && kb == null) return 0;
      if (ka == null) return 1;
      if (kb == null) return -1;
      return dobSort === "desc" ? kb - ka : ka - kb;
    });
  }, [members, query, status, roleId, dobSort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const allOnPageSelected = pageRows.length > 0 && pageRows.every((m) => selected.has(m.id));

  function resetPage<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const m of pageRows) {
        if (allOnPageSelected) next.delete(m.id);
        else next.add(m.id);
      }
      return next;
    });
  }

  const bulk = useAction(setMembersStatus, { onSuccess: () => setSelected(new Set()) });

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: members.length };
    for (const m of members) c[m.status] = (c[m.status] ?? 0) + 1;
    return c;
  }, [members]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <div className="relative sm:w-64">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => resetPage(setQuery)(e.target.value)}
              placeholder="用户名、小名、邮箱、Discord ID…"
              className="pl-8"
            />
          </div>
          <Select value={status} onValueChange={(v) => resetPage(setStatus)(v as MemberStatus | "all")}>
            <SelectTrigger className="sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态 ({counts.all})</SelectItem>
              {STATUS_OPTIONS.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l} ({counts[v] ?? 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roleId} onValueChange={resetPage(setRoleId)}>
            <SelectTrigger className="sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部身份组</SelectItem>
              {hoisted.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={dobSort === "upcoming" ? "secondary" : "outline"}
            onClick={() => setDobSort(dobSort === "upcoming" ? "none" : "upcoming")}
          >
            <Cake /> 即将生日
          </Button>
        </div>
        {canEdit ? (
          <Button onClick={() => setEditing(null)}>
            <Plus /> 新增成员
          </Button>
        ) : null}
      </div>

      {canEdit && selected.size > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-accent/40 px-3 py-2 text-sm">
          <span className="font-medium">已选 {selected.size} 位</span>
          <span className="text-muted-foreground">批量设为</span>
          {STATUS_OPTIONS.map(([v, l]) => (
            <Button
              key={v}
              size="sm"
              variant="outline"
              disabled={bulk.pending}
              onClick={() => void bulk.run({ ids: [...selected], status: v })}
            >
              {l}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            取消选择
          </Button>
        </div>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              {canEdit ? (
                <TableHead className="w-10">
                  <Checkbox checked={allOnPageSelected} onCheckedChange={togglePage} aria-label="选择本页" />
                </TableHead>
              ) : null}
              <TableHead>成员</TableHead>
              <TableHead className="hidden md:table-cell">身份组</TableHead>
              <TableHead>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-foreground"
                  onClick={() =>
                    setDobSort((p) => (p === "none" || p === "upcoming" ? "asc" : p === "asc" ? "desc" : "none"))
                  }
                  title="按月日排序（忽略年份）"
                >
                  生日
                  {dobSort === "asc" ? (
                    <ArrowUp className="size-3" />
                  ) : dobSort === "desc" ? (
                    <ArrowDown className="size-3" />
                  ) : (
                    <ArrowUpDown className="size-3 opacity-50" />
                  )}
                </button>
              </TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={Users} title="没有匹配的成员" description="换个筛选条件，或从 Discord 同步成员" />
                </TableCell>
              </TableRow>
            ) : (
              pageRows.map((m) => {
                const days = daysUntilBirthday(m.dob);
                const memberRoles = (m.roles ?? [])
                  .map((id) => roleById.get(id))
                  .filter((r): r is DiscordRole => !!r && r.hoist)
                  .slice(0, 3);
                return (
                  <TableRow key={m.id} data-state={selected.has(m.id) ? "selected" : undefined}>
                    {canEdit ? (
                      <TableCell>
                        <Checkbox checked={selected.has(m.id)} onCheckedChange={() => toggle(m.id)} aria-label={`选择 ${m.username}`} />
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          {m.avatar_url ? <AvatarImage src={m.avatar_url} alt="" /> : null}
                          <AvatarFallback className="text-xs">{m.username?.[0]?.toUpperCase() ?? "?"}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{m.username}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {m.nickname?.length ? `小名：${m.nickname.join("、")}` : (m.email ?? m.discord_id ?? "—")}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {memberRoles.map((r) => (
                          <RoleBadge key={r.id} role={r} />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="tabular-nums">{formatDate(m.dob)}</span>
                      {days != null && days <= 7 ? (
                        <StatusBadge tone="warning" dot={false} className="ml-2">
                          {days === 0 ? "🎂 今天" : `${days} 天后`}
                        </StatusBadge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={STATUS_TONES[m.status]}>{STATUS_LABELS[m.status]}</StatusBadge>
                    </TableCell>
                    <TableCell>
                      <RowActions
                        items={[{ label: "编辑", icon: Pencil, onSelect: () => setEditing(m) }]}
                        remove={{
                          action: deleteMember,
                          input: { id: m.id, username: m.username },
                          title: `删除成员「${m.username}」？`,
                          description: "删除后无法恢复。如果他还在服务器里，下次同步会重新出现，但小名和人物介绍会丢失。",
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {filtered.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            共 {filtered.length} 位 · 第 {safePage} / {totalPages} 页
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
              上一页
            </Button>
            <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
              下一页
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">共 {filtered.length} 位</p>
      )}

      <MemberDialog member={editing} onClose={() => setEditing(undefined)} />
    </div>
  );
}

function MemberDialog({ member, onClose }: { member: Member | null | undefined; onClose: () => void }) {
  const isEdit = !!member;
  return (
    <FormDialog
      open={member !== undefined}
      onOpenChange={(o) => !o && onClose()}
      title={isEdit ? `编辑成员：${member.username}` : "新增成员"}
      action={upsertMember}
      size="lg"
    >
      {isEdit ? <input type="hidden" name="id" value={member.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="用户名" name="username" required>
          <Input id="username" name="username" defaultValue={member?.username ?? ""} required />
        </Field>
        <Field label="小名" name="nickname" hint="多个用英文逗号分隔，AI 会用来认人">
          <Input id="nickname" name="nickname" defaultValue={formatNicknamesInput(member?.nickname)} placeholder="小明,阿明" />
        </Field>
        <Field label="邮箱" name="email">
          <Input id="email" name="email" type="email" defaultValue={member?.email ?? ""} />
        </Field>
        <Field label="生日" name="dob">
          <Input id="dob" name="dob" type="date" defaultValue={toDateInputValue(member?.dob)} />
        </Field>
        <Field label="状态" name="status">
          <Select name="status" defaultValue={member?.status ?? "active"}>
            <SelectTrigger id="status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Discord ID">
          <Input value={member?.discord_id ?? "（同步后自动填入）"} disabled className="font-mono" />
        </Field>
      </div>
      <Field label="备注" name="note">
        <Textarea id="note" name="note" rows={2} defaultValue={member?.note ?? ""} />
      </Field>
      <Field label="人物介绍" name="introduce" hint="AI 回复时会参考：性格、称呼、梗、禁忌等。写得越具体，回复越像认识他。">
        <Textarea id="introduce" name="introduce" rows={5} defaultValue={member?.introduce ?? ""} />
      </Field>
    </FormDialog>
  );
}

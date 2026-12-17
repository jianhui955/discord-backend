"use client";

import { UserPlus } from "lucide-react";
import { createAuthUser, deleteAuthUser, setUserRole } from "./actions";
import { ADMIN_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, hasRole, type AdminRole } from "@/lib/roles";
import { formatDateTime, formatRelative } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/components/common/form-dialog";
import { RowActions } from "@/components/common/row-actions";
import { StatusBadge } from "@/components/common/status-badge";
import { Field } from "@/components/forms/action-form";

export type AccountRow = {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  role: AdminRole | null;
};

export function UsersManager({
  accounts,
  currentUserId,
  currentRole,
}: {
  accounts: AccountRow[];
  currentUserId: string;
  currentRole: AdminRole;
}) {
  const setRole = useAction(setUserRole);
  const isOwner = currentRole === "owner";
  const grantable = ADMIN_ROLES.filter((r) => r !== "owner" || isOwner);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_ROLES.map((r) => (
          <Card key={r} className="gap-1 py-4">
            <CardHeader className="px-4">
              <CardTitle className="text-sm">{ROLE_LABELS[r]}</CardTitle>
              <CardDescription className="text-xs">{ROLE_DESCRIPTIONS[r]}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="flex justify-end">
        <FormDialog
          trigger={
            <Button>
              <UserPlus /> 新增账号
            </Button>
          }
          title="新增后台账号"
          description="创建后把邮箱和密码发给对方，对方即可登录。"
          action={createAuthUser}
        >
          <Field label="邮箱" name="email" required>
            <Input id="email" name="email" type="email" required autoComplete="off" />
          </Field>
          <Field label="初始密码" name="password" required hint="至少 8 位">
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="角色" name="role">
            <Select name="role" defaultValue="editor">
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {grantable.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABELS[r]} — {ROLE_DESCRIPTIONS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FormDialog>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>邮箱</TableHead>
                <TableHead className="w-44">角色</TableHead>
                <TableHead className="hidden md:table-cell">最近登录</TableHead>
                <TableHead className="hidden md:table-cell">创建时间</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((a) => {
                const self = a.id === currentUserId;
                const locked = self || (a.role === "owner" && !isOwner);
                return (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">
                      {a.email}
                      {self ? <StatusBadge tone="info" dot={false} className="ml-2">你</StatusBadge> : null}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={a.role ?? "none"}
                        disabled={locked || setRole.pending}
                        onValueChange={(v) => void setRole.run({ user_id: a.id, role: v as AdminRole | "none" })}
                      >
                        <SelectTrigger size="sm" className="w-36">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">无权限</SelectItem>
                          {ADMIN_ROLES.map((r) => (
                            <SelectItem key={r} value={r} disabled={r === "owner" && !isOwner}>
                              {ROLE_LABELS[r]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell" suppressHydrationWarning>
                      {a.last_sign_in_at ? formatRelative(a.last_sign_in_at) : "从未登录"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell" suppressHydrationWarning>
                      {formatDateTime(a.created_at)}
                    </TableCell>
                    <TableCell>
                      {!locked && hasRole(currentRole, "admin") ? (
                        <RowActions
                          remove={{
                            action: deleteAuthUser,
                            input: { id: a.id, email: a.email },
                            title: `删除账号 ${a.email}？`,
                            description: "对方将无法再登录后台。审计日志里的记录会保留。",
                          }}
                        />
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

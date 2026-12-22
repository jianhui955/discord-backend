import type { Metadata } from "next";
import { ShieldX } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "没有权限" };

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-svh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 text-center ring-1 ring-foreground/5">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10">
          <ShieldX className="size-6 text-destructive" />
        </div>
        <h1 className="text-lg font-semibold">没有后台权限</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          你的账号已登录，但还没被加入后台名单。请联系管理员在「账号与权限」里为你分配角色。
        </p>
        <form action={signOut} className="mt-6">
          <Button type="submit" variant="outline" className="w-full">
            换个账号登录
          </Button>
        </form>
      </div>
    </div>
  );
}

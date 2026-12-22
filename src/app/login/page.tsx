import type { Metadata } from "next";
import { LoginForm } from "@/app/login/login-form";

export const metadata: Metadata = { title: "登录" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground">
            雲
          </div>
          <h1 className="text-2xl font-bold tracking-tight">白雲 Bot 控制台</h1>
          <p className="mt-1 text-sm text-muted-foreground">登录以管理机器人与社群</p>
        </div>
        <div className="rounded-2xl bg-card p-6 ring-1 ring-foreground/5">
          <LoginForm redirectTo={redirect ?? "/dashboard"} />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">没有账号？请联系管理员在后台为你开通。</p>
      </div>
    </div>
  );
}

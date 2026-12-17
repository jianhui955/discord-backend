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
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,color-mix(in_oklch,var(--primary)_22%,transparent),transparent)]"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground shadow-lg shadow-primary/30">
            雲
          </div>
          <h1 className="text-xl font-semibold">白雲 Bot 控制台</h1>
          <p className="mt-1 text-sm text-muted-foreground">登录以管理机器人与社群</p>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <LoginForm redirectTo={redirect ?? "/dashboard"} />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">没有账号？请联系管理员在后台为你开通。</p>
      </div>
    </div>
  );
}

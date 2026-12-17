"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

/** 只允许站内相对路径，防止 ?redirect=//evil.com 这种开放重定向 */
function safeRedirect(raw: string) {
  return raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/dashboard";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = safeRedirect(String(formData.get("redirect") ?? ""));

  if (!email || !password) return { error: "请输入邮箱和密码。" };

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { error: "尚未配置 Supabase 环境变量，请先在 .env.local 中填写后重启。" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.message === "Invalid login credentials" ? "邮箱或密码不正确。" : error.message,
    };
  }

  redirect(redirectTo);
}

import "server-only";

import { createClient } from "@/lib/supabase/server";

/** config 表的布尔值（兼容旧数据里 1 / "true" / "on" 这些写法） */
export async function getConfigFlag(name: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("config").select("status").eq("name", name).maybeSingle();
  const v = data?.status;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v === 1;
  return ["1", "true", "on", "enabled"].includes(String(v ?? "").trim().toLowerCase());
}

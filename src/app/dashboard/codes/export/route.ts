import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** 导出全部兑换码为 CSV（带 BOM，Excel 打开中文不乱码） */
export async function GET() {
  const admin = await getAdminContext();
  if (!admin?.role) return new NextResponse("Forbidden", { status: 403 });

  const supabase = await createClient();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("codes")
      .select("code, status, created_at")
      .order("created_at", { ascending: false })
      .range(from, from + 999);
    if (error) return new NextResponse(error.message, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  const csv = [
    "code,status,created_at",
    ...rows.map((r) => [r.code, r.status, r.created_at].map(csvCell).join(",")),
  ].join("\n");
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="codes-${date}.csv"`,
    },
  });
}

"use client";

import { createContext, useContext } from "react";
import { hasRole, type AdminRole } from "@/lib/roles";

const RoleContext = createContext<AdminRole | null>(null);

export function RoleProvider({ role, children }: { role: AdminRole | null; children: React.ReactNode }) {
  return <RoleContext.Provider value={role}>{children}</RoleContext.Provider>;
}

export function useRole() {
  return useContext(RoleContext);
}

/** 只用来决定显示 / 隐藏按钮；真正的权限检查在 server action 和 RLS 里 */
export function useCan(min: AdminRole) {
  return hasRole(useContext(RoleContext), min);
}

export function Can({ role, children }: { role: AdminRole; children: React.ReactNode }) {
  return useCan(role) ? <>{children}</> : null;
}

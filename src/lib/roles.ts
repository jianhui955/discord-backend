/** 后台角色（admin_users.role）。客户端、服务端共用。 */
export type AdminRole = "viewer" | "editor" | "admin" | "owner";

export const ADMIN_ROLES: AdminRole[] = ["viewer", "editor", "admin", "owner"];

export const ROLE_RANK: Record<AdminRole, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
  owner: 4,
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  viewer: "只读",
  editor: "编辑",
  admin: "管理员",
  owner: "所有者",
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  viewer: "只能查看，不能修改",
  editor: "可修改内容、让 bot 执行任务",
  admin: "另外可管理账号权限与 bot 配置",
  owner: "最高权限，不能被管理员降级或删除",
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (ADMIN_ROLES as string[]).includes(value);
}

export function hasRole(role: AdminRole | null | undefined, min: AdminRole) {
  return !!role && ROLE_RANK[role] >= ROLE_RANK[min];
}

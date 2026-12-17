import {
  Brain,
  Cake,
  CalendarDays,
  Hash,
  History,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  MessageSquareText,
  MessagesSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Vote,
  type LucideIcon,
} from "lucide-react";
import type { AdminRole } from "@/lib/roles";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** 低于这个角色时不显示 */
  minRole?: AdminRole;
};

export type NavGroup = { title: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    title: "概览",
    items: [
      { href: "/dashboard", label: "仪表盘", icon: LayoutDashboard },
      { href: "/dashboard/jobs", label: "Bot 任务", icon: ListChecks },
    ],
  },
  {
    title: "社群",
    items: [
      { href: "/dashboard/members", label: "成员", icon: Users },
      { href: "/dashboard/discord", label: "身份组 · 频道 · 表情", icon: Hash },
      { href: "/dashboard/birthday-reminders", label: "生日提醒", icon: Cake },
    ],
  },
  {
    title: "内容",
    items: [
      { href: "/dashboard/announcements", label: "公告", icon: Megaphone },
      { href: "/dashboard/events", label: "活动", icon: CalendarDays },
      { href: "/dashboard/polls", label: "投票", icon: Vote },
      { href: "/dashboard/codes", label: "兑换码", icon: Ticket },
    ],
  },
  {
    title: "AI",
    items: [
      { href: "/dashboard/ai/prompts", label: "人设与提示词", icon: Sparkles },
      { href: "/dashboard/keyword-triggers", label: "随机回复", icon: MessageSquareText },
      { href: "/dashboard/companion-chats", label: "陪聊", icon: MessagesSquare },
      { href: "/dashboard/ai/history", label: "对话记录", icon: History },
      { href: "/dashboard/ai/memories", label: "用户记忆", icon: Brain },
    ],
  },
  {
    title: "系统",
    items: [
      { href: "/dashboard/settings", label: "Bot 配置", icon: Settings },
      { href: "/dashboard/users", label: "账号与权限", icon: ShieldCheck, minRole: "admin" },
      { href: "/dashboard/audit", label: "审计日志", icon: ScrollText },
    ],
  },
];

export function isNavActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);
}

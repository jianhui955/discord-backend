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
import type { TileColor } from "@/components/common/icon-tile";
import type { AdminRole } from "@/lib/roles";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  color: TileColor;
  /** 低于这个角色时不显示 */
  minRole?: AdminRole;
};

export type NavGroup = { title: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    title: "概览",
    items: [
      { href: "/dashboard", label: "仪表盘", icon: LayoutDashboard, color: "blue" },
      { href: "/dashboard/jobs", label: "Bot 任务", icon: ListChecks, color: "gray" },
    ],
  },
  {
    title: "社群",
    items: [
      { href: "/dashboard/members", label: "成员", icon: Users, color: "green" },
      { href: "/dashboard/discord", label: "身份组 · 频道 · 表情", icon: Hash, color: "indigo" },
      { href: "/dashboard/birthday-reminders", label: "生日提醒", icon: Cake, color: "pink" },
    ],
  },
  {
    title: "内容",
    items: [
      { href: "/dashboard/announcements", label: "公告", icon: Megaphone, color: "red" },
      { href: "/dashboard/events", label: "活动", icon: CalendarDays, color: "orange" },
      { href: "/dashboard/polls", label: "投票", icon: Vote, color: "teal" },
      { href: "/dashboard/codes", label: "兑换码", icon: Ticket, color: "purple" },
    ],
  },
  {
    title: "AI",
    items: [
      { href: "/dashboard/ai/prompts", label: "人设与提示词", icon: Sparkles, color: "purple" },
      { href: "/dashboard/keyword-triggers", label: "随机回复", icon: MessageSquareText, color: "green" },
      { href: "/dashboard/companion-chats", label: "陪聊", icon: MessagesSquare, color: "blue" },
      { href: "/dashboard/ai/history", label: "对话记录", icon: History, color: "orange" },
      { href: "/dashboard/ai/memories", label: "用户记忆", icon: Brain, color: "pink" },
    ],
  },
  {
    title: "系统",
    items: [
      { href: "/dashboard/settings", label: "Bot 配置", icon: Settings, color: "gray" },
      { href: "/dashboard/users", label: "账号与权限", icon: ShieldCheck, color: "blue", minRole: "admin" },
      { href: "/dashboard/audit", label: "审计日志", icon: ScrollText, color: "indigo" },
    ],
  },
];

export function isNavActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);
}

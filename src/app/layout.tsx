import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "白雲 Bot 控制台",
    template: "%s · 白雲 Bot 控制台",
  },
  description: "白雲機器人的后台管理：成员、公告、活动、AI 与 bot 配置",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

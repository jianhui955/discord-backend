import { cn } from "@/lib/utils";

/** macOS「系统设置」式的彩色圆角图标，配色取自 Apple 系统色 */
const COLORS = {
  blue: "bg-[#007aff]",
  green: "bg-[#30b350]",
  orange: "bg-[#ff9500]",
  red: "bg-[#ff3b30]",
  pink: "bg-[#ff2d55]",
  purple: "bg-[#af52de]",
  indigo: "bg-[#5856d6]",
  teal: "bg-[#30a5bd]",
  gray: "bg-[#8e8e93]",
} as const;

export type TileColor = keyof typeof COLORS;

export function IconTile({
  icon: Icon,
  color,
  size = "sm",
}: {
  icon: React.ComponentType<{ className?: string }>;
  color: TileColor;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-white",
        size === "sm" ? "size-6 rounded-[7px]" : "size-8 rounded-[9px]",
        COLORS[color],
      )}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-4.5"} />
    </span>
  );
}

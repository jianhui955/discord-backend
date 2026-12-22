import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

/** 「系统设置」式分组：标题在外，内容是一张白色圆角卡片，行与行之间用细线隔开 */
export function SettingGroup({
  title,
  description,
  children,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      {title || description ? (
        <div className="px-4">
          {title ? <h2 className="text-base font-semibold">{title}</h2> : null}
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
      ) : null}
      <div className="divide-y divide-border/60 rounded-xl bg-card text-card-foreground ring-1 ring-foreground/5">
        {children}
      </div>
    </section>
  );
}

/**
 * 一行设置。
 * - split：左标签右控件，窄屏改为上下排列
 * - inline：始终同一行（开关）
 * - stacked：始终上下排列（长文本、多选）
 */
export function SettingRow({
  label,
  htmlFor,
  hint,
  error,
  layout = "split",
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string;
  layout?: "split" | "inline" | "stacked";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "px-4 py-3",
        layout === "split" && "grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] sm:items-center sm:gap-6",
        layout === "inline" && "flex items-center justify-between gap-4",
        layout === "stacked" && "space-y-2.5",
      )}
    >
      <div className="min-w-0 space-y-1">
        <Label htmlFor={htmlFor} className="text-sm">
          {label}
        </Label>
        {error ? (
          <p className="text-xs text-destructive">{error}</p>
        ) : hint ? (
          <div className="text-xs text-muted-foreground">{hint}</div>
        ) : null}
      </div>
      <div className={cn("min-w-0", layout === "inline" && "shrink-0")}>{children}</div>
    </div>
  );
}

import { AlertTriangle, Info, OctagonX } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  info: { icon: Info, className: "border-primary/25 bg-accent/50 text-accent-foreground" },
  warning: { icon: AlertTriangle, className: "border-warning/40 bg-warning/10 text-foreground" },
  error: { icon: OctagonX, className: "border-destructive/40 bg-destructive/10 text-foreground" },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div className={cn("flex gap-3 rounded-lg border px-4 py-3 text-sm", toneClass, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}

/** 读数据失败时的统一提示 */
export function LoadError({ error, tables }: { error: { message: string } | null | undefined; tables?: string[] }) {
  if (!error) return null;
  return (
    <Notice tone="error" title="无法读取数据">
      {error.message}
      {tables?.length ? (
        <>
          。请确认已执行 <code>supabase/migrations</code>，并且表{" "}
          {tables.map((t, i) => (
            <span key={t}>
              {i > 0 ? "、" : ""}
              <code>{t}</code>
            </span>
          ))}{" "}
          存在。
        </>
      ) : null}
    </Notice>
  );
}

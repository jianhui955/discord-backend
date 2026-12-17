import { cn } from "@/lib/utils";

const TONES = {
  success: "bg-success/12 text-success ring-success/25",
  warning: "bg-warning/15 text-foreground ring-warning/40",
  danger: "bg-destructive/12 text-destructive ring-destructive/25",
  info: "bg-primary/10 text-primary ring-primary/25",
  neutral: "bg-muted text-muted-foreground ring-border",
} as const;

export type Tone = keyof typeof TONES;

export function StatusBadge({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

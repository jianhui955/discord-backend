"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type BarDatum = { label: string; value: number; hint?: string };

/**
 * 单系列竖向柱状图（只有一个系列，所以不需要图例，用主色）。
 * - 柱子细、顶部 4px 圆角、贴住基线；柱间留空隙
 * - 每根柱子都有 hover 提示；只直接标出最大值，不给每根都标数字
 * - 附带一个屏幕阅读器可读的表格
 */
export function MiniBarChart({
  data,
  unit = "",
  height = 120,
  ariaLabel,
}: {
  data: BarDatum[];
  unit?: string;
  height?: number;
  ariaLabel: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peakIndex = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);

  return (
    <figure aria-label={ariaLabel}>
      <div className="flex items-end gap-1.5" style={{ height }} aria-hidden>
        {data.map((d, i) => {
          const pct = (d.value / max) * 100;
          return (
            <Tooltip key={d.label}>
              <TooltipTrigger asChild>
                {/* 命中区域是整列，比柱子本身大 */}
                <div className="group relative flex h-full flex-1 cursor-default flex-col justify-end">
                  {i === peakIndex && d.value > 0 ? (
                    <span className="mb-1 text-center text-[11px] font-medium text-muted-foreground tabular-nums">
                      {d.value}
                    </span>
                  ) : null}
                  <div
                    className="mx-auto w-full max-w-7 rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-80"
                    style={{ height: `${Math.max(pct, d.value > 0 ? 3 : 0)}%`, minHeight: d.value > 0 ? 2 : 0 }}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {d.hint ?? d.label}：{d.value}
                {unit}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t pt-1.5" aria-hidden>
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-[11px] text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.hint ?? d.label}</th>
              <td>
                {d.value}
                {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/**
 * 单系列横向条形列表（投票结果等）。标签和数值用文字色，条用主色。
 */
export function BarList({ data, total }: { data: BarDatum[]; total?: number }) {
  const sum = total ?? data.reduce((s, d) => s + d.value, 0);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2">
      {data.map((d) => {
        const share = sum ? Math.round((d.value / sum) * 100) : 0;
        return (
          <li key={d.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{d.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {d.value} 票 · {share}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-chart-1"
                style={{ width: `${(d.value / max) * 100}%`, minWidth: d.value > 0 ? 4 : 0 }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

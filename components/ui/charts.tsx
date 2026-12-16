import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Pronoia charts (UI-BRIEF 1.4 and 0.10):
 * - weekly bars and trend line: a --text line or bar, a sea-tint band for the
 *   normal range, an accent dot for today; numbers in DM Mono;
 * - waterfall: bars that add exactly to the result.
 * Every chart carries an accessible label and a table of its numbers.
 */

export type WeekDay = { label: string; minutes: number; today?: boolean };

export function WeeklyBars({
  days,
  target,
  className,
}: {
  days: WeekDay[];
  target: number;
  className?: string;
}) {
  const max = Math.max(target, ...days.map((d) => d.minutes), 1);
  const W = 280;
  const H = 140;
  const padL = 6;
  const padB = 22;
  const barW = (W - padL * 2) / days.length;
  const chartH = H - padB - 8;
  const targetY = 8 + chartH * (1 - target / max);
  return (
    <figure className={cn("grid gap-2", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Activity this week: ${days.map((d) => `${d.label} ${d.minutes} minutes`).join(", ")}. Target ${target} minutes.`}
        className="h-auto w-full overflow-visible"
      >
        <rect
          x={padL}
          y={targetY}
          width={W - padL * 2}
          height={8 + chartH - targetY}
          fill="var(--sea-tint)"
        />
        <line
          x1={padL}
          x2={W - padL}
          y1={targetY}
          y2={targetY}
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        {days.map((d, i) => {
          const h = (d.minutes / max) * chartH;
          const x = padL + i * barW + barW * 0.22;
          const w = barW * 0.56;
          const y = 8 + chartH - h;
          return (
            <g key={d.label}>
              <rect
                x={x}
                y={y}
                width={w}
                height={Math.max(h, d.minutes > 0 ? 2 : 0)}
                rx="4"
                fill={d.today ? "var(--highlight)" : "var(--primary)"}
              />
              {d.today ? <circle cx={x + w / 2} cy={y - 6} r="4" fill="var(--highlight)" /> : null}
              <text
                x={x + w / 2}
                y={H - 6}
                textAnchor="middle"
                fontSize="10"
                fill="var(--muted-foreground)"
                fontFamily="var(--fm)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        <table>
          <tbody>
            {days.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>{d.minutes} minutes</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

export type TrendPoint = { label: string; value: number; today?: boolean };

export function TrendLine({
  points,
  band,
  unit = "",
  className,
}: {
  points: TrendPoint[];
  band?: { low: number; high: number };
  unit?: string;
  className?: string;
}) {
  const values = points.map((p) => p.value);
  const lo = Math.min(...values, band?.low ?? Infinity);
  const hi = Math.max(...values, band?.high ?? -Infinity);
  const span = hi - lo || 1;
  const W = 300;
  const H = 160;
  const padX = 34;
  const padY = 14;
  const x = (i: number) =>
    points.length === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (points.length - 1);
  const y = (v: number) => padY + (1 - (v - lo) / span) * (H - padY * 2);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  return (
    <figure className={cn("grid gap-2", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Trend: ${points.map((p) => `${p.label} ${p.value}${unit ? " " + unit : ""}`).join(", ")}.`}
        className="h-auto w-full overflow-visible"
      >
        {band ? (
          <rect
            x={padX / 2}
            y={y(band.high)}
            width={W - padX}
            height={Math.max(1, y(band.low) - y(band.high))}
            fill="var(--sea-tint)"
          />
        ) : null}
        <line x1={padX / 2} x2={W - padX / 2} y1={H - padY} y2={H - padY} stroke="var(--border)" strokeWidth="1" />
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={p.label + i}>
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={p.today ? 5.5 : 4}
              fill={p.today ? "var(--highlight)" : "var(--surface)"}
              stroke="var(--primary)"
              strokeWidth="2"
            />
            <text
              x={x(i)}
              y={H - 2}
              textAnchor="middle"
              fontSize="10"
              fill="var(--muted-foreground)"
              fontFamily="var(--fm)"
            >
              {p.label}
            </text>
            <text
              x={x(i)}
              y={y(p.value) - 9}
              textAnchor="middle"
              fontSize="10"
              fill="var(--primary)"
              fontFamily="var(--fm)"
            >
              {p.value}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="sr-only">
        <table>
          <tbody>
            {points.map((p, i) => (
              <tr key={p.label + i}>
                <th scope="row">{p.label}</th>
                <td>
                  {p.value}
                  {unit ? ` ${unit}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

export type WaterfallItem = { label: string; years: number };

export function Waterfall({
  items,
  totalLabel = "Biological age",
  className,
}: {
  items: WaterfallItem[];
  totalLabel?: string;
  className?: string;
}) {
  const total = items.reduce((sum, it) => sum + it.years, 0);
  const running: { start: number; end: number }[] = [];
  let acc = 0;
  for (const it of items) {
    const start = acc;
    acc += it.years;
    running.push({ start, end: acc });
  }
  const max = Math.max(...running.map((r) => Math.max(r.start, r.end)), total, 1);
  const min = Math.min(...running.map((r) => Math.min(r.start, r.end)), 0);
  const span = max - min || 1;
  const rowH = 26;
  const padT = 8;
  const H = padT * 2 + rowH * (items.length + 1);
  const labelW = 118;
  const W = 320;
  const barArea = W - labelW - 42;
  const x = (v: number) => labelW + ((v - min) / span) * barArea;
  const zeroX = x(0);
  return (
    <figure className={cn("grid gap-2", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Waterfall: ${items.map((it) => `${it.label} ${it.years >= 0 ? "adds" : "removes"} ${Math.abs(it.years).toFixed(1)} years`).join(", ")}. ${totalLabel} ${total.toFixed(1)} years.`}
        className="h-auto w-full overflow-visible"
      >
        <line x1={zeroX} x2={zeroX} y1={padT} y2={H - padT} stroke="var(--border)" strokeWidth="1" />
        {items.map((it, i) => {
          const r = running[i];
          const yTop = padT + i * rowH + 5;
          const bx = Math.min(x(r.start), x(r.end));
          const bw = Math.max(2, Math.abs(x(r.end) - x(r.start)));
          return (
            <g key={it.label}>
              <text
                x={labelW - 8}
                y={yTop + 13}
                textAnchor="end"
                fontSize="11"
                fill="var(--primary)"
                fontFamily="var(--fm)"
              >
                {it.label}
              </text>
              <rect x={bx} y={yTop} width={bw} height={16} rx="3" fill="var(--primary)" opacity={it.years >= 0 ? 1 : 0.55} />
              <text
                x={W - 4}
                y={yTop + 13}
                textAnchor="end"
                fontSize="11"
                fill="var(--primary)"
                fontFamily="var(--fm)"
              >
                {it.years >= 0 ? "+" : "−"}
                {Math.abs(it.years).toFixed(1)}
              </text>
            </g>
          );
        })}
        <g>
          <text
            x={labelW - 8}
            y={padT + items.length * rowH + 18}
            textAnchor="end"
            fontSize="11"
            fontWeight="700"
            fill="var(--primary)"
            fontFamily="var(--fh)"
          >
            {totalLabel}
          </text>
          <rect
            x={Math.min(zeroX, x(total))}
            y={padT + items.length * rowH + 5}
            width={Math.max(2, Math.abs(x(total) - zeroX))}
            height={16}
            rx="3"
            fill="var(--highlight)"
          />
          <text
            x={W - 4}
            y={padT + items.length * rowH + 18}
            textAnchor="end"
            fontSize="11"
            fill="var(--primary)"
            fontFamily="var(--fm)"
          >
            {total.toFixed(1)}
          </text>
        </g>
      </svg>
      <figcaption className="sr-only">
        <table>
          <tbody>
            {items.map((it) => (
              <tr key={it.label}>
                <th scope="row">{it.label}</th>
                <td>
                  {it.years >= 0 ? "+" : "−"}
                  {Math.abs(it.years).toFixed(1)} years
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">{totalLabel}</th>
              <td>{total.toFixed(1)} years</td>
            </tr>
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Candle {
  /** Label for the x-axis, e.g. "Nov 3". */
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandlestickChartProps {
  data: Candle[];
  /** Formats prices. */
  format?: (v: number) => string;
  /**
   * Height in pixels, including the volume bars.
   * @default 300
   */
  height?: number;
  /** Extra classes for the root element. */
  className?: string;
}

/**
 * Open, high, low and close for each period as candles (green up, red down), with volume
 * underneath and a crosshair that reads out the values. For prices, metrics with ranges, or latency.
 */
export function CandlestickChart({ data, format = (v) => v.toFixed(2), height = 300, className }: CandlestickChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const hasVol = data.some((d) => d.volume);
  const pad = { l: 8, r: 52, t: 8, b: 22 };
  const volH = hasVol ? height * 0.18 : 0;
  const H = height - pad.t - pad.b - volH - (hasVol ? 8 : 0);
  const W = Math.max(0, width - pad.l - pad.r);
  const lo = Math.min(...data.map((d) => d.low));
  const hi = Math.max(...data.map((d) => d.high));
  const span = hi - lo || 1;
  const y = (v: number) => pad.t + H - ((v - lo) / span) * H;
  const step = W / Math.max(1, data.length);
  const cw = Math.max(2, Math.min(14, step * 0.62));
  const x = (i: number) => pad.l + step * i + step / 2;
  const maxVol = Math.max(1, ...data.map((d) => d.volume ?? 0));
  const ticks = useMemo(() => Array.from({ length: 5 }, (_, i) => lo + (span * i) / 4), [lo, span]);
  const every = Math.ceil(data.length / Math.max(1, Math.floor(W / 70)));
  const h = hover !== null ? data[hover] : data[data.length - 1];
  const up = (d: Candle) => d.close >= d.open;

  return (
    <figure className={cn("grid w-full gap-2", className)}>
      {h && (
        <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground" aria-live="off">
          <span className="font-medium text-foreground">{h.label}</span>
          {(["open", "high", "low", "close"] as const).map((k) => (
            <span key={k}>
              {k[0].toUpperCase()} <span className={cn("font-medium", up(h) ? "text-success" : "text-destructive")}>{format(h[k])}</span>
            </span>
          ))}
          {h.volume !== undefined && <span>Vol {h.volume.toLocaleString("en-US")}</span>}
        </figcaption>
      )}
      <div ref={box} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-labelledby={`${uid}-t`} onPointerLeave={() => setHover(null)} onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.floor((e.clientX - r.left - pad.l) / step);
            setHover(i >= 0 && i < data.length ? i : null);
          }}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={pad.l + W} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="3 3" />
                <text x={pad.l + W + 6} y={y(t)} dy="0.32em" className="fill-muted-foreground text-[11px] tabular-nums">
                  {format(t)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const c = up(d) ? "var(--success)" : "var(--destructive)";
              const top = y(Math.max(d.open, d.close));
              const bh = Math.max(1, Math.abs(y(d.open) - y(d.close)));
              return (
                <g key={i} opacity={hover === null || hover === i ? 1 : 0.55}>
                  <line x1={x(i)} x2={x(i)} y1={y(d.high)} y2={y(d.low)} stroke={c} strokeWidth="1.2" />
                  <rect x={x(i) - cw / 2} y={top} width={cw} height={bh} rx={1} fill={up(d) ? c : c} fillOpacity={up(d) ? 0.9 : 1} />
                  {hasVol && d.volume !== undefined && <rect x={x(i) - cw / 2} y={height - pad.b - (d.volume / maxVol) * volH} width={cw} height={(d.volume / maxVol) * volH} fill={c} opacity="0.3" rx={1} />}
                  {i % every === 0 && (
                    <text x={x(i)} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                      {d.label}
                    </text>
                  )}
                </g>
              );
            })}
            {hover !== null && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={height - pad.b} stroke="var(--foreground)" strokeOpacity="0.3" strokeDasharray="2 3" />
                <rect x={pad.l + W + 2} y={y(data[hover].close) - 9} width={pad.r - 4} height={18} rx={4} fill="var(--foreground)" />
                <text x={pad.l + W + pad.r / 2} y={y(data[hover].close)} dy="0.32em" textAnchor="middle" className="fill-background text-[11px] font-medium tabular-nums">
                  {format(data[hover].close)}
                </text>
              </g>
            )}
          </svg>
        )}
      </div>
      <table id={`${uid}-t`} className="sr-only">
        <caption>Candlestick chart</caption>
        <thead>
          <tr>
            <th>Period</th>
            <th>Open</th>
            <th>High</th>
            <th>Low</th>
            <th>Close</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{format(d.open)}</td>
              <td>{format(d.high)}</td>
              <td>{format(d.low)}</td>
              <td>{format(d.close)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

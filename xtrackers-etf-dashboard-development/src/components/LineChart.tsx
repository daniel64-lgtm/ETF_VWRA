// Leichtgewichtiges, responsives SVG-Liniendiagramm mit Hover-Crosshair
// und Tooltip. Keine externe Diagrammbibliothek; vollständig offline.

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useDashboard } from '../store';
import { formatDate, formatNumber } from '../lib/format';
import { cn } from '../utils/cn';

export const CHART_PALETTE_LIGHT = ['#3946d8', '#0f8a5f', '#0284c7', '#b45309', '#be185d', '#6d28d9', '#0e7490', '#4d7c0f', '#b91c1c'];
export const CHART_PALETTE_DARK = ['#8b93ff', '#34d399', '#38bdf8', '#fbbf24', '#f472b6', '#c4b5fd', '#22d3ee', '#a3e635', '#f87171'];

export interface ChartSeries {
  key: string;
  label: string;
  values: (number | null)[];
  color?: string;
  dashed?: boolean;
}

interface LineChartProps {
  dates: string[];
  series: ChartSeries[];
  height?: number;
  formatY?: (v: number) => string;
  formatTip?: (v: number, seriesKey: string) => string;
  formatX?: (d: string) => string;
  showZero?: boolean;
  areaFirst?: boolean;
  className?: string;
  ariaLabel?: string;
  yTickCount?: number;
}

export default function LineChart({
  dates,
  series,
  height = 340,
  formatY,
  formatTip,
  formatX,
  showZero = false,
  areaFirst = false,
  className,
  ariaLabel,
  yTickCount = 5,
}: LineChartProps) {
  const fx = formatX ?? ((d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(2, 4)}` : formatDate(d)));
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(860);
  const [hover, setHover] = useState<number | null>(null);
  const { theme } = useDashboard();
  const reduced = useReducedMotion();
  const palette = theme === 'dark' ? CHART_PALETTE_DARK : CHART_PALETTE_LIGHT;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(Math.max(280, el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = dates.length;
  const margin = { top: 16, right: 16, bottom: 28, left: 54 };
  const iw = Math.max(10, width - margin.left - margin.right);
  const ih = height - margin.top - margin.bottom;

  const { min, max } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of series) {
      for (const v of s.values) {
        if (typeof v !== 'number' || !Number.isFinite(v)) continue;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      lo = 0;
      hi = 1;
    }
    if (showZero) {
      lo = Math.min(lo, 0);
      hi = Math.max(hi, 0);
    }
    if (lo === hi) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.07;
    return { min: lo - pad, max: hi + pad };
  }, [series, showZero]);

  const x = (i: number) => margin.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => margin.top + ih - ((v - min) / (max - min)) * ih;

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i <= yTickCount; i++) arr.push(min + ((max - min) * i) / yTickCount);
    return arr;
  }, [min, max, yTickCount]);

  const xTicks = useMemo(() => {
    if (n === 0) return [] as number[];
    const count = Math.max(3, Math.min(7, Math.floor(width / 120)));
    const idx: number[] = [];
    for (let k = 0; k < count; k++) idx.push(Math.round((k * (n - 1)) / (count - 1)));
    return [...new Set(idx)];
  }, [n, width]);

  const paths = useMemo(
    () =>
      series.map((s, si) => {
        let d = '';
        let started = false;
        s.values.forEach((v, i) => {
          if (typeof v !== 'number' || !Number.isFinite(v)) {
            started = false;
            return;
          }
          d += `${started ? 'L' : 'M'}${x(i).toFixed(2)},${y(v).toFixed(2)} `;
          started = true;
        });
        const color = s.color ?? palette[si % palette.length];
        let area = '';
        if (areaFirst && si === 0 && n > 1) {
          area = `${d}L${x(n - 1).toFixed(2)},${(margin.top + ih).toFixed(2)} L${x(0).toFixed(2)},${(margin.top + ih).toFixed(2)} Z`;
        }
        return { ...s, d, area, color };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, min, max, n, width, palette, areaFirst],
  );

  const onPointer = (clientX: number) => {
    const el = wrapRef.current;
    if (!el || n === 0) return;
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const ratio = (px - margin.left) / iw;
    const idx = Math.round(ratio * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, idx)));
  };

  const defaultFormatY = (v: number) => (Math.abs(max) <= 1.5 ? formatNumber(v * 100, 1) + ' %' : formatNumber(v, Math.abs(max - min) < 20 ? 1 : 0));
  const fy = formatY ?? defaultFormatY;
  const ft = formatTip ?? ((v: number) => formatNumber(v, 2));

  const tooltipLeft = hover !== null ? Math.min(Math.max(x(hover), 108), width - 108) : 0;
  const rangeKey = `${dates[0] ?? ''}-${dates[n - 1] ?? ''}-${n}-${series.map((s) => s.key).join('.')}`;

  return (
    <div ref={wrapRef} className={cn('relative w-full select-none', className)} style={{ height }}>
      <svg width={width} height={height} role="img" aria-label={ariaLabel ?? 'Liniendiagramm'} className="block overflow-visible">
        {/* Gitter + Y-Achse */}
        {ticks.map((t, i) => (
          <g key={`t-${i}`}>
            <line x1={margin.left} x2={width - margin.right} y1={y(t)} y2={y(t)} strokeWidth={1} strokeDasharray={i === 0 ? '' : '3 5'} style={{ stroke: 'var(--border)' }} />
            <text x={margin.left - 8} y={y(t) + 3.5} textAnchor="end" fontSize={10.5} className="tnum" style={{ fill: 'var(--text-faint)' }}>
              {fy(t)}
            </text>
          </g>
        ))}
        {showZero && min < 0 && max > 0 && (
          <line x1={margin.left} x2={width - margin.right} y1={y(0)} y2={y(0)} strokeWidth={1.2} style={{ stroke: 'var(--text-faint)' }} />
        )}
        {/* X-Achse */}
        {xTicks.map((i) => {
          const label = fx(dates[i]);
          const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
          return (
            <text key={`x-${i}`} x={x(i)} y={height - 8} textAnchor={anchor} fontSize={10.5} className="tnum" style={{ fill: 'var(--text-faint)' }}>
              {label}
            </text>
          );
        })}

        <g key={rangeKey}>
          {paths.map((p) =>
            p.area ? (
              <motion.path
                key={`area-${p.key}`}
                d={p.area}
                style={{ fill: p.color }}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: theme === 'dark' ? 0.16 : 0.1 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
            ) : null,
          )}
          {paths.map((p, i) => (
            <motion.path
              key={`line-${p.key}`}
              d={p.d}
              fill="none"
              style={{ stroke: p.color }}
              strokeWidth={i === 0 ? 2.6 : 1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={p.dashed ? '5 5' : undefined}
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 1.15, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </g>

        {/* Crosshair */}
        {hover !== null && n > 0 && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={margin.top} y2={margin.top + ih} strokeWidth={1} strokeDasharray="4 4" style={{ stroke: 'var(--text-faint)' }} />
            {series.map((s, si) => {
              const v = s.values[hover];
              if (typeof v !== 'number' || !Number.isFinite(v)) return null;
              const color = s.color ?? palette[si % palette.length];
              return <circle key={`dot-${s.key}`} cx={x(hover)} cy={y(v)} r={4.2} strokeWidth={2} style={{ fill: color, stroke: 'var(--surface-strong)' }} />;
            })}
          </g>
        )}

        {/* Interaktionsfläche */}
        <rect
          x={margin.left}
          y={margin.top}
          width={iw}
          height={ih}
          fill="transparent"
          onMouseMove={(e) => onPointer(e.clientX)}
          onMouseLeave={() => setHover(null)}
          onTouchStart={(e) => onPointer(e.touches[0].clientX)}
          onTouchMove={(e) => onPointer(e.touches[0].clientX)}
          onTouchEnd={() => setHover(null)}
        />
      </svg>

      {hover !== null && dates[hover] && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-[150px] max-w-[240px] rounded-xl border border-[var(--border-strong)] bg-[var(--surface-strong)]/95 p-2.5 shadow-[var(--shadow-card-hover)] backdrop-blur"
          style={{ left: tooltipLeft, transform: 'translateX(-50%)' }}
        >
          <div className="mb-1.5 text-[11px] font-bold text-[var(--text-soft)]">{fx(dates[hover])}</div>
          <div className="space-y-1">
            {series.map((s, si) => {
              const v = s.values[hover];
              const color = s.color ?? palette[si % palette.length];
              return (
                <div key={`tip-${s.key}`} className="flex items-center justify-between gap-3 text-[11.5px]">
                  <span className="flex min-w-0 items-center gap-1.5 text-[var(--text-soft)]">
                    <span className="h-2 w-2 flex-none rounded-full" style={{ background: color }} />
                    <span className="truncate">{s.label}</span>
                  </span>
                  <span className="tnum flex-none font-bold">{typeof v === 'number' && Number.isFinite(v) ? ft(v, s.key) : 'n. v.'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Gemeinsame UI-Bausteine: Karten, Abschnittsüberschriften, Datenstatus,
// Kennzahlen-Kacheln, Änderungsanzeigen, Umschalter, Quellenzeilen, Hinweise.

import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, BookOpenText, Database, Info, Minus, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '../utils/cn';
import { useDashboard } from '../store';
import { formatPercent, formatPercentRaw } from '../lib/format';

export function Card({ children, className, hover = false, style }: { children: ReactNode; className?: string; hover?: boolean; style?: CSSProperties }) {
  return (
    <div className={cn('card card-pad', hover && 'card-hover', className)} style={style}>
      {children}
    </div>
  );
}

export function SectionHeader({ index, kicker, title, description, id }: { index: string; kicker: string; title: string; description: string; id?: string }) {
  return (
    <motion.div
      id={id}
      className="section-anchor mb-6 sm:mb-8"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mb-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
        <span className="tnum">{index}</span>
        <span className="h-px w-8 bg-[var(--accent)] opacity-50" />
        <span>{kicker}</span>
      </div>
      <h2 className="font-display text-[1.7rem] font-bold leading-[1.12] tracking-tight sm:text-4xl">{title}</h2>
      <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[var(--text-soft)] sm:text-[0.95rem]">{description}</p>
    </motion.div>
  );
}

/** Statuskennzeichnung je Datenpunkt: Live, Snapshot oder Veraltet. */
export function DataBadge({ symbol, className }: { symbol?: string; className?: string }) {
  const { live, freshness } = useDashboard();
  const quote = symbol ? live?.[symbol] : undefined;
  if (quote) {
    return (
      <span className={cn('chip', className)} title={`Live-Kurs ${quote.symbol} um ${new Date(quote.at).toLocaleTimeString('de-CH', { timeZone: 'Europe/Zurich' })} Uhr`}>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        Live
      </span>
    );
  }
  if (freshness === 'stale') {
    return (
      <span className={cn('chip', className)} style={{ color: 'var(--loss)' }} title="Der Snapshot ist älter als 20 Stunden">
        <Clock size={12} strokeWidth={2} />
        Veraltet
      </span>
    );
  }
  return (
    <span className={cn('chip', className)} title="Wert aus dem eingebetteten Snapshot">
      <Database size={12} strokeWidth={1.8} />
      Snapshot
    </span>
  );
}

export function SourceLine({ children, href, className }: { children: ReactNode; href?: string; className?: string }) {
  return (
    <p className={cn('mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-[var(--text-faint)]', className)}>
      <BookOpenText size={12} strokeWidth={1.8} className="flex-none" />
      <span>{children}</span>
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline">
          Quelle
          <ArrowUpRight size={11} strokeWidth={2} />
        </a>
      )}
    </p>
  );
}

type Tone = 'gain' | 'loss' | 'accent' | 'neutral' | 'warn';

const toneColor: Record<Tone, string> = {
  gain: 'var(--gain)',
  loss: 'var(--loss)',
  accent: 'var(--accent)',
  neutral: 'var(--text)',
  warn: '#b45309',
};

export function Stat({
  label,
  value,
  sub,
  tone = 'neutral',
  icon: Icon,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
  icon?: typeof Info;
  className?: string;
}) {
  return (
    <div className={cn('card-flat p-3.5 sm:p-4', className)}>
      <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)] sm:text-[11px]">
        {Icon && <Icon size={13} strokeWidth={1.8} className="flex-none" />}
        <span className="truncate">{label}</span>
      </div>
      <div className="tnum mt-1.5 text-lg font-bold leading-tight sm:text-[1.35rem]" style={{ color: tone !== 'neutral' ? toneColor[tone] : undefined }}>
        {value}
      </div>
      {sub && <div className="mt-1 text-[11px] leading-snug text-[var(--text-soft)] sm:text-xs">{sub}</div>}
    </div>
  );
}

/** Farbige Änderungsanzeige. Entweder `fraction` (0.012) oder `percent` (1.2). */
export function Delta({
  fraction,
  percent,
  decimals = 2,
  className,
  showIcon = true,
  suffix = '',
}: {
  fraction?: number | null;
  percent?: number | null;
  decimals?: number;
  className?: string;
  showIcon?: boolean;
  suffix?: string;
}) {
  let value: number | null | undefined = null;
  let text: string;
  if (fraction !== undefined) {
    value = fraction;
    text = formatPercent(fraction, decimals, true);
  } else {
    value = percent;
    text = formatPercentRaw(percent, decimals, true);
  }
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return <span className={cn('tnum inline-flex items-center gap-1 text-[var(--text-faint)]', className)}>n. v.</span>;
  }
  const positive = value > 0;
  const negative = value < 0;
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : Minus;
  const color = positive ? 'var(--gain)' : negative ? 'var(--loss)' : 'var(--text-soft)';
  return (
    <span className={cn('tnum inline-flex flex-nowrap items-center gap-0.5 whitespace-nowrap font-bold', className)} style={{ color }}>
      {showIcon && <Icon size={14} strokeWidth={2.2} className="flex-none" />}
      <span className="whitespace-nowrap">
        {text}
        {suffix}
      </span>
    </span>
  );
}

export interface ToggleOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

export function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
}: {
  options: ToggleOption<T>[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-xl font-semibold transition-all duration-200',
              size === 'sm' ? 'px-2.5 py-1 text-[11px] sm:text-xs' : 'px-3 py-1.5 text-xs sm:text-[0.82rem]',
              active
                ? 'bg-[var(--accent)] text-white shadow-[0_6px_16px_-8px_var(--accent)] dark:text-[#10152b]'
                : 'text-[var(--text-soft)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Note({ children, tone = 'info', icon: Icon }: { children: ReactNode; tone?: 'info' | 'warn'; icon?: typeof Info }) {
  const WarnIcon = tone === 'warn' ? AlertTriangle : Info;
  const Ico = Icon ?? WarnIcon;
  return (
    <div
      className="mt-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-[12.5px] leading-relaxed sm:text-[13px]"
      style={{
        borderColor: tone === 'warn' ? 'color-mix(in srgb, #b45309 30%, var(--border))' : 'var(--border)',
        background: tone === 'warn' ? 'color-mix(in srgb, #f59e0b 9%, var(--surface))' : 'var(--accent-soft)',
        color: 'var(--text-soft)',
      }}
      role="note"
    >
      <Ico size={16} strokeWidth={1.8} className="mt-0.5 flex-none" style={{ color: tone === 'warn' ? '#b45309' : 'var(--accent)' }} />
      <div>{children}</div>
    </div>
  );
}

/** Kleine beschriftete Fortschritts-/Regelzeile. */
export function Meter({ value, max, color = 'var(--accent)' }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div className="bar-grow h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

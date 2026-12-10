// Interaktiver Wasserfall der monatlichen Kursbeiträge.
// Horizontale Zeilen mit vorzeichenbehafteten Balken und genauen Werten.

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, MousePointerClick } from 'lucide-react';
import type { WaterfallRow } from '../lib/attribution';
import { formatNumber, formatPercent } from '../lib/format';
import { cn } from '../utils/cn';

interface WaterfallProps {
  rows: WaterfallRow[];
  /** Geldformatierung für die Kurswerte. */
  formatValue: (v: number) => string;
  valueSuffix?: string;
  decimals?: number;
}

export default function Waterfall({ rows, formatValue, valueSuffix = '', decimals = 2 }: WaterfallProps) {
  const deltas = useMemo(() => rows.filter((r) => r.kind === 'delta'), [rows]);
  const start = rows.find((r) => r.kind === 'start');
  const end = rows.find((r) => r.kind === 'end');
  const maxAbs = useMemo(() => Math.max(0.0001, ...deltas.map((r) => Math.abs(r.value))), [deltas]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = deltas.find((r) => r.id === selectedId) ?? deltas.reduce<WaterfallRow | null>((acc, r) => (Math.abs(r.value) > Math.abs(acc?.value ?? 0) ? r : acc), null);

  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-[var(--text-soft)]">Noch keine auswertbaren Monatsdaten vorhanden.</p>;
  }

  return (
    <div>
      {/* Zusammenfassung */}
      <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="card-flat p-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Start</div>
          <div className="tnum mt-1 truncate text-sm font-bold sm:text-lg">{start ? formatValue(start.value) : 'n. v.'}</div>
        </div>
        <div className="card-flat p-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Beiträge</div>
          <div className="tnum mt-1 text-sm font-bold sm:text-lg">{deltas.length} Monate</div>
        </div>
        <div className="card-flat p-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Aktuell</div>
          <div className="tnum mt-1 truncate text-sm font-bold sm:text-lg" style={{ color: 'var(--accent)' }}>
            {end ? formatValue(end.value) : 'n. v.'}
          </div>
        </div>
      </div>

      <div className="space-y-1">
        {deltas.map((r, i) => {
          const positive = r.value >= 0;
          const widthPct = (Math.abs(r.value) / maxAbs) * 50;
          const active = selected?.id === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              aria-pressed={active}
              className={cn(
                'grid w-full grid-cols-[76px_1fr_auto] items-center gap-2 rounded-xl px-2 py-2 text-left transition-colors sm:grid-cols-[96px_1fr_150px] sm:gap-4 sm:px-3',
                active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]',
              )}
            >
              <span className="text-[11.5px] font-bold text-[var(--text-soft)] sm:text-xs">{r.label}</span>
              <span className="relative block h-7 overflow-hidden rounded-lg bg-[var(--surface-2)]">
                <span className="absolute bottom-0 top-0 left-1/2 w-px bg-[var(--border-strong)]" />
                <motion.span
                  className="absolute top-1 bottom-1 rounded-md"
                  style={{
                    background: positive ? 'color-mix(in srgb, var(--gain) 82%, transparent)' : 'color-mix(in srgb, var(--loss) 82%, transparent)',
                    [positive ? 'left' : 'right']: '50%',
                    transformOrigin: positive ? 'left center' : 'right center',
                  }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${widthPct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: Math.min(i * 0.05, 0.4), ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
              <span className="flex items-center justify-end gap-1.5">
                <span className="tnum text-[12.5px] font-bold sm:text-sm" style={{ color: positive ? 'var(--gain)' : 'var(--loss)' }}>
                  {positive ? '+' : ''}
                  {formatNumber(r.value, decimals)}
                  {valueSuffix}
                </span>
                {r.pct !== null && (
                  <span className="tnum hidden w-16 justify-end text-[11px] font-semibold text-[var(--text-faint)] sm:inline-flex">
                    {formatPercent(r.pct, 2, true)}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {selected && (
        <motion.div
          key={selected.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-[12.5px] leading-relaxed text-[var(--text-soft)]"
        >
          {selected.value >= 0 ? (
            <ArrowUpRight size={17} strokeWidth={1.9} className="mt-0.5 flex-none" style={{ color: 'var(--gain)' }} />
          ) : (
            <ArrowDownRight size={17} strokeWidth={1.9} className="mt-0.5 flex-none" style={{ color: 'var(--loss)' }} />
          )}
          <div>
            <strong className="font-bold text-[var(--text)]">{selected.label}:</strong> Der Kursbeitrag je Anteil betrug{' '}
            <strong className="tnum font-bold" style={{ color: selected.value >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
              {selected.value >= 0 ? '+' : ''}
              {formatNumber(selected.value, decimals)}
              {valueSuffix} ({formatPercent(selected.pct ?? 0, 2, true)})
            </strong>
            . Berechnet aus den monatlichen Schlusskursen der SIX-Notierung (VWRA.SW).
          </div>
        </motion.div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--text-faint)]">
        <MousePointerClick size={13} strokeWidth={1.8} />
        Tipp: Wählen Sie eine Zeile aus, um die genaue Veränderung zu sehen.
      </p>
    </div>
  );
}

// Laufband mit den wichtigsten Kursen (VWRA in CHF an erster Stelle).
// Startet automatisch, die Pause wird im Browser gespeichert.

import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { useDashboard } from '../store';
import { formatPrice } from '../lib/format';
import { cn } from '../utils/cn';

interface TickItem {
  key: string;
  symbol: string;
  label: string;
  price: number | null;
  decimals: number;
  changePct: number | null;
  ccy: string;
}

function changeFromSeries(daily: { c: number }[]): number | null {
  if (daily.length < 2) return null;
  const a = daily[daily.length - 2].c;
  const b = daily[daily.length - 1].c;
  return a > 0 ? (b / a - 1) * 100 : null;
}

export default function TickerTape() {
  const { snapshot, live, tickerPlaying, toggleTicker } = useDashboard();
  const reduced = useReducedMotion();

  const items = useMemo<TickItem[]>(() => {
    const s = snapshot;
    const mk = (key: string, symbol: string, label: string, price: number | null, decimals: number, fallbackChange: number | null, ccy: string): TickItem => {
      const q = live?.[symbol];
      return {
        key,
        symbol,
        label,
        price: q?.price ?? price,
        decimals,
        changePct: q?.changePct ?? fallbackChange,
        ccy: q?.currency ?? ccy,
      };
    };
    const list: TickItem[] = [
      mk('etf', 'VWRA.SW', 'VWRA · Vanguard All-World (SIX CHF)', s.etf.daily.at(-1)?.c ?? s.etf.meta?.price ?? null, 2, changeFromSeries(s.etf.daily), s.etf.ccy),
    ];
    const meta: [string, string, number][] = [
      ['SMI', 'SMI', 2],
      ['SPI', 'SPI (CHSPI)', 2],
      ['ACWI', 'ACWI · MSCI ACWI', 2],
      ['SPX', 'S&P 500', 2],
      ['NDX', 'Nasdaq 100', 2],
      ['SX5E', 'Euro Stoxx 50', 2],
      ['N225', 'Nikkei 225', 0],
      ['EEM', 'EEM · Schwellenländer', 2],
    ];
    for (const [key, label, dec] of meta) {
      const series = s.series[key];
      if (!series) continue;
      list.push(mk(key, series.yahoo ?? key, label, series.meta?.price ?? series.daily.at(-1)?.c ?? null, dec, changeFromSeries(series.daily), series.ccy));
    }
    for (const [key, label] of [
      ['CHF', 'EUR/CHF'],
      ['USD', 'EUR/USD'],
      ['JPY', 'EUR/JPY'],
    ] as const) {
      const fx = s.fx[key];
      if (!fx) continue;
      list.push(mk(`fx-${key}`, fx.pair.replace('/', ''), label, fx.latest ?? fx.daily.at(-1)?.c ?? null, key === 'JPY' ? 2 : 4, changeFromSeries(fx.daily), key));
    }
    return list;
  }, [snapshot, live]);

  const renderItem = (it: TickItem, hidden = false) => {
    const positive = (it.changePct ?? 0) > 0;
    const negative = (it.changePct ?? 0) < 0;
    return (
      <a
        key={`${it.key}-${hidden ? 'b' : 'a'}`}
        href="#vergleich"
        tabIndex={hidden ? -1 : 0}
        aria-hidden={hidden || undefined}
        className="group inline-flex items-center gap-2 border-r border-[var(--border)] px-4 py-2 transition-colors hover:bg-[var(--accent-soft)]"
        title={`${it.label}: zur Vergleichsansicht springen`}
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-soft)] group-hover:text-[var(--accent)]">{it.label}</span>
        <span className="tnum text-[12.5px] font-bold">
          {it.price === null ? 'n. v.' : formatPrice(it.price, it.decimals)}
          <span className="ml-1 text-[10px] font-semibold text-[var(--text-faint)]">{it.ccy}</span>
        </span>
        {it.changePct !== null && (
          <span className="tnum inline-flex items-center gap-0.5 text-[11.5px] font-bold" style={{ color: positive ? 'var(--gain)' : negative ? 'var(--loss)' : 'var(--text-faint)' }}>
            {positive ? <ArrowUpRight size={13} strokeWidth={2.2} /> : negative ? <ArrowDownRight size={13} strokeWidth={2.2} /> : <Minus size={13} strokeWidth={2.2} />}
            {formatPrice(Math.abs(it.changePct), 2)} %
          </span>
        )}
      </a>
    );
  };

  return (
    <div className="ticker-wrap no-print relative z-30 border-y border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-strong)_88%,transparent)] backdrop-blur-md">
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={toggleTicker}
          className="flex flex-none items-center gap-1.5 border-r border-[var(--border)] px-3 text-[var(--text-soft)] transition-colors hover:text-[var(--accent)]"
          aria-label={tickerPlaying ? 'Ticker pausieren (Leertaste)' : 'Ticker starten (Leertaste)'}
          title={tickerPlaying ? 'Ticker pausieren (Leertaste)' : 'Ticker starten (Leertaste)'}
        >
          {tickerPlaying ? <Pause size={14} strokeWidth={2} /> : <Play size={14} strokeWidth={2} />}
          <span className="hidden text-[10.5px] font-bold uppercase tracking-widest sm:inline">Ticker</span>
        </button>
        {reduced ? (
          <div className="no-scrollbar flex flex-1 overflow-x-auto">{items.map((it) => renderItem(it))}</div>
        ) : (
          <div className="ticker-mask flex-1">
            <div className={cn('ticker-track', !tickerPlaying && 'is-paused')}>
              <div className="ticker-group">{items.map((it) => renderItem(it))}</div>
              <div className="ticker-group" aria-hidden="true">
                {items.map((it, idx) => (idx >= 0 ? renderItem(it, true) : null))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

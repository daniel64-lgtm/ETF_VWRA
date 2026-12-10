// Abschnitt 05: Wertentwicklung im Vergleich (normierte Linien),
// Drawdown-Diagramm und Langfristansicht über 5 Jahre / Max für Vanguard VWRA (CHF).

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LineChart as LineChartIcon, TrendingDown } from 'lucide-react';
import { useDashboard } from '../store';
import { alignUnion, maxDrawdown, normalize, totalReturn } from '../lib/stats';
import { convertSeriesHistory } from '../lib/currency';
import { formatNumber, formatPercent } from '../lib/format';
import { Card, DataBadge, Delta, Note, SectionHeader, SourceLine, ToggleGroup, type ToggleOption } from './ui';
import LineChart, { CHART_PALETTE_DARK, CHART_PALETTE_LIGHT } from './LineChart';
import Expandable from './Expandable';
import type { PricePoint } from '../types';
import { cn } from '../utils/cn';

type RangeKey = '6M' | '1Y' | '3Y' | '5Y' | 'MAX';
type ModeKey = 'perf' | 'dd';

const RANGE_OPTIONS: ToggleOption<RangeKey>[] = [
  { value: '6M', label: '6 M' },
  { value: '1Y', label: '1 J' },
  { value: '3Y', label: '3 J' },
  { value: '5Y', label: '5 J' },
  { value: 'MAX', label: 'Max' },
];
const MODE_OPTIONS: ToggleOption<ModeKey>[] = [
  { value: 'perf', label: 'Wertentwicklung' },
  { value: 'dd', label: 'Drawdown' },
];
const RANGE_DAYS: Record<RangeKey, number> = { '6M': 182, '1Y': 365, '3Y': 1095, '5Y': 1825, MAX: 99999 };

const ALL_KEYS = ['ETF', 'SMI', 'SPI', 'ACWI', 'SPX', 'NDX', 'SX5E', 'N225', 'EEM'] as const;
type SeriesKey = (typeof ALL_KEYS)[number];

const SHORT_LABEL: Record<SeriesKey, string> = {
  ETF: 'VWRA (SIX CHF)',
  SMI: 'SMI (CHF)',
  SPI: 'SPI (CHSPI)',
  ACWI: 'MSCI ACWI',
  SPX: 'S&P 500',
  NDX: 'Nasdaq 100',
  SX5E: 'Euro Stoxx 50',
  N225: 'Nikkei 225',
  EEM: 'Emerging Mkts',
};

function sliceDays(points: PricePoint[], range: RangeKey): PricePoint[] {
  if (range === 'MAX' || points.length === 0) return points;
  const last = points[points.length - 1].d;
  const cutoff = new Date(`${last}T00:00:00Z`).getTime() - RANGE_DAYS[range] * 86_400_000;
  return points.filter((p) => new Date(`${p.d}T00:00:00Z`).getTime() >= cutoff);
}

export default function Performance() {
  const { snapshot, currency, theme } = useDashboard();
  const palette = theme === 'dark' ? CHART_PALETTE_DARK : CHART_PALETTE_LIGHT;
  const [selected, setSelected] = useState<SeriesKey[]>(['ETF', 'SMI', 'ACWI', 'SPX']);
  const [range, setRange] = useState<RangeKey>('1Y');
  const [mode, setMode] = useState<ModeKey>('perf');

  const rawOf = (key: SeriesKey): { points: PricePoint[]; ccy: string } => {
    if (key === 'ETF') return { points: snapshot.etf.daily, ccy: snapshot.etf.ccy };
    const s = snapshot.series[key];
    return { points: s?.daily ?? [], ccy: s?.ccy ?? 'CHF' };
  };

  const converted = useMemo(() => {
    const map = {} as Record<SeriesKey, PricePoint[]>;
    for (const key of ALL_KEYS) {
      const raw = rawOf(key);
      map[key] = sliceDays(convertSeriesHistory(raw.points, raw.ccy, currency, snapshot.fx), range);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, currency, range]);

  const chartData = useMemo(() => {
    const entries = selected.map((key) => ({ key, points: converted[key] }));
    if (mode === 'perf') {
      const norm = entries.map((e) => ({ key: e.key, points: normalize(e.points, 100) }));
      const aligned = alignUnion(norm);
      return { dates: aligned.dates, lines: aligned.columns as Record<string, (number | null)[]> };
    }
    const ddEntries: { key: string; points: PricePoint[] }[] = entries.map((e) => ({
      key: e.key,
      points: maxDrawdown(e.points).series.map((p) => ({ d: p.d, c: p.dd * 100 })),
    }));
    const aligned = alignUnion(ddEntries);
    return { dates: aligned.dates, lines: aligned.columns };
  }, [selected, converted, mode]);

  const toggleKey = (key: SeriesKey) => {
    setSelected((prev) => {
      if (prev.includes(key)) return prev.length === 1 ? prev : prev.filter((k) => k !== key);
      return [...prev, key];
    });
  };

  return (
    <section id="vergleich" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="05"
        kicker="Wertentwicklung im Vergleich"
        title="Vanguard VWRA (CHF), Schweizer Markt und Weltindizes"
        description="Alle Reihen werden im Performance-Modus auf 100 normiert und historisch in die gewählte Anzeigewährung umgerechnet. Der Drawdown-Modus zeigt die prozentualen Rücksetzer vom jeweiligen Höchststand."
      />

      <Card>
        <div className="mb-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {ALL_KEYS.map((key, i) => {
              const active = selected.includes(key);
              const color = palette[i % palette.length];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleKey(key)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition-all sm:text-xs',
                    active
                      ? 'border-transparent text-white shadow-sm dark:text-[#10152b]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)]',
                  )}
                  style={active ? { background: color } : undefined}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: active ? 'currentColor' : color }} />
                  {SHORT_LABEL[key]}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup options={MODE_OPTIONS} value={mode} onChange={setMode} ariaLabel="Darstellungsmodus" size="sm" />
            <ToggleGroup options={RANGE_OPTIONS} value={range} onChange={setRange} ariaLabel="Zeitraum Vergleich" size="sm" />
          </div>
        </div>

        <Expandable title={mode === 'perf' ? 'Wertentwicklung im Vergleich (normiert)' : 'Drawdown im Vergleich'}>
          <LineChart
            dates={chartData.dates}
            height={380}
            showZero={mode === 'dd'}
            yTickCount={5}
            series={selected.map((key) => ({
              key,
              label: SHORT_LABEL[key],
              values: chartData.lines[key] ?? [],
              color: palette[ALL_KEYS.indexOf(key) % palette.length],
              dashed: key === 'SPX' || key === 'ACWI',
            }))}
            formatY={(v) => (mode === 'dd' ? `${formatNumber(v, 0)} %` : formatNumber(v, 0))}
            formatTip={(v) => (mode === 'dd' ? formatPercent(v / 100, 2, true) : `${formatNumber(v, 1)} (Start 100)`)}
            ariaLabel={mode === 'perf' ? 'Normierter Wertentwicklungsvergleich' : 'Drawdown-Vergleich in Prozent'}
          />
        </Expandable>

        <motion.div layout className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {selected.map((key) => {
            const ret = totalReturn(converted[key]);
            return (
              <div key={`ret-${key}`} className="card-flat flex items-center justify-between gap-2 px-3.5 py-3">
                <span className="flex min-w-0 items-center gap-2 text-[11.5px] font-bold text-[var(--text-soft)] sm:text-xs">
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: palette[ALL_KEYS.indexOf(key) % palette.length] }} />
                  <span className="truncate">{SHORT_LABEL[key]}</span>
                </span>
                <Delta fraction={ret} decimals={1} className="text-[12.5px] sm:text-sm" />
              </div>
            );
          })}
        </motion.div>

        <div className="mt-4 flex items-center gap-2 text-[11.5px] text-[var(--text-faint)]">
          {mode === 'perf' ? <LineChartIcon size={14} strokeWidth={1.8} /> : <TrendingDown size={14} strokeWidth={1.8} />}
          {mode === 'perf'
            ? 'Normierte Gesamtrendite ab dem ersten verfügbaren Kurs der jeweiligen Reihe im gewählten Fenster.'
            : 'Drawdown = Rückgang vom jeweiligen gleitenden Höchststand; 0 % bedeutet auf einem neuen Hoch.'}
          <DataBadge symbol="VWRA.SW" className="ml-auto" />
        </div>

        <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">
          Daten: Yahoo Finance (VWRA.SW in CHF an der SIX, ^SSMI, CHSPI.SW, ACWI, ^GSPC, ^NDX, ^STOXX50E, ^N225, EEM). Historische Währungsumrechnung in{' '}
          {currency} über die FX-Reihen des Snapshots.
        </SourceLine>

        {(range === '3Y' || range === '5Y' || range === 'MAX') && (
          <Note>
            Die SIX-CHF-Handelslinie VWRA.SW beginnt in der Yahoo-Finance-Historie am 14.04.2025 (die Anteilsklasse selbst wurde am 23.07.2019 aufgelegt). In
            den Mehrjahresfenstern (3 J / 5 J / Max) reichen die Vergleichsindizes daher weiter zurück als die SIX-Linie.
          </Note>
        )}
      </Card>
    </section>
  );
}

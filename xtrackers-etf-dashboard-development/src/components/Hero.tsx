// Abschnitt 01 (Kopf mit CHF-Kurs von Vanguard VWRA) und Abschnitt 03 (Kursverlauf).

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarRange, ShieldCheck, TrendingUp } from 'lucide-react';
import { useDashboard } from '../store';
import { FUND_ISIN, FUND_NAME, FUND_VALOR, FUND_WKN, DISCLAIMER_SHORT } from '../lib/text';
import { convertSeriesHistory, convertValue } from '../lib/currency';
import { computeQuickStats, totalReturn } from '../lib/stats';
import { formatDate, formatMoney, formatNumber, formatPercent } from '../lib/format';
import { Card, DataBadge, Delta, Note, SectionHeader, SourceLine, Stat, ToggleGroup, type ToggleOption } from './ui';
import LineChart, { CHART_PALETTE_LIGHT, CHART_PALETTE_DARK } from './LineChart';
import Expandable from './Expandable';

type RangeKey = '1M' | '3M' | '6M' | '1Y' | 'MAX';
const RANGE_OPTIONS: ToggleOption<RangeKey>[] = [
  { value: '1M', label: '1 M' },
  { value: '3M', label: '3 M' },
  { value: '6M', label: '6 M' },
  { value: '1Y', label: '1 J' },
  { value: 'MAX', label: 'Max' },
];
const RANGE_DAYS: Record<RangeKey, number> = { '1M': 30, '3M': 91, '6M': 182, '1Y': 365, MAX: 99999 };

function sliceRange<T extends { d: string }>(points: T[], range: RangeKey): T[] {
  if (range === 'MAX' || points.length === 0) return points;
  const last = points[points.length - 1].d;
  const cutoff = new Date(`${last}T00:00:00Z`).getTime() - RANGE_DAYS[range] * 86_400_000;
  return points.filter((p) => new Date(`${p.d}T00:00:00Z`).getTime() >= cutoff);
}

export default function Hero() {
  const { snapshot, currency, live } = useDashboard();
  const etf = snapshot.etf;

  const converted = useMemo(() => convertSeriesHistory(etf.daily, etf.ccy, currency, snapshot.fx), [etf.daily, etf.ccy, currency, snapshot.fx]);
  const stats = useMemo(() => computeQuickStats(converted, etf.meta), [converted, etf.meta]);
  const liveQuote = live?.['VWRA.SW'];
  const rawPrice = liveQuote?.price ?? etf.daily[etf.daily.length - 1]?.c ?? etf.meta?.price ?? 0;
  const displayPrice = liveQuote ? convertValue(rawPrice, liveQuote.currency ?? etf.ccy, currency, snapshot.fx) : converted[converted.length - 1]?.c ?? 0;

  const low52 = etf.meta?.low52 ? convertValue(etf.meta.low52, etf.ccy, currency, snapshot.fx) : null;
  const high52 = etf.meta?.high52 ? convertValue(etf.meta.high52, etf.ccy, currency, snapshot.fx) : null;

  return (
    <section id="kopf" className="section-anchor pt-6 sm:pt-10">
      <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="chip chip-active">
            <TrendingUp size={13} strokeWidth={2} />
            VWRA.SW · SIX CHF
          </span>
          <span className="chip tnum">ISIN {FUND_ISIN}</span>
          <span className="chip tnum">Valor {FUND_VALOR}</span>
          <span className="chip tnum">WKN {FUND_WKN}</span>
          <DataBadge symbol="VWRA.SW" />
        </div>

        <div className="grid items-end gap-7 lg:grid-cols-[1.55fr_1fr]">
          <div>
            <h1 className="font-display text-[2.05rem] font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.35rem]">{FUND_NAME}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-soft)] sm:text-[0.98rem]">
              Der thesaurierende Welt-ETF von Vanguard an der Schweizer Börse SIX Swiss Exchange in Schweizer Franken (VWRA, Valor {FUND_VALOR}): rund
              3'821 gehaltene Unternehmen aus Industrie- und Schwellenländern, laufende Kosten 0,14 % p.a. Dieses Dashboard dient ausschliesslich der
              sachlichen Information für Privatanleger.
            </p>

            <div className="mt-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-faint)]">
                SIX-Schlusskurs (VWRA.SW) in {currency} · Stand {formatDate(snapshot.dataDate)}
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <span className="shimmer-text tnum text-[2.9rem] font-extrabold leading-none sm:text-6xl">
                  {formatNumber(displayPrice, 2)} <span className="text-[0.42em] font-bold tracking-wide text-[var(--text-soft)]">{currency}</span>
                </span>
                <Delta fraction={stats.dayChangePct} className="text-lg sm:text-xl" />
                {stats.dayChange !== null && (
                  <span className="tnum text-sm font-semibold text-[var(--text-soft)]">
                    ({stats.dayChange >= 0 ? '+' : ''}
                    {formatNumber(stats.dayChange, 2)} {currency} gegenüber letztem Schlusskurs)
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--text-faint)]">
                <span>Datenquelle Kurs: Yahoo Finance / SIX Swiss Exchange (VWRA.SW in CHF)</span>
                <span>Fondsdaten: Vanguard Factsheet, Stand {snapshot.fund.aumDate}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <Stat label="Tagesveränderung" value={<Delta fraction={stats.dayChangePct} />} icon={TrendingUp} />
            <Stat label="Rendite 1 Jahr" value={<Delta fraction={stats.ret1y} />} sub={`in ${currency} gerechnet`} icon={CalendarRange} />
            <Stat label="Volatilität annual." value={formatPercent(stats.volAnnual, 1)} sub="252 Handelstage, SIX-Reihe" />
            <Stat label="Max. Drawdown" value={formatPercent(stats.mdd, 1)} tone="loss" sub="stärkster Rückgang im Datenstand" />
            {low52 !== null && high52 !== null && (
              <Stat
                className="col-span-2"
                label={`52-Wochen-Spanne SIX (${currency})`}
                value={`${formatNumber(low52, 2)} bis ${formatNumber(high52, 2)} ${currency}`}
                sub={`Anteilsklasse aufgelegt am ${snapshot.fund.inception} · TER 0,14 % p.a.`}
              />
            )}
          </div>
        </div>

        <Note>
          <ShieldCheck size={16} strokeWidth={1.8} className="mr-1 inline" />
          {DISCLAIMER_SHORT} An der SIX wird VWRA direkt in CHF gehandelt; die Basiswährung des Fonds ist USD (nicht währungsgesichert).
        </Note>
      </motion.div>
    </section>
  );
}

export function KursverlaufSection() {
  const { snapshot, currency, theme } = useDashboard();
  const [range, setRange] = useState<RangeKey>('1Y');
  const palette = theme === 'dark' ? CHART_PALETTE_DARK : CHART_PALETTE_LIGHT;

  const converted = useMemo(
    () => convertSeriesHistory(snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx),
    [snapshot.etf.daily, snapshot.etf.ccy, snapshot.fx, currency],
  );
  const sliced = useMemo(() => sliceRange(converted, range), [converted, range]);
  const rangeReturn = totalReturn(sliced);
  const stats = useMemo(() => computeQuickStats(converted), [converted]);

  const chartSeries = [
    {
      key: 'ETF',
      label: `VWRA.SW (${currency})`,
      values: sliced.map((p) => p.c),
      color: palette[0],
    },
  ];

  return (
    <section id="verlauf" className="section-anchor scroll-mt-24">
      <Card className="overflow-hidden">
        <SectionHeader
          index="03"
          kicker="Kursverlauf"
          title="Kursverlauf von Vanguard VWRA"
          description="Tägliche Schlusskurse der SIX-Notierung VWRA.SW in CHF (bzw. historisch umgerechnet in die gewählte Anzeigewährung). Fahren Sie über das Diagramm, um einzelne Handelstage abzulesen."
        />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup options={RANGE_OPTIONS} value={range} onChange={setRange} ariaLabel="Zeitraum des Kursverlaufs" />
          <DataBadge symbol="VWRA.SW" />
        </div>

        <Expandable title={`Kursverlauf Vanguard VWRA · ${RANGE_OPTIONS.find((o) => o.value === range)?.label ?? ''}`}>
          <LineChart
            dates={sliced.map((p) => p.d)}
            series={chartSeries}
            height={360}
            areaFirst
            ariaLabel="Kursverlauf des Vanguard FTSE All-World UCITS ETF (VWRA)"
            formatY={(v) => formatNumber(v, 1)}
            formatTip={(v) => formatMoney(v, currency, 2)}
          />
        </Expandable>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <Stat label={`Rendite (${RANGE_OPTIONS.find((o) => o.value === range)?.label})`} value={<Delta fraction={rangeReturn} />} />
          <Stat label="1 Monat" value={<Delta fraction={stats.ret1m} />} />
          <Stat label="Seit Jahresbeginn" value={<Delta fraction={stats.retYtd} />} />
          <Stat label="1 Jahr" value={<Delta fraction={stats.ret1y} />} />
        </div>

        <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">
          Kurse: Yahoo Finance Chart API (VWRA.SW, SIX Swiss Exchange in CHF), Schlusskurse; bei Wahl von EUR oder USD taggenaue Umrechnung über die FX-Reihen
          des Snapshots.
        </SourceLine>
      </Card>
    </section>
  );
}

// Abschnitt 07: Sparplan-Rechner für Vanguard VWRA (SIX CHF) mit echten
// historischen Monatsrenditen und Benchmark-Vergleich (SMI, MSCI ACWI, S&P 500).

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, PiggyBank, Scale } from 'lucide-react';
import { useDashboard } from '../store';
import { simulateSavings } from '../lib/stats';
import { convertSeriesHistory } from '../lib/currency';
import { formatMoney, formatPercent, monthLabel } from '../lib/format';
import { Card, Note, SectionHeader, SourceLine, ToggleGroup, type ToggleOption } from './ui';
import { cn } from '../utils/cn';

type MonthsKey = '3' | '6' | '12';
type BenchKey = 'SMI' | 'ACWI' | 'SPX';
const MONTH_OPTIONS: ToggleOption<MonthsKey>[] = [
  { value: '3', label: '3 Monate' },
  { value: '6', label: '6 Monate' },
  { value: '12', label: '12 Monate' },
];
const BENCH_OPTIONS: ToggleOption<BenchKey>[] = [
  { value: 'SMI', label: 'SMI (CHF)' },
  { value: 'ACWI', label: 'MSCI ACWI' },
  { value: 'SPX', label: 'S&P 500' },
];
const QUICK_AMOUNTS = [100, 200, 500, 1000];

export default function SavingsPlan() {
  const { snapshot, currency } = useDashboard();
  const [amount, setAmount] = useState(200);
  const [monthsKey, setMonthsKey] = useState<MonthsKey>('12');
  const [bench, setBench] = useState<BenchKey>('SMI');

  const etfConv = useMemo(() => convertSeriesHistory(snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx), [snapshot, currency]);
  const benchSeries = snapshot.series[bench];
  const benchConv = useMemo(
    () => (benchSeries ? convertSeriesHistory(benchSeries.daily, benchSeries.ccy, currency, snapshot.fx) : []),
    [benchSeries, snapshot.fx, currency],
  );

  const result = useMemo(() => simulateSavings(etfConv, benchConv, amount, Number(monthsKey) as 3 | 6 | 12), [etfConv, benchConv, amount, monthsKey]);

  const etfGain = result.etfValue !== null ? result.etfValue - result.contributions : null;
  const benchGain = result.benchValue !== null ? result.benchValue - result.contributions : null;
  const maxEnd = Math.max(result.etfValue ?? 0, result.benchValue ?? 0, result.contributions);
  const benchLabel = bench === 'SMI' ? 'SMI (CHF)' : bench;

  return (
    <section id="sparplan" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="07"
        kicker="Sparplan-Rechner"
        title="Was ein monatlicher VWRA-Sparplan historisch bewirkt hätte"
        description="Keine Zukunftsprognose: Der Rechner spielt die echten Monatsrenditen von Vanguard VWRA an der SIX nach. Sie zahlen monatlich den gewählten Betrag ein; verglichen wird mit denselben Kalendermonaten des gewählten Referenzindex."
      />

      <div className="grid gap-5 lg:grid-cols-[350px_1fr]">
        <Card className="h-fit">
          <label htmlFor="savings-amount" className="flex items-center justify-between text-sm font-bold">
            <span className="flex items-center gap-2">
              <PiggyBank size={16} strokeWidth={1.8} className="text-[var(--accent)]" />
              Monatlicher Betrag
            </span>
            <span className="tnum rounded-xl bg-[var(--accent-soft)] px-2.5 py-1 text-[var(--accent)]">{formatMoney(amount, currency, 0)}</span>
          </label>
          <input
            id="savings-amount"
            type="range"
            min={50}
            max={2000}
            step={10}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="range-input mt-4"
            aria-valuetext={`${amount} ${currency} monatlich`}
          />
          <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-[var(--text-faint)]">
            <span>50 {currency}</span>
            <span>2'000 {currency}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAmount(a)}
                className={cn('chip transition-colors', amount === a && 'chip-active')}
                aria-pressed={amount === a}
              >
                {a.toLocaleString('de-CH')}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <div className="mb-2 text-sm font-bold">Zeitraum</div>
            <ToggleGroup options={MONTH_OPTIONS} value={monthsKey} onChange={setMonthsKey} ariaLabel="Sparplan-Zeitraum" className="w-full [&>button]:flex-1" />
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold">
              <Scale size={15} strokeWidth={1.8} className="text-[var(--accent)]" />
              Benchmark
            </div>
            <ToggleGroup options={BENCH_OPTIONS} value={bench} onChange={setBench} ariaLabel="Benchmark wählen" className="w-full [&>button]:flex-1" />
          </div>
        </Card>

        <Card>
          {!result.enoughHistory && (
            <Note tone="warn" icon={AlertTriangle}>
              <strong className="font-bold">Kurze Kurshistorie:</strong> Für {result.requestedMonths} Monate liegen erst {result.usedMonths} abgeschlossene
              Monatsrenditen vor. Die Simulation rechnet mit dem tatsächlich verfügbaren Zeitraum
              {result.startMonth ? ` (${monthLabel(result.startMonth)} bis ${result.endMonth ? monthLabel(result.endMonth) : 'heute'})` : ''}.
            </Note>
          )}

          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <div className="card-flat p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Einzahlungen</div>
              <div className="tnum mt-1.5 text-xl font-extrabold sm:text-2xl">{formatMoney(result.contributions, currency, 0)}</div>
              <div className="mt-1 text-[11px] text-[var(--text-faint)]">
                {result.usedMonths} × {formatMoney(amount, currency, 0)}
              </div>
            </div>
            <div className="card-flat p-4" style={{ outline: '2px solid color-mix(in srgb, var(--accent) 45%, transparent)', outlineOffset: '-2px' }}>
              <div className="text-[10.5px] font-bold uppercase tracking-widest text-[var(--accent)]">VWRA-Endwert</div>
              <div className="tnum mt-1.5 text-xl font-extrabold sm:text-2xl">
                {result.etfValue !== null ? formatMoney(result.etfValue, currency, 0) : 'n. v.'}
              </div>
              <div className="mt-1 text-[11.5px] font-bold">
                {etfGain !== null && (
                  <span style={{ color: etfGain >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
                    {etfGain >= 0 ? '+' : ''}
                    {formatMoney(etfGain, currency, 0)} gegenüber Einzahlungen
                  </span>
                )}
              </div>
            </div>
            <div className="card-flat p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-widest text-[var(--text-faint)]">{benchLabel}-Endwert</div>
              <div className="tnum mt-1.5 text-xl font-extrabold sm:text-2xl">
                {result.benchValue !== null ? formatMoney(result.benchValue, currency, 0) : 'n. v.'}
              </div>
              <div className="mt-1 text-[11.5px] font-bold">
                {benchGain !== null && (
                  <span style={{ color: benchGain >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
                    {benchGain >= 0 ? '+' : ''}
                    {formatMoney(benchGain, currency, 0)} gegenüber Einzahlungen
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {[
              { label: `Einzahlungen (${result.usedMonths} M.)`, value: result.contributions, color: 'var(--text-faint)' },
              { label: 'Vanguard VWRA', value: result.etfValue ?? 0, color: 'var(--accent)' },
              { label: benchLabel, value: result.benchValue ?? 0, color: 'var(--gain)' },
            ].map((row, i) => (
              <div key={row.label}>
                <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold">
                  <span className="text-[var(--text-soft)]">{row.label}</span>
                  <span className="tnum font-bold">{formatMoney(row.value, currency, 0)}</span>
                </div>
                <div className="h-3.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: row.color }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${maxEnd > 0 ? (row.value / maxEnd) * 100 : 0}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>

          {result.etfUsed.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Verwendete VWRA-Monatsrenditen</div>
              <div className="flex flex-wrap gap-1.5">
                {result.etfUsed.map((m) => (
                  <span key={m.month} className="chip tnum" style={{ color: m.ret >= 0 ? 'var(--gain)' : 'var(--loss)' }} title={monthLabel(m.month)}>
                    {monthLabel(m.month)}: {formatPercent(m.ret, 1, true)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Note>
            Die Simulation nutzt echte historische Monatsrenditen von VWRA.SW und unterstellt Einzahlungen jeweils zum Monatsbeginn. Laufende Fondskosten
            (OCF / TER 0,14 %) sind bereits im Kurs enthalten; Courtagen, Eidgenössische Umsatzabgabe (Stempelsteuer), Depotgebühren und Einkommenssteuern
            werden nicht berücksichtigt.
          </Note>
          <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">Grundlage: eigene Berechnung aus snapshot.json (VWRA.SW, Yahoo Finance), Währung {currency}.</SourceLine>
        </Card>
      </div>
    </section>
  );
}

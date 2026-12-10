// Abschnitt 09: Rein spekulative Lognormal-Szenarien mit Anlagebetrag,
// erwarteter Rendite und optionaler Volatilität. Keine Prognose.

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, Info } from 'lucide-react';
import { useDashboard } from '../store';
import { scenarioBounds, scenarioHorizons } from '../lib/stats';
import { formatMoney, formatNumber, formatPercentRaw } from '../lib/format';
import { Card, SectionHeader, ToggleGroup, type ToggleOption } from './ui';
import LineChart from './LineChart';
import Expandable from './Expandable';
import { cn } from '../utils/cn';

export default function Forecast() {
  const { currency } = useDashboard();
  const [amount, setAmount] = useState(10_000);
  const [expected, setExpected] = useState(7);
  const [volOn, setVolOn] = useState(true);
  const [vol, setVol] = useState(18);

  const horizons = useMemo(() => scenarioHorizons(amount, expected, volOn ? vol : 0), [amount, expected, volOn, vol]);

  const cone = useMemo(() => {
    const years = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const r = expected / 100;
    const s = volOn ? vol / 100 : 0;
    const rows = years.map((y) => scenarioBounds(amount, r, s, y));
    return {
      dates: years.map((y) => `${y}`),
      low: rows.map((x) => x.low),
      mid: rows.map((x) => x.mid),
      high: rows.map((x) => x.high),
    };
  }, [amount, expected, volOn, vol]);

  const amountOptions: ToggleOption<string>[] = [
    { value: '10000', label: '10\'000' },
    { value: '50000', label: '50\'000' },
    { value: '100000', label: '100\'000' },
  ];

  return (
    <section id="szenarien" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="09"
        kicker="Zukunftsszenarien"
        title="Was ein mathematisches Modell zeigen könnte"
        description="Dieser Rechner ist eine Illustration, keine Vorhersage. Ein Lognormal-Modell übersetzt erwartete Rendite und Schwankung in mögliche Endwerte mit Unter-, Mittel- und Obergrenze (5 %, 50 %, 95 %). Echte Märkte verhalten sich häufig extremer als das Modell."
      />

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit space-y-6">
          <div>
            <label htmlFor="fc-amount" className="flex items-center justify-between text-sm font-bold">
              <span>Anlagebetrag</span>
              <span className="tnum rounded-xl bg-[var(--accent-soft)] px-2.5 py-1 text-[var(--accent)]">{formatMoney(amount, currency, 0)}</span>
            </label>
            <input id="fc-amount" type="range" min={1000} max={500000} step={500} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="range-input mt-4" />
            <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-[var(--text-faint)]">
              <span>1'000</span>
              <span>500'000 {currency}</span>
            </div>
            <div className="mt-3">
              <ToggleGroup options={amountOptions} value={String(amount)} onChange={(v) => setAmount(Number(v))} ariaLabel="Schnellbetrag" size="sm" />
            </div>
          </div>

          <div>
            <label htmlFor="fc-return" className="flex items-center justify-between text-sm font-bold">
              <span>Erwartete Jahresrendite</span>
              <span className="tnum rounded-xl bg-[var(--accent-soft)] px-2.5 py-1 text-[var(--accent)]">{formatPercentRaw(expected, 1, true)}</span>
            </label>
            <input id="fc-return" type="range" min={-5} max={12} step={0.5} value={expected} onChange={(e) => setExpected(Number(e.target.value))} className="range-input mt-4" />
            <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-[var(--text-faint)]">
              <span>−5 %</span>
              <span>0 %</span>
              <span>+12 %</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="fc-vol" className={cn('text-sm font-bold', !volOn && 'text-[var(--text-faint)]')}>
                Volatilität (optional)
              </label>
              <button
                type="button"
                role="switch"
                aria-checked={volOn}
                onClick={() => setVolOn((v) => !v)}
                className={cn('relative h-7 w-12 rounded-full border transition-colors', volOn ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--border-strong)] bg-[var(--surface-2)]')}
                aria-label="Volatilität einbeziehen"
              >
                <span className={cn('absolute top-0.5 h-5.5 w-5.5 rounded-full bg-white shadow transition-all', volOn ? 'left-[26px]' : 'left-0.5')} style={{ height: 22, width: 22, top: 2 }} />
              </button>
            </div>
            <input id="fc-vol" type="range" min={8} max={35} step={1} value={vol} disabled={!volOn} onChange={(e) => setVol(Number(e.target.value))} className="range-input mt-4 disabled:opacity-40" />
            <div className="mt-1.5 flex justify-between text-[10.5px] font-semibold text-[var(--text-faint)]">
              <span>8 %</span>
              <span className="tnum">{volOn ? `${vol} % p.a.` : 'aus (deterministisch)'}</span>
              <span>35 %</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-[12px] leading-relaxed text-[var(--text-soft)]">
            <FlaskConical size={16} strokeWidth={1.8} className="mt-0.5 flex-none text-[var(--accent)]" />
            <span>
              Modell: logarithmische Renditen normalverteilt, Drift {formatPercentRaw(expected / 100 - (volOn ? (vol / 100) ** 2 / 2 : 0), 2, true)} (Rendite minus
              Varianz/2). Perzentile 5/50/95. Keine Gebühren oder Steuern im Modell.
            </span>
          </div>
        </Card>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {horizons.map((h, i) => (
              <motion.div
                key={h.years}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                className="card card-pad"
              >
                <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-faint)]">{h.years} Jahr{h.years === 1 ? '' : 'e'}</div>
                <dl className="mt-2.5 space-y-2 text-[12px]">
                  <div>
                    <dt className="text-[var(--text-faint)]">Untergrenze (5 %)</dt>
                    <dd className="tnum text-[15px] font-extrabold" style={{ color: 'var(--loss)' }}>
                      {formatMoney(h.low, currency, 0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-faint)]">Mittel (Median)</dt>
                    <dd className="tnum text-[17px] font-extrabold text-[var(--accent)]">{formatMoney(h.mid, currency, 0)}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-faint)]">Obergrenze (95 %)</dt>
                    <dd className="tnum text-[15px] font-extrabold" style={{ color: 'var(--gain)' }}>
                      {formatMoney(h.high, currency, 0)}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            ))}
          </div>

          <Card>
            <h3 className="mb-1 font-display text-lg font-bold">Trichter der möglichen Werte über 10 Jahre</h3>
            <p className="mb-3 text-[12.5px] text-[var(--text-soft)]">Untere und obere Linie markieren das 5.- bzw. 95.-Perzentil, die mittlere Linie den Median.</p>
            <Expandable title="Szenario-Trichter (Lognormal)">
              <LineChart
                dates={cone.dates}
                height={320}
                formatX={(d) => `Jahr ${d}`}
                formatY={(v) => formatNumber(v / 1000, 0) + 'k'}
                formatTip={(v) => formatMoney(v, currency, 0)}
                series={[
                  { key: 'high', label: 'Obergrenze 95 %', values: cone.high, color: 'var(--gain)' },
                  { key: 'mid', label: 'Median', values: cone.mid, color: 'var(--accent)' },
                  { key: 'low', label: 'Untergrenze 5 %', values: cone.low, color: 'var(--loss)' },
                ]}
                ariaLabel="Szenario-Trichter über zehn Jahre"
              />
            </Expandable>
          </Card>

          <div className="flex items-start gap-2.5 rounded-2xl border p-4 text-[12.5px] leading-relaxed" style={{ borderColor: 'color-mix(in srgb, #b45309 30%, var(--border))', background: 'color-mix(in srgb, #f59e0b 8%, var(--surface))', color: 'var(--text-soft)' }}>
            <Info size={17} strokeWidth={1.8} className="mt-0.5 flex-none" style={{ color: '#b45309' }} />
            <p>
              <strong className="font-bold" style={{ color: 'var(--text)' }}>Wichtiger Hinweis:</strong> Die gezeigten Bereiche sind mathematische Konsequenzen
              der gewählten Annahmen, keine Erwartungen, keine Prognose und keine Empfehlung. Die tatsächliche Aktienentwicklung kann ausserhalb von 90 % aller
              Modellpfade liegen, inklusive dauerhafter Verluste. Historische Durchschnittsrenditen rechtfertigen keine Fortschreibung in die Zukunft.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

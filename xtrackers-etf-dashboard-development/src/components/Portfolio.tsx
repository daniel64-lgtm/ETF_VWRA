// Abschnitt 10: Portfolio-Aufteilung von Vanguard VWRA (Sektoren-Donut, Länder inkl. Schweiz, Top-10-Positionen).

import { useMemo } from 'react';
import { BadgeCheck, Building2, Globe2 } from 'lucide-react';
import { useDashboard } from '../store';
import { formatNumber } from '../lib/format';
import { Card, SectionHeader, SourceLine } from './ui';
import Expandable from './Expandable';

const SECTOR_COLORS = ['#3946d8', '#0f8a5f', '#0284c7', '#b45309', '#be185d', '#6d28d9', '#0e7490', '#4d7c0f', '#94a3b8'];

function Donut({ data }: { data: { label: string; value: number }[] }) {
  const R = 68;
  const C = 2 * Math.PI * R;
  const total = data.reduce((a, d) => a + d.value, 0);
  let acc = 0;
  return (
    <div className="relative mx-auto h-[190px] w-[190px] sm:h-[220px] sm:w-[220px]">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
        <circle cx="90" cy="90" r={R} fill="none" strokeWidth="22" style={{ stroke: 'var(--surface-2)' }} />
        {data.map((d, i) => {
          const frac = d.value / total;
          const len = frac * C;
          const offset = -acc * C;
          acc += frac;
          return (
            <circle
              key={d.label}
              cx="90"
              cy="90"
              r={R}
              fill="none"
              stroke={SECTOR_COLORS[i % SECTOR_COLORS.length]}
              strokeWidth="22"
              strokeDasharray={`${Math.max(0, len - 1.5)} ${C - len + 1.5}`}
              strokeDashoffset={offset}
              className="transition-all duration-700"
            >
              <title>{`${d.label}: ${formatNumber(d.value, 2)} %`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-extrabold sm:text-3xl">3'821</span>
        <span className="max-w-[110px] text-[10px] font-bold uppercase tracking-widest text-[var(--text-faint)]">Gehaltene Aktien</span>
      </div>
    </div>
  );
}

export default function Portfolio() {
  const { snapshot } = useDashboard();
  const sectors = snapshot.sectors;
  const regions = snapshot.regions;
  const holdings = snapshot.holdings;
  const maxRegion = useMemo(() => Math.max(...regions.map((r) => r.value)), [regions]);

  return (
    <section id="portfolio" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="10"
        kicker="Portfolio"
        title="Worin Vanguard VWRA investiert ist"
        description="Vanguard bildet den FTSE All-World Index physisch mit 3'821 von 4'203 Aktien ab (Stand 30.09.2026). Hier sehen Sie die Branchen, Länder (inklusive Schweiz) und die zehn grössten Einzelpositionen des Fonds."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
              <Building2 size={18} strokeWidth={1.8} className="text-[var(--accent)]" />
              Nach Sektoren
            </h3>
            <Expandable title="Sektoraufteilung Vanguard VWRA">
              <Donut data={sectors} />
            </Expandable>
            <ul className="mt-5 space-y-2">
              {sectors.map((s, i) => (
                <li key={s.label} className="flex items-center gap-2.5 text-[12.5px]">
                  <span className="h-3 w-3 flex-none rounded-[4px]" style={{ background: SECTOR_COLORS[i % SECTOR_COLORS.length] }} />
                  <span className="min-w-0 flex-1 truncate text-[var(--text-soft)]" title={s.source}>
                    {s.label}
                  </span>
                  <span className="tnum flex-none font-bold">{formatNumber(s.value, 2)} %</span>
                </li>
              ))}
            </ul>
            <SourceLine href="https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf">
              Quelle: Vanguard Factsheet IE00BK5BQT80 (Stand 30.09.2026 / 31.10.2026).
            </SourceLine>
          </Card>

          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
              <Globe2 size={18} strokeWidth={1.8} className="text-[var(--accent)]" />
              Nach Ländern / Märkten
            </h3>
            <div className="space-y-2.5">
              {regions.map((r, i) => (
                <div key={r.label}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-semibold text-[var(--text-soft)]" title={r.source}>
                      {r.label}
                    </span>
                    <span className="tnum flex-none font-bold">{formatNumber(r.value, 2)} %</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className="bar-grow h-full rounded-full"
                      style={{
                        width: `${(r.value / maxRegion) * 100}%`,
                        background:
                          r.label === 'Schweiz'
                            ? 'var(--gain)'
                            : i === 0
                              ? 'var(--accent)'
                              : 'color-mix(in srgb, var(--accent) 55%, var(--surface-strong))',
                        animationDelay: `${i * 40}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <SourceLine href="https://global.vanguard.com/de-de/investment-products/etf/equities/9679/ftse-all-world-ucits-etf-usd-accumulating">
              Quelle: Vanguard VWRA Produktseite / Factsheet, Stand 30.09.2026.
            </SourceLine>
          </Card>
        </div>

        <Card className="h-fit">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Top-10-Einzelpositionen</h3>
            <span className="chip tnum">Summe 25,7 %</span>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {holdings.map((h, idx) => (
              <li key={h.name} className="flex items-center gap-3 py-2.5">
                <span className="tnum w-5 flex-none text-[11px] font-extrabold text-[var(--text-faint)]">{String(idx + 1).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[13px] font-bold">
                    <span className="truncate">{h.name}</span>
                    {h.verified && <BadgeCheck size={14} strokeWidth={1.9} className="flex-none text-[var(--gain)]" />}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[var(--text-faint)]" title={h.source}>
                    {[h.country, h.sector].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <span className="tnum flex-none rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[12px] font-extrabold text-[var(--accent)]">
                  {formatNumber(h.weight, 2)} %
                </span>
              </li>
            ))}
          </ul>
          <SourceLine href="https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf">
            Vanguard Factsheet IE00BK5BQT80 per 30.09.2026: Die zehn grössten Positionen stehen zusammen für rund 25,8 % des Fondsvermögens.
          </SourceLine>
        </Card>
      </div>
    </section>
  );
}

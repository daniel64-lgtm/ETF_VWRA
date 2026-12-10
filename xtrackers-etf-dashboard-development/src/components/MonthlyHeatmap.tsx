// Abschnitt 06: Monatsrenditen-Heatmap für Vanguard VWRA (CHF), SMI, ACWI und S&P 500.

import { useMemo, useState } from 'react';
import { useDashboard } from '../store';
import { monthlyReturns } from '../lib/stats';
import { convertSeriesHistory } from '../lib/currency';
import { monthShort } from '../lib/format';
import { Card, SectionHeader, SourceLine, ToggleGroup, type ToggleOption } from './ui';
import Expandable from './Expandable';
import { cn } from '../utils/cn';

type HeatKey = 'ETF' | 'SMI' | 'ACWI' | 'SPX';
const OPTIONS: ToggleOption<HeatKey>[] = [
  { value: 'ETF', label: 'VWRA (SIX CHF)' },
  { value: 'SMI', label: 'SMI (CHF)' },
  { value: 'ACWI', label: 'MSCI ACWI' },
  { value: 'SPX', label: 'S&P 500' },
];

function cellStyle(ret: number | undefined): React.CSSProperties {
  if (ret === undefined) return { background: 'var(--surface-2)' };
  const intensity = Math.min(1, Math.abs(ret) / 0.085);
  const alpha = 0.1 + intensity * 0.62;
  return { background: `color-mix(in srgb, ${ret >= 0 ? 'var(--gain)' : 'var(--loss)'} ${(alpha * 100).toFixed(0)}%, var(--surface-strong))` };
}

export default function MonthlyHeatmap() {
  const { snapshot, currency } = useDashboard();
  const [key, setKey] = useState<HeatKey>('ETF');

  const { years, map, yearReturns, partialMonth } = useMemo(() => {
    const raw = key === 'ETF' ? snapshot.etf.daily : snapshot.series[key]?.daily ?? [];
    const ccy = key === 'ETF' ? snapshot.etf.ccy : snapshot.series[key]?.ccy ?? 'CHF';
    const converted = convertSeriesHistory(raw, ccy, currency, snapshot.fx);
    const rets = monthlyReturns(converted);
    const m = new Map<string, number>();
    const ys = new Set<number>();
    for (const r of rets) {
      m.set(r.month, r.ret);
      ys.add(r.year);
    }
    const lastDate = converted[converted.length - 1]?.d ?? '';
    const partial = Number(lastDate.slice(8, 10)) < 25 ? lastDate.slice(0, 7) : null;
    const sortedYears = [...ys].sort((a, b) => b - a);
    const yr = new Map<number, number>();
    for (const y of sortedYears) {
      let acc = 1;
      for (let mi = 0; mi < 12; mi++) {
        const v = m.get(`${y}-${String(mi + 1).padStart(2, '0')}`);
        if (v !== undefined) acc *= 1 + v;
      }
      yr.set(y, acc - 1);
    }
    return { years: sortedYears, map: m, yearReturns: yr, partialMonth: partial };
  }, [key, snapshot, currency]);

  return (
    <section id="heatmap" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="06"
        kicker="Monatsrenditen"
        title="Monatsrenditen-Heatmap"
        description="Jede Zelle zeigt die Monatsrendite in Prozent (umgerechnet in die gewählte Währung): für Vanguard VWRA (SIX CHF), den SMI, den MSCI ACWI oder den S&P 500. Die unterste Zeile zeigt die verkettete Jahresrendite."
      />
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup options={OPTIONS} value={key} onChange={setKey} ariaLabel="Reihe für die Heatmap" size="sm" />
          <div className="flex items-center gap-2 text-[10.5px] font-semibold text-[var(--text-faint)]">
            <span>-8 %</span>
            <span
              className="h-2.5 w-24 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, color-mix(in srgb, var(--loss) 72%, var(--surface-strong)), var(--surface-2), color-mix(in srgb, var(--gain) 72%, var(--surface-strong)))',
              }}
            />
            <span>+8 %</span>
          </div>
        </div>

        <Expandable title={`Monatsrenditen-Heatmap · ${OPTIONS.find((o) => o.value === key)?.label}`}>
          <div className="thin-scroll overflow-x-auto pb-1">
            <table className={cn('w-full border-separate', years.length > 2 ? 'min-w-[560px]' : 'min-w-[300px]')} style={{ borderSpacing: '4px' }}>
              <thead>
                <tr>
                  <th className="w-14 text-left text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-faint)]">Monat</th>
                  {years.map((y) => (
                    <th key={y} className="tnum text-center text-[11.5px] font-extrabold text-[var(--text-soft)] sm:text-xs">
                      {y}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 12 }, (_, mi) => (
                  <tr key={mi}>
                    <th scope="row" className="whitespace-nowrap text-left text-[10.5px] font-bold text-[var(--text-soft)] sm:text-[11.5px]">
                      {monthShort(mi)}
                    </th>
                    {years.map((y) => {
                      const ym = `${y}-${String(mi + 1).padStart(2, '0')}`;
                      const v = map.get(ym);
                      const isPartial = partialMonth === ym;
                      return (
                        <td key={y} className="p-0">
                          <div
                            className={cn(
                              'tnum flex h-9 items-center justify-center rounded-lg text-[10.5px] font-bold sm:h-10 sm:text-[12px]',
                              v === undefined && 'text-[var(--text-faint)]',
                            )}
                            style={cellStyle(v)}
                            title={
                              v === undefined
                                ? 'Keine Daten'
                                : `${monthShort(mi)} ${y}: ${(v * 100).toFixed(2).replace('.', ',')} %${isPartial ? ' (laufender Monat, unvollständig)' : ''}`
                            }
                          >
                            {v === undefined ? '·' : `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1).replace('.', ',')}`}
                            {isPartial && <span className="ml-0.5 h-1 w-1 rounded-full bg-[var(--accent)]" />}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="pt-1 text-left text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-faint)]">
                    Jahr
                  </th>
                  {years.map((y) => {
                    const yr = yearReturns.get(y);
                    return (
                      <td key={y} className="p-0">
                        <div
                          className="tnum flex h-9 items-center justify-center rounded-lg text-[10.5px] font-extrabold sm:h-10 sm:text-[12px]"
                          style={cellStyle(yr)}
                          title="Kalenderjahr (verkettete Monatsrenditen)"
                        >
                          {yr === undefined ? '·' : `${yr >= 0 ? '+' : ''}${(yr * 100).toFixed(1).replace('.', ',')}`}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Expandable>

        <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--text-faint)]">
          Hinweis: Die erste verfügbare Monatsrendite knüpft jeweils an den Schlusskurs des ersten erfassten Vormonats an. Ein Punkt neben der Zahl kennzeichnet
          den noch laufenden Monat.
        </p>
        <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">Eigene Berechnung aus den Schlusskursen (Yahoo Finance), umgerechnet in {currency}.</SourceLine>
      </Card>
    </section>
  );
}

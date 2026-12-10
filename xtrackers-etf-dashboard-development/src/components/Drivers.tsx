// Abschnitt 04: Beiträge zur Veränderung als interaktiver Monats-Wasserfall für VWRA.

import { useMemo, useState } from 'react';
import { GitCommitHorizontal } from 'lucide-react';
import { useDashboard } from '../store';
import { monthlyWaterfall, waterfallTotals } from '../lib/attribution';
import { convertSeriesHistory } from '../lib/currency';
import { formatNumber, formatPercent } from '../lib/format';
import { Card, Note, SectionHeader, SourceLine, ToggleGroup, type ToggleOption } from './ui';
import Waterfall from './Waterfall';

type CountKey = '6' | '12' | 'ALL';
const OPTIONS: ToggleOption<CountKey>[] = [
  { value: '6', label: 'Letzte 6 Monate' },
  { value: '12', label: 'Letzte 12 Monate' },
  { value: 'ALL', label: 'Alle Monate' },
];

export default function Drivers() {
  const { snapshot, currency } = useDashboard();
  const [countKey, setCountKey] = useState<CountKey>('12');

  const converted = useMemo(
    () => convertSeriesHistory(snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx),
    [snapshot.etf.daily, snapshot.etf.ccy, snapshot.fx, currency],
  );

  const rows = useMemo(() => monthlyWaterfall(converted, countKey === 'ALL' ? 99 : Number(countKey)), [converted, countKey]);
  const totals = useMemo(() => waterfallTotals(rows), [rows]);

  return (
    <section id="treiber" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="04"
        kicker="Beiträge zur Veränderung"
        title="Monatliche Kursbeiträge von Vanguard VWRA"
        description="Der Wasserfall zerlegt den SIX-Kursverlauf von VWRA in einzelne Monatsbeiträge je Anteil. Grüne Balken stehen für Gewinne im Monat, rote für Verluste. Wählen Sie eine Zeile aus, um den genauen Beitrag zu prüfen."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup options={OPTIONS} value={countKey} onChange={setCountKey} ariaLabel="Anzahl der Wasserfall-Monate" />
            <span className="chip tnum">in {currency}</span>
          </div>
          <Waterfall rows={rows} formatValue={(v) => `${formatNumber(v, 2)} ${currency}`} valueSuffix={` ${currency}`} decimals={2} />
          <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">
            Eigene Berechnung aus den monatlichen Schlusskursen von VWRA.SW an der SIX Swiss Exchange (Yahoo Finance), umgerechnet in {currency}.
          </SourceLine>
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <GitCommitHorizontal size={17} strokeWidth={1.8} className="text-[var(--accent)]" />
              Bilanz der Beiträge
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--text-soft)]">Positive Monate</dt>
                <dd className="tnum font-bold" style={{ color: 'var(--gain)' }}>
                  +{formatNumber(totals.positive, 2)} {currency}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--text-soft)]">Negative Monate</dt>
                <dd className="tnum font-bold" style={{ color: 'var(--loss)' }}>
                  {formatNumber(totals.negative, 2)} {currency}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-2.5">
                <dt className="font-semibold">Netto-Beitrag</dt>
                <dd className="tnum font-extrabold" style={{ color: totals.net >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
                  {totals.net >= 0 ? '+' : ''}
                  {formatNumber(totals.net, 2)} {currency}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--text-faint)]">
              Die Summe der Monatsbeiträge entspricht der Veränderung vom ersten zum letzten dargestellten Monatsschlusskurs.
            </p>
          </Card>

          <Note>
            Die Beiträge beschreiben die Kursentwicklung je ETF-Anteil von VWRA in {currency} (inklusive im Fonds reinvestierter Dividenden und Wechselkurseffekt
            gegenüber den Fondsaktien). Sie sind keine Zerlegung nach Ländern oder Sektoren.
          </Note>

          <div className="card-flat p-4 text-[12.5px] leading-relaxed text-[var(--text-soft)]">
            Über die gewählten Monate ergibt sich per letztem Datenpunkt eine Veränderung von{' '}
            <strong className="tnum" style={{ color: totals.net >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
              {formatPercent(rows.length ? totals.net / (rows[0]?.value || 1) : 0, 2, true)}
            </strong>{' '}
            gegenüber dem Ausgangskurs des Fensters.
          </div>
        </div>
      </div>
    </section>
  );
}

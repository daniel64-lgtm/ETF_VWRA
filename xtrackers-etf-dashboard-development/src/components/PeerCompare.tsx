// Abschnitt 08: Vergleich von Vanguard VWRA (SIX CHF) mit anderen Welt-ETFs.

import { useMemo } from 'react';
import { BadgeCheck, ExternalLink } from 'lucide-react';
import { useDashboard } from '../store';
import { formatMillions, formatPercentRaw } from '../lib/format';
import { Card, SectionHeader, SourceLine } from './ui';
import { cn } from '../utils/cn';
import type { PeerFund } from '../types';

interface Row {
  key: string;
  name: string;
  isin: string;
  ticker?: string;
  ter: number | null;
  aumMio: number | null;
  aumCcy?: string;
  aumDate?: string;
  replication: string;
  distribution: string;
  index: string;
  sourceLabel: string;
  url?: string;
  verified: boolean;
  highlight?: boolean;
}

export default function PeerCompare() {
  const { snapshot } = useDashboard();

  const rows = useMemo<Row[]>(() => {
    const f = snapshot.fund;
    const own: Row = {
      key: 'VWRA',
      name: 'Vanguard FTSE All-World UCITS ETF (CHF, SIX: VWRA)',
      isin: 'IE00BK5BQT80',
      ticker: 'VWRA.SW (SIX CHF · Valor 48616202), VWRA.L (LSE USD), VWCE.DE (Xetra EUR)',
      ter: f.ter,
      aumMio: f.aumMioUsd ?? null,
      aumCcy: 'USD',
      aumDate: f.aumDate,
      replication: "Physisch, optimiertes Sampling (3'821 von 4'203 Werten)",
      distribution: f.income,
      index: f.indexName,
      sourceLabel: 'Vanguard Factsheet (31.10.2026) & SIX Swiss Exchange',
      url: f.sources[0]?.url,
      verified: true,
      highlight: true,
    };
    const peers: Row[] = snapshot.peers.map((p: PeerFund) => ({ ...p }));
    return [own, ...peers];
  }, [snapshot]);

  const maxTer = Math.max(0.2, ...rows.map((r) => r.ter ?? 0));

  return (
    <section id="peers" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="08"
        kicker="Peer-Vergleich"
        title="Vanguard VWRA im Vergleich mit anderen Welt-ETFs"
        description="Vanguard VWRA überzeugt durch sehr hohes Fondsvolumen (über 62 Mrd. USD allein in der thesaurierenden Anteilsklasse), breite physische Abdeckung und eine auf 0,14 % gesenkte TER. Hier der Vergleich mit Xtrackers, SPDR und iShares."
      />

      <Card className="p-0 sm:p-0">
        <div className="card-pad border-b border-[var(--border)]">
          <h3 className="mb-4 font-display text-base font-bold sm:text-lg">Gesamtkostenquote (OCF / TER p.a.) im Überblick</h3>
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={`ter-${r.key}`} className="grid grid-cols-[120px_1fr_58px] items-center gap-3 sm:grid-cols-[220px_1fr_72px]">
                <span className={cn('truncate text-[11.5px] font-bold sm:text-[13px]', r.highlight && 'text-[var(--accent)]')} title={r.name}>
                  {r.key === 'VWRA' ? 'Vanguard VWRA (CHF)' : r.key === 'XALL' ? 'Xtrackers XALL (CHF)' : r.key === 'SSAC' ? 'iShares ACWI' : 'SPDR ACWI'}
                </span>
                <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)] sm:h-3.5">
                  <div
                    className="bar-grow h-full rounded-full"
                    style={{
                      width: `${((r.ter ?? 0) / maxTer) * 100}%`,
                      background: r.highlight ? 'var(--accent)' : 'var(--text-faint)',
                      opacity: r.highlight ? 1 : 0.55,
                    }}
                  />
                </div>
                <span className="tnum text-right text-[12px] font-extrabold sm:text-sm">{r.ter === null ? 'n. v.' : formatPercentRaw(r.ter, 2)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-[var(--text-faint)]">
            Die laufenden Kosten sind bereits im ETF-Kurs enthalten. Neben der TER zählen im Alltag auch Handelsliquidität (Spread an der SIX) und Tracking
            Difference.
          </p>
        </div>

        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="text-[10.5px] uppercase tracking-wider text-[var(--text-faint)]">
                <th className="px-4 py-3 font-bold">ETF / ISIN</th>
                <th className="px-3 py-3 font-bold">TER</th>
                <th className="px-3 py-3 font-bold">Fondsvolumen</th>
                <th className="px-3 py-3 font-bold">Replikation</th>
                <th className="px-3 py-3 font-bold">Ertrag</th>
                <th className="px-4 py-3 font-bold">Quelle / Stand</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.key}
                  className={cn(
                    'border-t border-[var(--border)] align-top transition-colors hover:bg-[var(--accent-soft)]/40',
                    r.highlight && 'bg-[var(--accent-soft)]/50',
                  )}
                >
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-2">
                      {r.verified && <BadgeCheck size={16} strokeWidth={1.8} className="mt-0.5 flex-none text-[var(--gain)]" aria-label="Verifizierte Angabe" />}
                      <div className="min-w-0">
                        <div className={cn('font-bold leading-snug', r.highlight && 'text-[var(--accent)]')}>{r.name}</div>
                        <div className="tnum mt-1 text-[11px] text-[var(--text-soft)]">{r.isin}</div>
                        {r.ticker && <div className="tnum mt-0.5 text-[10.5px] text-[var(--text-faint)]">{r.ticker}</div>}
                        <div className="mt-1 text-[10.5px] italic text-[var(--text-faint)]">{r.index}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <span className="tnum text-[15px] font-extrabold">{r.ter === null ? 'n. v.' : formatPercentRaw(r.ter, 2)}</span>
                  </td>
                  <td className="px-3 py-4">
                    <div className="tnum font-bold">{r.aumMio === null ? 'nicht verifiziert' : formatMillions(r.aumMio, r.aumCcy ?? 'USD')}</div>
                    {r.aumDate && <div className="mt-0.5 text-[10.5px] text-[var(--text-faint)]">Stand {r.aumDate}</div>}
                  </td>
                  <td className="max-w-[190px] px-3 py-4 text-[11.5px] leading-snug text-[var(--text-soft)]">{r.replication}</td>
                  <td className="px-3 py-4 text-[11.5px] text-[var(--text-soft)]">{r.distribution}</td>
                  <td className="max-w-[200px] px-4 py-4">
                    <div className="text-[11px] leading-snug text-[var(--text-soft)]">{r.sourceLabel}</div>
                    {r.url && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] hover:underline"
                      >
                        öffnen <ExternalLink size={11} strokeWidth={2} />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <SourceLine href="https://www.six-group.com/en/market-data/etf/etf-explorer/etf-detail.IE00BK5BQT80CHF4.html">
        Datenstände: Vanguard Factsheet 31.10.2026 &amp; SIX Swiss Exchange (VWRA, 62,19 Mrd. USD Anteilsklasse / 88,84 Mrd. USD Gesamtfonds), DWS Factsheet
        30.09.2026 (Xtrackers), State Street 09/2026 (SPDR), BlackRock 31.07.2026 (iShares).
      </SourceLine>
    </section>
  );
}

// Fussnote mit Quellen, rechtlichem Hinweis und Datenstand für Vanguard VWRA (CHF).

import { ExternalLink, ShieldQuestion, Workflow } from 'lucide-react';
import { useDashboard } from '../store';
import { DISCLAIMER_FOOTER, FUND_ISIN, FUND_NAME, FUND_VALOR } from '../lib/text';
import { formatDateTimeZurich } from '../lib/format';

export default function Footer() {
  const { snapshot, dataSource } = useDashboard();
  return (
    <footer className="no-print relative mt-20 border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-strong)_70%,transparent)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white dark:text-[#10152b]">
                <ShieldQuestion size={18} strokeWidth={1.8} />
              </span>
              <div>
                <div className="font-display text-lg font-bold leading-tight">{FUND_NAME}</div>
                <div className="tnum text-[11.5px] text-[var(--text-faint)]">
                  {FUND_ISIN} · Valor {FUND_VALOR} · VWRA.SW · Datenstand {formatDateTimeZurich(snapshot.generatedAt)}
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-2xl text-[11.5px] leading-relaxed text-[var(--text-faint)]">{DISCLAIMER_FOOTER}</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[11px] font-bold text-[var(--text-soft)]">
              <span className="h-2 w-2 rounded-full" style={{ background: dataSource === 'remote-snapshot' ? 'var(--gain)' : 'var(--accent)' }} />
              Datenquelle: {dataSource === 'remote-snapshot' ? 'nachgeladene snapshot.json' : 'eingebetteter Build-Snapshot'}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--text-faint)]">Offizielle Quellen</h3>
            <ul className="mt-3 space-y-2">
              {snapshot.sources.slice(0, 6).map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-start gap-1.5 text-[12.5px] font-semibold text-[var(--text-soft)] transition-colors hover:text-[var(--accent)]"
                  >
                    <ExternalLink size={13} strokeWidth={1.9} className="mt-0.5 flex-none" />
                    <span>{s.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--text-faint)]">Daten & Technik</h3>
            <ul className="mt-3 space-y-2 text-[12.5px] text-[var(--text-soft)]">
              <li>ETF-Kurse: SIX Swiss Exchange in CHF via Yahoo Finance (VWRA.SW)</li>
              <li>Stammdaten: Vanguard, SIX Swiss Exchange, FTSE Russell, DWS, State Street, BlackRock</li>
              <li>Wechselkurse: EUR/CHF, EUR/USD, EUR/JPY über Yahoo Finance</li>
              <li className="flex items-center gap-1.5">
                <Workflow size={14} strokeWidth={1.8} />
                Automatisierung: stündlicher Snapshot (werktags 07 bis 18 Zürich)
              </li>
              <li>React 19 · TypeScript · Vite 7 · Tailwind CSS 4 · Vitest</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border)] pt-6 text-[11px] text-[var(--text-faint)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Privates Informationsdashboard. Nicht mit Vanguard, SIX Swiss Exchange oder FTSE Russell verbunden.</p>
          <p className="font-semibold">Keine Anlageberatung · Keine Kaufempfehlung · Keine Gewähr für Richtigkeit</p>
        </div>
      </div>
    </footer>
  );
}

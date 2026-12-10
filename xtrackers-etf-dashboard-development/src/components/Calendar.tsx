// Abschnitt 13: Wiederkehrender Börsen-/Konjunkturkalender plus letzte SIX-Handelstage (VWRA.SW in CHF).

import { useMemo } from 'react';
import { CalendarClock, CircleAlert, CircleCheck, CircleDashed } from 'lucide-react';
import { useDashboard } from '../store';
import { formatDate, formatNumber } from '../lib/format';
import { Card, Delta, SectionHeader, SourceLine } from './ui';

const IMPORTANCE_STYLE = {
  hoch: { color: 'var(--loss)', Icon: CircleAlert, label: 'hohe Wirkung' },
  mittel: { color: '#b45309', Icon: CircleDashed, label: 'mittlere Wirkung' },
  niedrig: { color: 'var(--gain)', Icon: CircleCheck, label: 'geringe Wirkung' },
} as const;

export default function CalendarSection() {
  const { snapshot } = useDashboard();

  const lastSessions = useMemo(() => {
    const d = snapshot.etf.daily;
    return d
      .slice(-6)
      .map((p, i, arr) => {
        const prev = i > 0 ? arr[i - 1].c : null;
        return { d: p.d, c: p.c, change: prev ? p.c / prev - 1 : null };
      })
      .reverse();
  }, [snapshot.etf.daily]);

  return (
    <section id="kalender" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="13"
        kicker="Kalender"
        title="Welche Termine Aktien- und Frankenkurs bewegen"
        description="Wiederkehrende Regeltermine von SIX, SNB, US-Notenbank und FTSE Russell statt spekulativer Tagesereignisse. Rechts daneben die letzten sechs SIX-Schlusskurse von VWRA in CHF."
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-3 sm:grid-cols-2">
          {snapshot.calendar.map((e) => {
            const style = IMPORTANCE_STYLE[e.importance];
            const Icon = style.Icon;
            return (
              <Card key={e.id} className="flex flex-col p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: style.color }}>
                    <Icon size={14} strokeWidth={1.9} />
                    {style.label}
                  </span>
                  {e.region && <span className="chip">{e.region}</span>}
                </div>
                <h3 className="font-display text-[1.02rem] font-bold leading-snug">{e.title}</h3>
                {e.recurrence && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[12px] font-semibold text-[var(--accent)]">
                    <CalendarClock size={14} strokeWidth={1.8} className="mt-0.5 flex-none" />
                    {e.recurrence}
                  </p>
                )}
                {e.note && <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-[var(--text-soft)]">{e.note}</p>}
                {e.source && <p className="mt-3 text-[10.5px] text-[var(--text-faint)]">Quelle/Regel: {e.source}</p>}
              </Card>
            );
          })}
        </div>

        <Card className="h-fit">
          <h3 className="mb-1 font-display text-lg font-bold">Letzte SIX-Handelstage</h3>
          <p className="mb-4 text-[12px] text-[var(--text-soft)]">VWRA.SW Schlusskurse in {snapshot.etf.ccy} an der SIX Swiss Exchange.</p>
          <ul className="divide-y divide-[var(--border)]">
            {lastSessions.map((s) => (
              <li key={s.d} className="flex items-center justify-between gap-3 py-2.5">
                <span className="tnum text-[12.5px] font-semibold text-[var(--text-soft)]">{formatDate(s.d)}</span>
                <span className="flex items-center gap-3">
                  <span className="tnum text-[13.5px] font-extrabold">
                    {formatNumber(s.c, 2)} {snapshot.etf.ccy}
                  </span>
                  <Delta fraction={s.change} decimals={2} className="w-[86px] justify-end text-[12px]" />
                </span>
              </li>
            ))}
          </ul>
          <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW/history">Kursdaten: Yahoo Finance (VWRA.SW), Stand {formatDate(snapshot.dataDate)}.</SourceLine>
        </Card>
      </div>
    </section>
  );
}

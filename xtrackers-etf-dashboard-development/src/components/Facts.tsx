// Abschnitt 11: Kennzahlen von Vanguard VWRA (SIX CHF) und Stammdaten/Fakten mit Quellen.

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookMarked, Gauge, ShieldAlert } from 'lucide-react';
import { useDashboard } from '../store';
import { convertSeriesHistory } from '../lib/currency';
import { computeQuickStats } from '../lib/stats';
import { formatNumber, formatPercent } from '../lib/format';
import { Card, SectionHeader, SourceLine, Stat } from './ui';

export default function Facts() {
  const { snapshot, currency } = useDashboard();
  const converted = useMemo(
    () => convertSeriesHistory(snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx),
    [snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx],
  );
  const stats = useMemo(() => computeQuickStats(converted), [converted]);
  const f = snapshot.fund;

  return (
    <section id="kennzahlen" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="11"
        kicker="Kennzahlen & Fakten"
        title="Zahlen und Stammdaten zu Vanguard VWRA"
        description="Berechnete Risiko- und Trendkennzahlen der SIX-CHF-Reihe sowie offiziell veröffentlichte Fondskennzahlen von Vanguard und SIX Swiss Exchange."
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <Stat icon={Gauge} label="Volatilität (annual.)" value={formatPercent(stats.volAnnual, 1)} sub={`Tagesrenditen in ${currency}`} />
        <Stat icon={ShieldAlert} label="Max. Drawdown" value={formatPercent(stats.mdd, 1)} tone="loss" sub="im verfügbaren SIX-Datenstand" />
        <Stat label="50-Tage-Schnitt" value={stats.ma50 !== null ? `${formatNumber(stats.ma50, 2)} ${currency}` : 'n. v.'} sub="VWRA.SW Schlusskurse" />
        <Stat label="200-Tage-Schnitt" value={stats.ma200 !== null ? `${formatNumber(stats.ma200, 2)} ${currency}` : 'n. v.'} sub="VWRA.SW Schlusskurse" />
        <Stat label="KGV Portfolio" value={f.pe !== null && f.pe !== undefined ? `${formatNumber(f.pe, 1)}x` : 'n. v.'} sub="Vanguard, 30.09.2026" />
        <Stat label="KBV Portfolio" value={f.pb !== null && f.pb !== undefined ? `${formatNumber(f.pb, 1)}x` : 'n. v.'} sub="Vanguard, 30.09.2026" />
        <Stat label="Gehaltene Aktien" value={f.constituents ? formatNumber(f.constituents, 0) : 'n. v.'} sub="von 4'203 im Index" />
        <Stat label="OCF / TER p.a." value={f.ter !== null ? formatPercent(f.ter / 100, 2, false) : 'n. v.'} tone="accent" sub="gesenkt per 28.07.2026" />
      </div>

      <Card className="mt-5">
        <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
          <BookMarked size={18} strokeWidth={1.8} className="text-[var(--accent)]" />
          Stammdaten und Handelsplätze
        </h3>
        <dl className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.facts.map((fact, i) => (
            <motion.div
              key={fact.label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.4) }}
              className="card-flat p-3.5"
            >
              <dt className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--text-faint)]">{fact.label}</dt>
              <dd className="tnum mt-1 text-[14.5px] font-bold leading-snug">{fact.value}</dd>
              {fact.source && <dd className="mt-1 text-[10.5px] leading-snug text-[var(--text-faint)]">Quelle: {fact.source}</dd>}
            </motion.div>
          ))}
        </dl>
        <SourceLine href={f.sources[1]?.url}>
          Offizielles Vanguard-Factsheet (Stand 30.09.2026 und 31.10.2026) sowie SIX Swiss Exchange ETF Explorer (Valor 48616202).
        </SourceLine>
      </Card>
    </section>
  );
}

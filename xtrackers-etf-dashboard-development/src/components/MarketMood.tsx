// Abschnitt 02: Marktlage nach der vereinfachten 50-Tage/20-Tage-Faustregel
// für Vanguard VWRA (CHF an der SIX), SMI (CHF) und S&P 500 (USD).

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRightLeft, TrendingDown, TrendingUp } from 'lucide-react';
import { useDashboard } from '../store';
import { marketMood, alignedNormalized, type MoodResult } from '../lib/stats';
import { convertSeriesHistory } from '../lib/currency';
import { formatNumber, formatPercent } from '../lib/format';
import { Card, DataBadge, Note, SectionHeader, SourceLine, Stat } from './ui';
import LineChart from './LineChart';
import Expandable from './Expandable';
import { RULE_HINT } from '../lib/text';
import { cn } from '../utils/cn';

const MOOD_COPY = {
  bull: { label: 'Bulle', text: 'Kurs über dem 50-Tage-Schnitt und 20-Tage-Rendite positiv. Die Faustregel signalisiert eine aufwärtsgerichtete Phase.', color: 'var(--gain)', bg: 'var(--gain-soft)', Icon: TrendingUp },
  bear: { label: 'Bär', text: 'Kurs unter dem 50-Tage-Schnitt und 20-Tage-Rendite negativ. Die Faustregel signalisiert eine abwärtsgerichtete Phase.', color: 'var(--loss)', bg: 'var(--loss-soft)', Icon: TrendingDown },
  sideways: { label: 'Seitwärts', text: 'Die beiden Bedingungen sind uneinheitlich oder neutral. Die Faustregel ordnet den Verlauf als seitwärts ein.', color: 'var(--accent)', bg: 'var(--accent-soft)', Icon: ArrowRightLeft },
} as const;

function MoodCard({ title, symbol, result, caption }: { title: string; symbol: string; result: MoodResult; caption: string }) {
  const copy = MOOD_COPY[result.mood];
  const Icon = copy.Icon;
  return (
    <div className="card card-hover card-pad h-full">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">{title}</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl" style={{ background: copy.bg, color: copy.color }}>
              <Icon size={22} strokeWidth={1.7} />
            </span>
            <div>
              <div className="font-display text-2xl font-bold leading-none" style={{ color: copy.color }}>
                {copy.label}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-faint)]">{caption}</div>
            </div>
          </div>
        </div>
        <DataBadge symbol={symbol} />
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--text-soft)]">{copy.text}</p>
      <div className="mt-4 grid grid-cols-3 gap-1.5">
        <Stat className="p-2.5 sm:p-3 [&_.tnum]:text-base" label="Kurs" value={result.price !== null ? formatNumber(result.price, result.price >= 1000 ? 0 : 2) : 'n. v.'} />
        <Stat className="p-2.5 sm:p-3 [&_.tnum]:text-base" label="SMA 50" value={result.ma50 !== null ? formatNumber(result.ma50, result.ma50 >= 1000 ? 0 : 2) : 'n. v.'} />
        <Stat
          className="p-2.5 sm:p-3 [&_.tnum]:text-base [&_.tnum]:whitespace-nowrap"
          label="20-T-Rend."
          value={formatPercent(result.ret20, 1)}
          tone={result.ret20 !== null && result.ret20 > 0 ? 'gain' : result.ret20 !== null && result.ret20 < 0 ? 'loss' : 'neutral'}
        />
      </div>
      {!result.hasEnoughData && <p className="mt-2 text-[11px] font-semibold" style={{ color: '#b45309' }}>Noch weniger als 50 Handelstage Daten; die Einordnung ist vorläufig.</p>}
    </div>
  );
}

export default function MarketMood() {
  const { snapshot, currency } = useDashboard();

  const etfMood = useMemo(() => marketMood(snapshot.etf.daily), [snapshot.etf.daily]);
  const smi = snapshot.series.SMI;
  const smiMood = useMemo(() => marketMood(smi?.daily ?? []), [smi]);
  const spx = snapshot.series.SPX;
  const spxMood = useMemo(() => marketMood(spx?.daily ?? []), [spx]);

  const comparison = useMemo(() => {
    const etfConv = convertSeriesHistory(snapshot.etf.daily, snapshot.etf.ccy, currency, snapshot.fx);
    const smiConv = smi ? convertSeriesHistory(smi.daily, smi.ccy, currency, snapshot.fx) : [];
    const spxConv = spx ? convertSeriesHistory(spx.daily, spx.ccy, currency, snapshot.fx) : [];
    const days = 260;
    return alignedNormalized(
      [
        { key: 'ETF', points: etfConv.slice(-days) },
        { key: 'SMI', points: smiConv.slice(-days) },
        { key: 'SPX', points: spxConv.slice(-days) },
      ],
      100,
    );
  }, [snapshot, smi, spx, currency]);

  return (
    <section id="marktlage" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="02"
        kicker="Marktlage"
        title="Bulle, Bär oder Seitwärts?"
        description="Eine einfache technische Faustregel übersetzt den aktuellen Verlauf von Vanguard VWRA in CHF in ein Liniensymbol: Sie vergleicht Kurs und 50-Tage-Durchschnitt sowie die Rendite der letzten rund 20 Handelstage. Daneben der Schweizer Leitindex SMI und der S&P 500."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <MoodCard title="Vanguard FTSE All-World (VWRA)" symbol="VWRA.SW" result={etfMood} caption="VWRA.SW · SIX in CHF" />
        <MoodCard title="Swiss Market Index (SMI)" symbol="^SSMI" result={smiMood} caption="^SSMI · Schweiz in CHF" />
        <MoodCard title="S&P 500 (Vergleich)" symbol="^GSPC" result={spxMood} caption="^GSPC · US-Index in USD" />
      </div>

      <motion.div className="mt-5" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.55, delay: 0.08 }}>
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold sm:text-xl">Vanguard VWRA (CHF), SMI und S&P 500 über 1 Jahr normiert</h3>
            <DataBadge symbol="VWRA.SW" />
          </div>
          <p className="mb-2 text-[12.5px] leading-relaxed text-[var(--text-soft)]">
            Alle drei Reihen starten im gezeigten 1-Jahres-Fenster bei 100 und sind historisch in {currency} umgerechnet. Die Faustregel oben prüft jede Reihe in
            ihrer Heimatwährung (VWRA und SMI in CHF, S&P 500 in USD).
          </p>
          <Expandable title="Marktlage: Vanguard VWRA (CHF) vs. SMI vs. S&P 500">
            <LineChart
              dates={comparison.dates}
              height={320}
              series={[
                { key: 'ETF', label: 'Vanguard VWRA (CHF)', values: comparison.lines.ETF ?? [], color: 'var(--accent)' },
                { key: 'SMI', label: 'SMI (CHF)', values: comparison.lines.SMI ?? [], color: '#0284c7' },
                { key: 'SPX', label: 'S&P 500', values: comparison.lines.SPX ?? [], color: 'var(--gain)', dashed: true },
              ]}
              formatY={(v) => formatNumber(v, 0)}
              formatTip={(v) => `${formatNumber(v, 1)} Punkte (Start 100)`}
              ariaLabel="Normierter Vergleich von Vanguard VWRA, SMI und S&P 500"
            />
          </Expandable>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[var(--text-faint)]">
            <span className={cn('inline-flex items-center gap-1.5')}>
              <span className="h-[3px] w-5 rounded-full" style={{ background: 'var(--accent)' }} /> Vanguard VWRA (CHF)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[3px] w-5 rounded-full" style={{ background: '#0284c7' }} /> SMI (CHF)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[3px] w-5 rounded-full" style={{ background: 'var(--gain)' }} /> S&P 500 (gestrichelt)
            </span>
          </div>
          <SourceLine href="https://finance.yahoo.com/quote/VWRA.SW">Kursdaten: Yahoo Finance (VWRA.SW, ^SSMI, ^GSPC). Eigene Berechnung der Faustregel.</SourceLine>
        </Card>
      </motion.div>

      <Note tone="warn">{RULE_HINT} Die Einordnung beschreibt nur die jüngste Kursmechanik, nicht die Bewertung, die Fundamentaldaten oder eine wahrscheinliche Zukunft.</Note>
    </section>
  );
}

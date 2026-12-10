// Abschnitt 14: Hintergrundwissen zu Vanguard VWRA (CHF), Glossar und Stellschrauben.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Keyboard, Languages, MoonStar, Palette, RefreshCw, SlidersHorizontal, Wallet } from 'lucide-react';
import { GLOSSARY, KEYBOARD_HINTS, SECTIONS } from '../lib/text';
import { useDashboard } from '../store';
import { Card, SectionHeader } from './ui';
import { cn } from '../utils/cn';

const SETTINGS = [
  {
    Icon: Languages,
    title: 'Währungsauswahl (CHF, EUR, USD)',
    body: 'Standardwährung ist Schweizer Franken (CHF) passend zur SIX-Notierung VWRA.SW. Bei Umstellung auf EUR oder USD werden Kurse und Zeitreihen taggenau über die FX-Reihen des Snapshots umgerechnet.',
  },
  {
    Icon: MoonStar,
    title: 'Hell- und Dunkelmodus',
    body: 'Das Sonnen-/Mond-Symbol oben rechts schaltet das Farbschema um. Die Wahl merkt sich der Browser; beim ersten Besuch folgt die Seite Ihrer Systemeinstellung.',
  },
  {
    Icon: RefreshCw,
    title: 'Daten aktualisieren (Taste R)',
    body: 'Ein Druck auf R oder den Aktualisieren-Knopf prüft, ob eine neuere snapshot.json neben der Seite liegt, und versucht Live-Kurse abzurufen. Bei Netz- oder CORS-Sperre bleibt der eingebaute Stand aktiv.',
  },
  {
    Icon: Palette,
    title: 'Zeiträume und Vergleichsreihen',
    body: 'Bei Kursverlauf, Vergleich, Heatmap und Sparplan wählen Sie Zeitfenster und Benchmarks (z. B. SMI, SPI, MSCI ACWI, S&P 500) selbst. Alle Berechnungen laufen lokal im Browser.',
  },
  {
    Icon: Keyboard,
    title: 'Tastenkürzel und Befehlspalette',
    body: 'Mit Cmd/Strg + K öffnen Sie die Befehlspalette zum Springen in jeden Abschnitt und zu allen Aktionen. Leertaste steuert den Ticker, Esc schliesst Dialoge.',
  },
  {
    Icon: Wallet,
    title: 'Sparplan und Szenarien',
    body: 'Der Sparplan-Rechner nutzt echte historische Monatsrenditen von VWRA.SW. Die Zukunftsszenarien sind ein rein illustratives Lognormal-Modell, keine Prognose.',
  },
];

export default function Knowledge() {
  const [openTerm, setOpenTerm] = useState<number | null>(0);
  const { currency, theme } = useDashboard();

  return (
    <section id="wissen" className="section-anchor scroll-mt-24">
      <SectionHeader
        index="14"
        kicker="Hintergrund & Stellschrauben"
        title="Kurz verstanden: Vanguard VWRA in Schweizer Franken"
        description="Hintergrundwissen für Privatanleger: wie die CHF-Handelslinie an der SIX funktioniert, was die Kennzahlen aussagen und welche Einstellungen diese Seite bietet."
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <h3 className="font-display text-xl font-bold">Was steckt hinter Vanguard FTSE All-World (VWRA in CHF)?</h3>
          <div className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-[var(--text-soft)]">
            <p>
              Der <strong>Vanguard FTSE All-World UCITS ETF (USD) Accumulating</strong> (ISIN IE00BK5BQT80, Schweizer Valor 48616202, WKN A2PKXG) investiert
              passiv in grosse und mittelgrosse Unternehmen aus rund 49 Industrie- und Schwellenländern. Laut Factsheet hält er 3'821 physische Aktien bei
              einem Gesamtfondsvermögen von rund 88,8 Mrd. USD (davon 62,2 Mrd. USD in der thesaurierenden Anteilsklasse).
            </p>
            <p>
              Unter dem Ticker <strong>VWRA</strong> (Yahoo-Symbol <code>VWRA.SW</code>) wird dieselbe thesaurierende Anteilsklasse an der{' '}
              <strong>SIX Swiss Exchange direkt in Schweizer Franken (CHF)</strong> gehandelt. Dividenden verbleiben im Fonds und werden laufend reinvestiert;
              die jährlichen laufenden Kosten (OCF / TER) betragen seit dem 28.07.2026 noch <strong>0,14 % p.a.</strong>
            </p>
            <p>
              Wichtig zur Währung: Der Handel in CHF an der SIX erspart den Devisenwechsel beim Kauf über ein CHF-Konto, ändert aber nichts am wirtschaftlichen
              Fremdwährungsgewicht der enthaltenen Weltaktien (rund 62 % USA, 6 % Japan, knapp 2 % Schweiz). Aktuell betrachten Sie alle Zahlen in{' '}
              <strong>{currency}</strong> im {theme === 'dark' ? 'Dunkelmodus' : 'Hellmodus'}.
            </p>
          </div>

          <h4 className="mt-6 mb-2 flex items-center gap-2 text-sm font-bold">
            <SlidersHorizontal size={16} strokeWidth={1.8} className="text-[var(--accent)]" />
            Glossar zum Aufklappen
          </h4>
          <div className="space-y-2">
            {GLOSSARY.map((g, i) => {
              const open = openTerm === i;
              return (
                <div key={g.term} className="card-flat overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenTerm(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-bold transition-colors hover:text-[var(--accent)]"
                  >
                    <span>{g.term}</span>
                    <ChevronDown size={16} strokeWidth={2} className={cn('flex-none transition-transform duration-300', open && 'rotate-180')} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="px-4 pb-4 text-[12.5px] leading-relaxed text-[var(--text-soft)]">{g.detail}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {SETTINGS.map((s) => (
              <Card key={s.title} className="p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <s.Icon size={19} strokeWidth={1.7} />
                </span>
                <h3 className="mt-3 text-[14px] font-bold leading-snug">{s.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-soft)]">{s.body}</p>
              </Card>
            ))}
          </div>

          <Card>
            <h3 className="mb-3 text-sm font-bold">Tastenkürzel</h3>
            <ul className="space-y-2">
              {KEYBOARD_HINTS.map((h) => (
                <li key={h.action} className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="text-[var(--text-soft)]">{h.action}</span>
                  <span className="flex flex-none items-center gap-1">
                    {h.keys.map((k) => (
                      <kbd key={k} className="rounded-md border border-[var(--border-strong)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10.5px] font-bold">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-[var(--border)] pt-3 text-[11.5px] text-[var(--text-faint)]">
              Verfügbare Abschnitte: {SECTIONS.map((s) => s.nav).join(' · ')}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

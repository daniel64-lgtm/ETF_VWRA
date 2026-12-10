// Vanguard FTSE All-World (VWRA in CHF) Dashboard · deutschsprachige Anwendung.
// Zusammensetzung aller Abschnitte, Abschnittsnavigation, Tastatursteuerung
// (R = aktualisieren, Leertaste = Ticker, Cmd/Strg+K = Befehlspalette) und Toasts.

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Globe2, Info, Moon, RefreshCw, Search, Sun, X } from 'lucide-react';
import { DashboardProvider, useDashboard } from './store';
import { SECTIONS } from './lib/text';
import { SUPPORTED_CURRENCIES } from './lib/currency';
import type { CurrencyCode } from './types';
import { cn } from './utils/cn';

import Background from './components/Background';
import TickerTape from './components/TickerTape';
import Hero, { KursverlaufSection } from './components/Hero';
import MarketMood from './components/MarketMood';
import Drivers from './components/Drivers';
import Performance from './components/Performance';
import MonthlyHeatmap from './components/MonthlyHeatmap';
import SavingsPlan from './components/SavingsPlan';
import PeerCompare from './components/PeerCompare';
import Forecast from './components/Forecast';
import Portfolio from './components/Portfolio';
import Facts from './components/Facts';
import News from './components/News';
import CalendarSection from './components/Calendar';
import Knowledge from './components/Knowledge';
import Footer from './components/Footer';
import CommandPalette from './components/CommandPalette';

function Header() {
  const { currency, setCurrency, theme, toggleTheme, setPaletteOpen, refresh, refreshing, goSection } = useDashboard();

  return (
    <header className="no-print sticky top-0 z-50 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface-strong)_84%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-1.5 px-3 sm:h-16 sm:gap-2.5 sm:px-6 lg:px-8">
        <a
          href="#kopf"
          onClick={(e) => {
            e.preventDefault();
            goSection('kopf');
          }}
          className="flex min-w-0 flex-1 items-center gap-2.5"
          aria-label="Zum Anfang"
        >
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-[0_10px_24px_-10px_var(--accent)] dark:text-[#10152b]">
            <Globe2 size={19} strokeWidth={1.7} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-extrabold leading-tight sm:text-[15.5px]">
              Vanguard FTSE All-World <span className="hidden md:inline">· VWRA (CHF)</span>
            </span>
            <span className="tnum block truncate text-[9.5px] font-bold tracking-wide text-[var(--text-faint)] sm:text-[10.5px]">
              IE00BK5BQT80 · VWRA.SW (SIX CHF) · VALOR 48616202
            </span>
          </span>
        </a>

        <div role="group" aria-label="Anzeigewährung wählen" className="flex flex-none items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
          {SUPPORTED_CURRENCIES.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCurrency(c.code as CurrencyCode)}
              aria-pressed={currency === c.code}
              title={`Währung auf ${c.label} umstellen`}
              className={cn(
                'tnum rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition-all sm:px-2.5 sm:text-xs',
                currency === c.code ? 'bg-[var(--accent)] text-white shadow-sm dark:text-[#10152b]' : 'text-[var(--text-soft)] hover:text-[var(--accent)]',
              )}
            >
              {c.code}
            </button>
          ))}
        </div>

        <button type="button" className="btn-icon" onClick={refresh} aria-label="Daten aktualisieren (Taste R)" title="Aktualisieren (R)">
          <RefreshCw size={16} strokeWidth={1.9} className={cn(refreshing && 'animate-spin')} />
        </button>
        <button type="button" className="btn-icon" onClick={toggleTheme} aria-label="Hell- und Dunkelmodus umschalten" title="Design umschalten">
          {theme === 'dark' ? <Sun size={16} strokeWidth={1.9} /> : <Moon size={16} strokeWidth={1.9} />}
        </button>
        <button type="button" onClick={() => setPaletteOpen(true)} className="btn hidden gap-2 md:inline-flex" aria-label="Befehlspalette öffnen">
          <Search size={15} strokeWidth={1.9} />
          <span>Befehle</span>
          <kbd className="rounded-md border border-[var(--border-strong)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-bold">⌘K</kbd>
        </button>
        <button type="button" className="btn-icon md:hidden" onClick={() => setPaletteOpen(true)} aria-label="Befehlspalette öffnen">
          <Search size={16} strokeWidth={1.9} />
        </button>
      </div>

      <nav aria-label="Abschnittsnavigation" className="border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_60%,transparent)]">
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 py-1.5 sm:gap-1.5 sm:px-6 lg:px-8">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goSection(s.id)}
              className="flex flex-none items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-soft)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] sm:px-3 sm:text-[12px]"
            >
              <span className="tnum text-[9.5px] font-extrabold text-[var(--accent)] opacity-70">{s.index}</span>
              {s.nav}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}

function Toasts() {
  const { toasts, dismissToast } = useDashboard();
  return (
    <div className="toast-stack no-print pointer-events-none fixed inset-x-3 bottom-4 z-[120] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-5 sm:w-[390px]">
      <AnimatePresence>
        {toasts.map((t) => {
          const tone = t.tone ?? 'info';
          const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertTriangle : Info;
          const color = tone === 'success' ? 'var(--gain)' : tone === 'error' ? 'var(--loss)' : 'var(--accent)';
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              className="card pointer-events-auto flex items-start gap-3 p-4 shadow-[var(--shadow-card-hover)]"
            >
              <Icon size={19} strokeWidth={1.9} className="mt-0.5 flex-none" style={{ color }} />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-extrabold">{t.title}</div>
                {t.body && <div className="mt-0.5 text-[12px] leading-relaxed text-[var(--text-soft)]">{t.body}</div>}
              </div>
              <button type="button" className="btn-icon h-7 w-7" onClick={() => dismissToast(t.id)} aria-label="Hinweis schliessen">
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function Shell() {
  const { paletteOpen, setPaletteOpen, refresh, toggleTicker } = useDashboard();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        refresh();
      } else if (e.key === ' ' || e.code === 'Space') {
        const interactive = !!target?.closest('button,a,summary,[role="tab"],[role="switch"],[role="button"],input,textarea,select');
        if (interactive) return; // native Bedienung nicht übersteuern
        e.preventDefault();
        toggleTicker();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen, refresh, toggleTicker]);

  return (
    <div className="relative min-h-screen">
      <Background />
      <Header />
      <TickerTape />

      <main className="mx-auto w-full max-w-7xl space-y-16 px-3 pb-8 pt-8 sm:space-y-24 sm:px-6 sm:pt-12 lg:px-8">
        <Hero />
        <MarketMood />
        <KursverlaufSection />
        <Drivers />
        <Performance />
        <MonthlyHeatmap />
        <SavingsPlan />
        <PeerCompare />
        <Forecast />
        <Portfolio />
        <Facts />
        <News />
        <CalendarSection />
        <Knowledge />
      </main>

      <Footer />
      <CommandPalette />
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <Shell />
    </DashboardProvider>
  );
}

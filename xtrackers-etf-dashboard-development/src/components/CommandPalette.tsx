// Befehlspalette (Cmd/Strg + K): Abschnittssprung, Aktionen, Währung.
// Tastaturbedienung mit Pfeiltasten, Enter und Esc.

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CornerDownLeft,
  DollarSign,
  Euro,
  Hash,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useDashboard } from '../store';
import { SECTIONS } from '../lib/text';
import { cn } from '../utils/cn';

interface Action {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
}

export default function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    goSection,
    refresh,
    refreshing,
    toggleTheme,
    theme,
    toggleTicker,
    tickerPlaying,
    setCurrency,
    currency,
  } = useDashboard();

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const actions = useMemo<Action[]>(() => {
    const nav: Action[] = SECTIONS.map((s) => ({
      id: `nav-${s.id}`,
      group: 'Abschnitte',
      label: `${s.index} · ${s.nav}`,
      hint: s.title,
      icon: Hash,
      keywords: `${s.title} ${s.description} ${s.kicker}`,
      run: () => goSection(s.id),
    }));
    const acts: Action[] = [
      { id: 'refresh', group: 'Aktionen', label: 'Daten jetzt aktualisieren', hint: 'R', icon: RefreshCw, run: refresh },
      { id: 'theme', group: 'Aktionen', label: theme === 'dark' ? 'In den Hellmodus wechseln' : 'In den Dunkelmodus wechseln', icon: theme === 'dark' ? Sun : Moon, run: toggleTheme },
      { id: 'ticker', group: 'Aktionen', label: tickerPlaying ? 'Ticker pausieren' : 'Ticker starten', hint: 'Leertaste', icon: tickerPlaying ? Pause : Play, run: toggleTicker },
      { id: 'cur-chf', group: 'Währung', label: 'Anzeigewährung: CHF (Schweizer Franken)', icon: DollarSign, run: () => setCurrency('CHF') },
      { id: 'cur-eur', group: 'Währung', label: 'Anzeigewährung: EUR (Euro)', icon: Euro, run: () => setCurrency('EUR') },
      { id: 'cur-usd', group: 'Währung', label: 'Anzeigewährung: USD (US-Dollar)', icon: DollarSign, run: () => setCurrency('USD') },
    ];
    return [...acts, ...nav];
  }, [goSection, refresh, theme, toggleTheme, tickerPlaying, toggleTicker, setCurrency]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => `${a.label} ${a.hint ?? ''} ${a.keywords ?? ''}`.toLowerCase().includes(q));
  }, [actions, query]);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setActive(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [paletteOpen]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    if (!paletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPaletteOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const a = filtered[active];
        if (a) {
          setPaletteOpen(false);
          a.run();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, filtered, active, setPaletteOpen]);

  return createPortal(
    <AnimatePresence>
      {paletteOpen && (
        <motion.div
          className="command-palette no-print fixed inset-0 z-[110] flex items-start justify-center p-3 pt-[10vh] sm:pt-[14vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-[rgba(8,11,20,0.55)] backdrop-blur-sm" onClick={() => setPaletteOpen(false)} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Befehlspalette"
            className="card relative z-10 w-full max-w-xl overflow-hidden p-0"
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4">
              <Search size={18} strokeWidth={1.9} className="flex-none text-[var(--accent)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Abschnitt, Aktion oder Währung suchen …"
                className="h-13 w-full bg-transparent py-3.5 text-[15px] outline-none placeholder:text-[var(--text-faint)]"
                aria-label="Befehl suchen"
              />
              <button type="button" className="btn-icon" onClick={() => setPaletteOpen(false)} aria-label="Schliessen">
                <X size={16} />
              </button>
            </div>

            <div ref={listRef} className="thin-scroll max-h-[52vh] overflow-y-auto p-2">
              {filtered.length === 0 && <p className="px-3 py-8 text-center text-sm text-[var(--text-soft)]">Kein passender Befehl.</p>}
              {filtered.map((a, i) => {
                const Icon = a.icon;
                const isActive = i === active;
                const current = a.id === `cur-${currency.toLowerCase()}`;
                return (
                  <button
                    key={a.id}
                    data-idx={i}
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => {
                      setPaletteOpen(false);
                      a.run();
                    }}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] transition-colors', isActive ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]')}
                  >
                    <span className={cn('flex h-8 w-8 flex-none items-center justify-center rounded-lg', isActive ? 'bg-[var(--accent)] text-white dark:text-[#10152b]' : 'bg-[var(--surface-2)] text-[var(--text-soft)]')}>
                      <Icon size={16} strokeWidth={1.8} className={cn(a.id === 'refresh' && refreshing && 'animate-spin')} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{a.label}</span>
                      {a.hint && a.group === 'Abschnitte' && <span className="block truncate text-[11px] text-[var(--text-faint)]">{a.hint}</span>}
                    </span>
                    {current && <Check size={15} strokeWidth={2.4} className="flex-none text-[var(--gain)]" />}
                    {a.hint && a.group !== 'Abschnitte' && (
                      <kbd className="hidden flex-none rounded-md border border-[var(--border-strong)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-bold sm:inline">
                        {a.hint}
                      </kbd>
                    )}
                    {isActive && <CornerDownLeft size={14} className="flex-none text-[var(--text-faint)]" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-[10.5px] font-semibold text-[var(--text-faint)]">
              <span>↑ ↓ navigieren · Enter ausführen · Esc schliessen</span>
              <span>Cmd/Strg + K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

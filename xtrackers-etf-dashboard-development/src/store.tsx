// Zentraler Dashboard-Zustand: Snapshot (eingebettet oder nachgeladen),
// optionale Live-Kurse, Währung, Theme, Ticker-Wiedergabe, Toasts und Palette.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import snapshotData from './data/snapshot.json';
import type { CurrencyCode, DataFreshness, DataSourceKind, LiveQuote, Snapshot } from './types';
import { fetchLiveQuotes, fetchRemoteSnapshot } from './lib/live';
import { formatDate, freshnessOf } from './lib/format';

const embedded = snapshotData as unknown as Snapshot;

export interface ToastMsg {
  id: number;
  title: string;
  body?: string;
  tone?: 'info' | 'success' | 'error';
}

interface DashboardContextValue {
  snapshot: Snapshot;
  embedded: Snapshot;
  live: Record<string, LiveQuote> | null;
  liveAt: string | null;
  dataSource: DataSourceKind;
  freshness: DataFreshness;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  tickerPlaying: boolean;
  toggleTicker: () => void;
  setTickerPlaying: (b: boolean) => void;
  refresh: () => void;
  refreshing: boolean;
  toasts: ToastMsg[];
  pushToast: (t: Omit<ToastMsg, 'id'>) => void;
  dismissToast: (id: number) => void;
  paletteOpen: boolean;
  setPaletteOpen: (b: boolean) => void;
  goSection: (id: string) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard muss innerhalb von DashboardProvider verwendet werden');
  return ctx;
}

function initialCurrency(): CurrencyCode {
  try {
    const v = localStorage.getItem('vwra-currency');
    if (v === 'CHF' || v === 'EUR' || v === 'USD') return v;
  } catch {
    /* localStorage verfügbar? */
  }
  return 'CHF';
}

function initialTicker(): boolean {
  try {
    const v = localStorage.getItem('vwra-ticker-playing');
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

function initialTheme(): 'light' | 'dark' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(embedded);
  const [dataSource, setDataSource] = useState<DataSourceKind>('embedded');
  const [freshness, setFreshness] = useState<DataFreshness>(() => freshnessOf(embedded.generatedAt));
  const [live, setLive] = useState<Record<string, LiveQuote> | null>(null);
  const [liveAt, setLiveAt] = useState<string | null>(null);
  const [currency, setCurrencyState] = useState<CurrencyCode>(initialCurrency);
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme);
  const [tickerPlaying, setTickerPlayingState] = useState<boolean>(initialTicker);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastId = useRef(1);

  const pushToast = useCallback((t: Omit<ToastMsg, 'id'>) => {
    const id = toastId.current++;
    setToasts((prev) => [...prev.slice(-2), { ...t, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 7500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('vwra-currency', currency);
    } catch {
      /* ignore */
    }
  }, [currency]);

  const setCurrency = useCallback((c: CurrencyCode) => setCurrencyState(c), []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('vwra-theme', theme);
    } catch {
      /* ignore */
    }
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#080b14' : '#f6f5f1');
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  useEffect(() => {
    try {
      localStorage.setItem('vwra-ticker-playing', tickerPlaying ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [tickerPlaying]);

  const toggleTicker = useCallback(() => setTickerPlayingState((p) => !p), []);
  const setTickerPlaying = useCallback((b: boolean) => setTickerPlayingState(b), []);

  const applyRemote = useCallback(
    async (isRefresh: boolean) => {
      setRefreshing(true);
      const remote = await fetchRemoteSnapshot();
      let remoteNewer = false;
      if (remote) {
        if (Date.parse(remote.generatedAt) > Date.parse(embedded.generatedAt)) {
          setSnapshot(remote);
          setDataSource('remote-snapshot');
          remoteNewer = true;
        }
        setFreshness(freshnessOf(remote.generatedAt));
      }

      const quotes = await fetchLiveQuotes();
      if (quotes) {
        setLive(quotes);
        setLiveAt(new Date().toISOString());
        if (isRefresh) {
          pushToast({ tone: 'success', title: 'Daten aktualisiert', body: `Live-Kurse für ${Object.keys(quotes).length} Symbole abgerufen.` });
        }
      } else if (isRefresh) {
        pushToast({ tone: 'info', title: 'Live-Abruf nicht verfügbar', body: 'Der eingebaute Snapshot wird weiter verwendet. Alle Funktionen bleiben offline nutzbar.' });
      } else {
        pushToast({
          tone: 'info',
          title: 'Eingebauter Datenstand',
          body: `Live-Kurse sind im Browser nicht erreichbar. Angezeigt wird der Snapshot vom ${formatDate(embedded.generatedAt)} (${embedded.generatedAt.slice(11, 16)} Uhr Zürich).`,
        });
      }

      if (isRefresh && remoteNewer) {
        pushToast({ tone: 'success', title: 'Neuer Snapshot übernommen', body: 'Die neben der Seite liegende snapshot.json war neuer als der eingebaute Stand.' });
      }
      setRefreshing(false);
    },
    [pushToast],
  );

  useEffect(() => {
    void applyRemote(false);
  }, [applyRemote]);

  const refresh = useCallback(() => {
    void applyRemote(true);
  }, [applyRemote]);

  const goSection = useCallback((id: string) => {
    setPaletteOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      snapshot,
      embedded,
      live,
      liveAt,
      dataSource,
      freshness,
      currency,
      setCurrency,
      theme,
      toggleTheme,
      tickerPlaying,
      toggleTicker,
      setTickerPlaying,
      refresh,
      refreshing,
      toasts,
      pushToast,
      dismissToast,
      paletteOpen,
      setPaletteOpen,
      goSection,
    }),
    [
      snapshot,
      live,
      liveAt,
      dataSource,
      freshness,
      currency,
      setCurrency,
      theme,
      toggleTheme,
      tickerPlaying,
      toggleTicker,
      setTickerPlaying,
      refresh,
      refreshing,
      toasts,
      pushToast,
      dismissToast,
      paletteOpen,
      goSection,
    ],
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

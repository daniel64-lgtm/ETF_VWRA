// Optionaler Live-Abruf im Browser.
// Die Seite funktioniert vollständig mit dem eingebetteten Snapshot.
// Alle Abrufe scheitern still: Bei Fehlern bleibt der Snapshot-Stand erhalten.

import type { LiveQuote, Snapshot } from '../types';

export const LIVE_SYMBOLS = [
  'VWRA.SW',
  'ACWI',
  '^GSPC',
  '^NDX',
  '^STOXX50E',
  '^N225',
  'EEM',
  '^SSMI',
  'CHSPI.SW',
  'EURCHF=X',
  'EURUSD=X',
];

/** Lädt eine neben der Seite liegende snapshot.json (cache: no-store). */
export async function fetchRemoteSnapshot(timeoutMs = 7000): Promise<Snapshot | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch('snapshot.json', { cache: 'no-store', signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json: unknown = await res.json();
    if (!json || typeof json !== 'object') return null;
    const s = json as Partial<Snapshot>;
    if (s.schemaVersion !== 1 || !s.etf || !Array.isArray(s.etf.daily) || !s.generatedAt) return null;
    return s as Snapshot;
  } catch {
    return null;
  }
}

async function fetchOneYahoo(symbol: string, timeoutMs = 6000): Promise<LiveQuote | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`;
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number') return null;
    const previousClose: number | undefined =
      typeof meta.chartPreviousClose === 'number' ? meta.chartPreviousClose : typeof meta.previousClose === 'number' ? meta.previousClose : undefined;
    const changePct = previousClose ? (meta.regularMarketPrice / previousClose - 1) * 100 : undefined;
    return {
      symbol: meta.symbol ?? symbol,
      price: meta.regularMarketPrice,
      previousClose,
      changePct,
      currency: meta.currency,
      at: new Date((meta.regularMarketTime ?? Date.now() / 1000) * 1000).toISOString(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Versucht Live-Kurse zu laden. Erst wird das Hauptsymbol (VWRA.SW) geprüft;
 * schlägt dieser Abruf fehl (Netz/CORS/Rate-Limit), wird sofort null
 * zurückgegeben, statt viele fehlschlagende Anfragen zu feuern.
 * Einzelne Lücken bei den übrigen Symbolen sind erlaubt.
 */
export async function fetchLiveQuotes(symbols: string[] = LIVE_SYMBOLS): Promise<Record<string, LiveQuote> | null> {
  const primary = symbols[0] ?? 'VWRA.SW';
  const probe = await fetchOneYahoo(primary, 5000);
  if (!probe) return null;
  const rest = symbols.slice(1);
  const results = await Promise.allSettled(rest.map((s) => fetchOneYahoo(s)));
  const out: Record<string, LiveQuote> = { [primary]: probe };
  let ok = 1;
  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value) {
      out[rest[i]] = r.value;
      ok += 1;
    }
  });
  return ok > 0 ? out : null;
}

// Währungsumrechnung über die FX-Reihen des Snapshots.
// Alle FX-Kurse sind als "Einheiten der Fremdwährung je 1 EUR" gespeichert.
// EUR ist die Basiswährung mit Kurs 1.

import type { CurrencyCode, FxRate, PricePoint } from '../types';

export type FxMap = Record<string, FxRate>;

export const SUPPORTED_CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'CHF', label: 'Schweizer Franken', symbol: 'CHF' },
  { code: 'EUR', label: 'Euro', symbol: 'EUR' },
  { code: 'USD', label: 'US-Dollar', symbol: 'USD' },
];

/** Neuester FX-Kurs: Einheiten `ccy` je 1 EUR. Fällt auf 1 zurück (EUR oder Lücke). */
export function rateToEur(ccy: string, fx: FxMap): number {
  if (!ccy || ccy === 'EUR') return 1;
  const r = fx[ccy]?.latest;
  return typeof r === 'number' && Number.isFinite(r) && r > 0 ? r : 1;
}

/** Einfache Umrechnung zum letzten verfügbaren Kurs. */
export function convertValue(value: number, fromCcy: string, toCcy: CurrencyCode, fx: FxMap): number {
  if (!Number.isFinite(value)) return value;
  if (fromCcy === toCcy) return value;
  const inEur = fromCcy === 'EUR' ? value : value / rateToEur(fromCcy, fx);
  return toCcy === 'EUR' ? inEur : inEur * rateToEur(toCcy, fx);
}

/** Sortierte FX-Tagesreihe für die historische Umrechnung. */
function fxSorted(rate: FxRate | undefined): PricePoint[] {
  if (!rate || !Array.isArray(rate.daily)) return [];
  return [...rate.daily].sort((a, b) => (a.d < b.d ? -1 : 1));
}

/** Kurs am oder vor dem gesuchten Datum (linearer Scan über vorwärts zeigenden Zeiger). */
export function rateAt(points: PricePoint[], date: string, fallback: number): number {
  if (points.length === 0) return fallback;
  let lo = 0;
  let hi = points.length - 1;
  let ans: PricePoint | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].d <= date) {
      ans = points[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans ? ans.c : points[0].c;
}

/**
 * Rechnet eine komplette Preisreihe datumsscharf um.
 * Verwendet für jeden Tag den FX-Kurs am selben oder letzten vorherigen Tag.
 */
export function convertSeriesHistory(points: PricePoint[], fromCcy: string, toCcy: CurrencyCode, fx: FxMap): PricePoint[] {
  if (fromCcy === toCcy || points.length === 0) return points;
  const fromFx = fromCcy === 'EUR' ? null : fxSorted(fx[fromCcy]);
  const toFx = toCcy === 'EUR' ? null : fxSorted(fx[toCcy]);
  const fromFallback = rateToEur(fromCcy, fx);
  const toFallback = rateToEur(toCcy, fx);
  return points.map((p) => {
    const rFrom = fromCcy === 'EUR' ? 1 : rateAt(fromFx ?? [], p.d, fromFallback);
    const rTo = toCcy === 'EUR' ? 1 : rateAt(toFx ?? [], p.d, toFallback);
    return { d: p.d, c: (p.c / rFrom) * rTo };
  });
}

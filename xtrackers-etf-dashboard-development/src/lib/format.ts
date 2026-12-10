// Zahlen-, Geld- und Datumsformatierung im deutschen Schriftbild.
// Einheitlich: Tausendertrennzeichen ist der Apostroph (1'234'567),
// Dezimaltrennzeichen das Komma (12,34). Datum: tt.mm.jjjj.

import type { CurrencyCode } from '../types';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** Zahl mit Apostroph-Gruppierung und Komma-Dezimaltrennung. */
export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n. v.';
  const fixed = value.toFixed(decimals);
  const negative = fixed.startsWith('-');
  const [intRaw, dec] = fixed.replace('-', '').split('.');
  const grouped = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  const prefix = negative ? '-' : '';
  return prefix + grouped + (decimals > 0 && dec !== undefined ? ',' + dec : '');
}

/** Anteil (0.1234) als Prozent mit Vorzeichen: "+12,34 %". */
export function formatPercent(fraction: number | null | undefined, decimals = 2, withSign = true): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return 'n. v.';
  const p = fraction * 100;
  const sign = p > 0 && withSign ? '+' : p < 0 ? '-' : '';
  return `${sign}${formatNumber(Math.abs(p), decimals)} %`;
}

/** Bereits in Prozent angegebene Werte (z. B. 0.07 für 0,07 %) formatieren. */
export function formatPercentRaw(percent: number | null | undefined, decimals = 2, withSign = false): string {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return 'n. v.';
  const sign = percent > 0 && withSign ? '+' : percent < 0 ? '-' : '';
  return `${sign}${formatNumber(Math.abs(percent), decimals)} %`;
}

const CURRENCY_LABEL: Record<string, string> = {
  EUR: 'EUR',
  CHF: 'CHF',
  USD: 'USD',
  JPY: 'JPY',
};

/** Preis mit bis zu `maxDecimals` Nachkommastellen, ohne überflüssige Nullstellen (9,28 statt 9,280). */
export function formatPrice(value: number | null | undefined, maxDecimals = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n. v.';
  const fixed = value.toFixed(maxDecimals);
  const [intRaw, decRaw] = fixed.replace('-', '').split('.');
  const negative = fixed.startsWith('-');
  const grouped = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  const dec = decRaw ? decRaw.replace(/0+$/, '') : '';
  return (negative ? '-' : '') + grouped + (dec ? ',' + dec : '');
}

/** Geldbetrag im deutschen Format mit Währungskürzel. */
export function formatMoney(value: number | null | undefined, ccy: CurrencyCode | string = 'EUR', decimals?: number): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n. v.';
  const d = decimals ?? (ccy === 'JPY' ? 0 : 2);
  return `${formatNumber(value, d)} ${CURRENCY_LABEL[ccy] ?? ccy}`;
}

/** Kompakte Beträge: 164,95 Mio. / 57,0 Mrd. */
export function formatMillions(valueMio: number | null | undefined, ccy = 'EUR'): string {
  if (valueMio === null || valueMio === undefined || !Number.isFinite(valueMio)) return 'nicht verifiziert';
  const label = CURRENCY_LABEL[ccy] ?? ccy;
  if (Math.abs(valueMio) >= 1000) return `${formatNumber(valueMio / 1000, 2)} Mrd. ${label}`;
  return `${formatNumber(valueMio, 1)} Mio. ${label}`;
}

/** YYYY-MM-DD → tt.mm.jjjj */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'n. v.';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

/** ISO-Zeitstempel als Datum+Zeit in Europe/Zurich. */
export function formatDateTimeZurich(iso: string | null | undefined): string {
  if (!iso) return 'n. v.';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
  const time = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  return `${date}, ${time} Uhr`;
}

export function formatTimeZurich(iso: string | null | undefined): string {
  if (!iso) return 'n. v.';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

/** 'YYYY-MM' → 'Nov 2026' */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${MONTHS_SHORT[m - 1]} ${y}`;
}

export function monthShort(index0: number): string {
  return MONTHS_SHORT[index0] ?? '';
}

export function monthLong(index0: number): string {
  return MONTHS_LONG[index0] ?? '';
}

/** Relative Angabe wie "vor 3 Stunden" auf Deutsch. */
export function timeAgoDe(iso: string, now: number = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 'unbekannt';
  const diffMin = Math.max(0, Math.round((now - t) / 60000));
  if (diffMin < 1) return 'gerade eben';
  if (diffMin < 60) return `vor ${diffMin} Minute${diffMin === 1 ? '' : 'n'}`;
  const h = Math.round(diffMin / 60);
  if (h < 24) return `vor ${h} Stunde${h === 1 ? '' : 'n'}`;
  const days = Math.round(h / 24);
  return `vor ${days} Tag${days === 1 ? '' : 'en'}`;
}

/** Datenstand-Kennzeichnung nach der 20-Stunden-Regel. */
export function freshnessOf(generatedAtIso: string, now: number = Date.now()): 'snapshot' | 'stale' {
  const t = Date.parse(generatedAtIso);
  if (Number.isNaN(t)) return 'stale';
  return (now - t) / 3_600_000 > 20 ? 'stale' : 'snapshot';
}

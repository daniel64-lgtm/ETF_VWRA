// Statistische Funktionen für das Dashboard.
// Reine Funktionen ohne React, damit sie sich gut testen lassen.
// Alle Renditen werden als Brüche geliefert (0.01 = 1 %).

import type { PricePoint } from '../types';

// ---------------------------------------------------------------------------
// Grundlagen
// ---------------------------------------------------------------------------

export function parseISODate(d: string): number {
  return Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
}

export function closes(points: PricePoint[]): number[] {
  return points.map((p) => p.c);
}

export function lastOf(points: PricePoint[]): PricePoint | undefined {
  return points.length > 0 ? points[points.length - 1] : undefined;
}

/** Einfacher gleitender Durchschnitt; die ersten `period - 1` Werte sind null. */
export function sma(values: number[], period: number): (number | null)[] {
  if (period <= 0) return values.map(() => null);
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function smaLatest(points: PricePoint[], period: number): number | null {
  const line = sma(closes(points), period);
  for (let i = line.length - 1; i >= 0; i--) {
    if (line[i] !== null) return line[i];
  }
  return null;
}

/** Tägliche Renditen zwischen aufeinanderfolgenden Schlusskursen. */
export function dailyReturns(values: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1] > 0) out.push(values[i] / values[i - 1] - 1);
  }
  return out;
}

/** Rendite über den gesamten Zeitraum (letzter/erster Kurs - 1). */
export function totalReturn(points: PricePoint[]): number | null {
  if (points.length < 2) return null;
  const first = points[0]?.c;
  const last = points[points.length - 1]?.c;
  if (!first || first <= 0 || last === undefined) return null;
  return last / first - 1;
}

/** Rendite über die letzten `days` Kalendertage (nächster verfügbarer Kurs). */
export function returnOverDays(points: PricePoint[], days: number): number | null {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const targetT = parseISODate(last.d) - days * 86_400_000;
  let base: PricePoint | null = null;
  for (let i = points.length - 1; i >= 0; i--) {
    if (parseISODate(points[i].d) <= targetT) {
      base = points[i];
      break;
    }
  }
  // Wenn der Zeitraum weiter zurückliegt als die Historie, ersten Punkt nehmen.
  if (!base) base = points[0];
  if (!base || base.c <= 0) return null;
  return last.c / base.c - 1;
}

// ---------------------------------------------------------------------------
// Risikokennzahlen
// ---------------------------------------------------------------------------

/** Annualisierte Volatilität aus Renditen (Standardabweichung * sqrt(252)). */
export function volatility(returns: number[], periodsPerYear = 252): number {
  if (returns.length < 2) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, r) => a + (r - mean) * (r - mean), 0) / (returns.length - 1);
  return Math.sqrt(Math.max(0, variance)) * Math.sqrt(periodsPerYear);
}

export function annualizedVolatility(points: PricePoint[]): number {
  return volatility(dailyReturns(closes(points)));
}

export interface DrawdownPoint {
  d: string;
  dd: number;
}

export interface DrawdownResult {
  /** Maximaler Drawdown als negativer Bruch (-0.23 = -23 %). */
  mdd: number;
  peak: number;
  trough: number;
  peakDate?: string;
  troughDate?: string;
  series: DrawdownPoint[];
}

/** Maximale Unterwasserphase und komplette Drawdown-Kurve. */
export function maxDrawdown(points: PricePoint[]): DrawdownResult {
  const series: DrawdownPoint[] = [];
  let peak = -Infinity;
  let peakDate: string | undefined;
  let mdd = 0;
  let trough = 0;
  let troughDate: string | undefined;
  let mddPeakDate: string | undefined;

  for (const p of points) {
    if (p.c > peak) {
      peak = p.c;
      peakDate = p.d;
    }
    const dd = peak > 0 ? p.c / peak - 1 : 0;
    series.push({ d: p.d, dd });
    if (dd < mdd) {
      mdd = dd;
      trough = p.c;
      troughDate = p.d;
      mddPeakDate = peakDate;
    }
  }
  return { mdd, peak: peak === -Infinity ? 0 : peak, trough, peakDate: mddPeakDate, troughDate, series };
}

// ---------------------------------------------------------------------------
// Ausrichtung von Zeitreihen
// ---------------------------------------------------------------------------

export interface AlignedSeries {
  dates: string[];
  columns: Record<string, number[]>;
}

/**
 * Inner Join mehrerer Reihen nach genauem Datum (YYYY-MM-DD).
 * Fehlt an einem Datum auch nur eine Reihe, fällt der Tag heraus.
 */
export function alignByDate(entries: { key: string; points: PricePoint[] }[]): AlignedSeries {
  if (entries.length === 0) return { dates: [], columns: {} };
  const maps = entries.map((e) => {
    const m = new Map<string, number>();
    for (const p of e.points) if (!m.has(p.d)) m.set(p.d, p.c);
    return m;
  });
  const common: string[] = [];
  for (const d of maps[0].keys()) {
    if (maps.every((m) => m.has(d))) common.push(d);
  }
  common.sort();
  const columns: Record<string, number[]> = {};
  entries.forEach((e, i) => {
    const m = maps[i];
    columns[e.key] = common.map((d) => m.get(d) as number);
  });
  return { dates: common, columns };
}

export interface UnionAlignedSeries {
  dates: string[];
  columns: Record<string, (number | null)[]>;
}

/**
 * Vereinigt alle Daten (Union, äusserer Join) und füllt Lücken per
 * Forward Fill. Vor dem ersten eigenen Wert bleibt ein Tag null, damit
 * kürzere Reihen (z. B. der erst 2026 aufgelegte ETF) sauber dargestellt werden.
 */
export function alignUnion(entries: { key: string; points: PricePoint[] }[]): UnionAlignedSeries {
  const dateSet = new Set<string>();
  const maps = entries.map((e) => {
    const m = new Map<string, number>();
    for (const p of e.points) {
      dateSet.add(p.d);
      if (!m.has(p.d)) m.set(p.d, p.c);
    }
    return m;
  });
  const dates = [...dateSet].sort();
  const columns: Record<string, (number | null)[]> = {};
  entries.forEach((e, i) => {
    const m = maps[i];
    const col: (number | null)[] = [];
    let last: number | null = null;
    for (const d of dates) {
      const v = m.get(d);
      if (v !== undefined) {
        last = v;
        col.push(v);
      } else {
        col.push(last);
      }
    }
    columns[e.key] = col;
  });
  return { dates, columns };
}

/** Normiert eine Reihe auf Startwert `base` (Standard 100). */
export function normalize(points: PricePoint[], base = 100): PricePoint[] {
  if (points.length === 0) return [];
  const start = points[0].c;
  if (!(start > 0)) return points.map((p) => ({ ...p }));
  return points.map((p) => ({ d: p.d, c: (p.c / start) * base }));
}

/**
 * Normiert mehrere Reihen auf gemeinsamen Daten (Inner Join) auf 100.
 * So sind Verlaufsvergleiche ohne Verzerrung durch unterschiedliche Starttage möglich.
 */
export function alignedNormalized(entries: { key: string; points: PricePoint[] }[], base = 100): { dates: string[]; lines: Record<string, number[]> } {
  const aligned = alignByDate(entries);
  const lines: Record<string, number[]> = {};
  for (const key of Object.keys(aligned.columns)) {
    const col = aligned.columns[key];
    const start = col[0];
    lines[key] = start > 0 ? col.map((v) => (v / start) * base) : col.map(() => 0);
  }
  return { dates: aligned.dates, lines };
}

// ---------------------------------------------------------------------------
// Marktlagen-Faustregel
// ---------------------------------------------------------------------------

export type Mood = 'bull' | 'bear' | 'sideways';

export interface MoodResult {
  mood: Mood;
  price: number | null;
  ma50: number | null;
  ret20: number | null;
  hasEnoughData: boolean;
}

/**
 * Bulle = Kurs über 50-Tage-Schnitt UND 20-Tage-Rendite positiv.
 * Bär   = Kurs unter 50-Tage-Schnitt UND 20-Tage-Rendite negativ.
 * Sonst Seitwärts.
 */
export function marketMood(points: PricePoint[]): MoodResult {
  const price = points.length > 0 ? points[points.length - 1].c : null;
  const ma50 = smaLatest(points, 50);
  const ret20 = returnOverDays(points, 28); // ~20 Handelstage
  const hasEnoughData = points.length >= 50 && ma50 !== null && ret20 !== null && price !== null;
  let mood: Mood = 'sideways';
  if (hasEnoughData && price !== null && ma50 !== null && ret20 !== null) {
    if (price > ma50 && ret20 > 0) mood = 'bull';
    else if (price < ma50 && ret20 < 0) mood = 'bear';
  }
  return { mood, price, ma50, ret20, hasEnoughData };
}

// ---------------------------------------------------------------------------
// Monatsrenditen
// ---------------------------------------------------------------------------

export interface MonthReturn {
  /** YYYY-MM */
  month: string;
  year: number;
  monthIndex0: number;
  ret: number;
  close: number;
}

/** Letzter Schlusskurs je Monat (YYYY-MM). */
export function monthlyCloses(points: PricePoint[]): { month: string; close: number; date: string }[] {
  const map = new Map<string, { close: number; date: string }>();
  for (const p of points) {
    const month = p.d.slice(0, 7);
    map.set(month, { close: p.c, date: p.d }); // Punkte sind chronologisch sortiert
  }
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([month, v]) => ({ month, close: v.close, date: v.date }));
}

/** Monatsrenditen: Rendite eines Monats gegenüber dem Vormonats-Schluss. */
export function monthlyReturns(points: PricePoint[]): MonthReturn[] {
  const mc = monthlyCloses(points);
  const out: MonthReturn[] = [];
  for (let i = 1; i < mc.length; i++) {
    const prev = mc[i - 1].close;
    const cur = mc[i];
    if (prev > 0) {
      const [y, m] = cur.month.split('-').map(Number);
      out.push({ month: cur.month, year: y, monthIndex0: m - 1, ret: cur.close / prev - 1, close: cur.close });
    }
  }
  return out;
}

/** Renditen der letzten `count` Monate, chronologisch (älteste zuerst). */
export function lastMonthlyReturns(points: PricePoint[], count: number): MonthReturn[] {
  return monthlyReturns(points).slice(-count);
}

// ---------------------------------------------------------------------------
// Sparplan-Simulation (historisch)
// ---------------------------------------------------------------------------

export interface SavingsResult {
  requestedMonths: number;
  usedMonths: number;
  monthlyAmount: number;
  contributions: number;
  /** Endwert ETF in Originalwährung der ETF-Reihe. */
  etfValue: number | null;
  /** Endwert Benchmark in deren Originalwährung. */
  benchValue: number | null;
  etfUsed: MonthReturn[];
  benchUsed: MonthReturn[];
  enoughHistory: boolean;
  startMonth?: string;
  endMonth?: string;
}

function growWithReturns(amount: number, rets: MonthReturn[]): number {
  let value = 0;
  for (const m of rets) {
    value = (value + amount) * (1 + m.ret);
  }
  return value;
}

/**
 * Monatsrenditen abgeschlossener Monate. Der aktuell laufende Monat wird
 * entfernt, wenn sein letzter Datenpunkt vor dem 25. liegt (also offensichtlich
 * unvollständig ist).
 */
export function completedMonthlyReturns(points: PricePoint[]): MonthReturn[] {
  const all = monthlyReturns(points);
  const mc = monthlyCloses(points);
  const lastBucket = mc[mc.length - 1];
  if (lastBucket && Number(lastBucket.date.slice(8, 10)) < 25) {
    return all.filter((m) => m.month !== lastBucket.month);
  }
  return all;
}

/**
 * Simuliert einen monatlichen Sparplan über die letzten `months` vollständig
 * verfügbaren Monate. Die gleichen Kalendermonate werden für die Benchmark
 * verwendet. Reicht die ETF-Historie nicht, wird mit den vorhandenen Monaten
 * gerechnet und `enoughHistory = false` gesetzt.
 */
export function simulateSavings(etf: PricePoint[], benchmark: PricePoint[], monthlyAmount: number, months: 3 | 6 | 12): SavingsResult {
  const etfAll = completedMonthlyReturns(etf);
  const etfUsed = etfAll.slice(-months);
  const enoughHistory = etfAll.length >= months;

  const benchAll = completedMonthlyReturns(benchmark);
  const benchByMonth = new Map(benchAll.map((m) => [m.month, m]));
  const benchUsed = etfUsed.map((m) => benchByMonth.get(m.month)).filter((m): m is MonthReturn => Boolean(m));

  const contributions = monthlyAmount * etfUsed.length;
  const etfValue = etfUsed.length > 0 ? growWithReturns(monthlyAmount, etfUsed) : null;
  const benchValue = benchUsed.length === etfUsed.length && benchUsed.length > 0 ? growWithReturns(monthlyAmount, benchUsed) : null;

  return {
    requestedMonths: months,
    usedMonths: etfUsed.length,
    monthlyAmount,
    contributions,
    etfValue,
    benchValue,
    etfUsed,
    benchUsed,
    enoughHistory,
    startMonth: etfUsed[0]?.month,
    endMonth: etfUsed[etfUsed.length - 1]?.month,
  };
}

// ---------------------------------------------------------------------------
// Lognormal-Szenarien (rein illustrativ)
// ---------------------------------------------------------------------------

export interface ScenarioBounds {
  years: number;
  /** 5. Perzentil (Untergrenze). */
  low: number;
  /** Median (Mittel). */
  mid: number;
  /** 95. Perzentil (Obergrenze). */
  high: number;
  expectedReturn: number;
  volatility: number;
}

const Z_05 = -1.6448536269514722;
const Z_95 = 1.6448536269514722;

/**
 * Lognormal-Modell: erwartete Rendite `r` als Jahreswert (Bruch),
 * Volatilität `sigma` als Jahreswert (Bruch). Der Median nutzt die
 * Log-Drift r - sigma²/2, damit der Erwartungswert bei r liegt.
 * sigma = 0 liefert den deterministischen Zinseszins.
 */
export function scenarioBounds(amount: number, expectedReturn: number, sigma: number, years: number): ScenarioBounds {
  const t = Math.max(0, years);
  if (sigma <= 0) {
    const v = amount * Math.pow(1 + expectedReturn, t);
    return { years, low: v, mid: v, high: v, expectedReturn, volatility: 0 };
  }
  const drift = expectedReturn - (sigma * sigma) / 2;
  const logMid = Math.log(amount) + drift * t;
  const sd = sigma * Math.sqrt(t);
  return {
    years,
    low: Math.exp(logMid + Z_05 * sd),
    mid: Math.exp(logMid),
    high: Math.exp(logMid + Z_95 * sd),
    expectedReturn,
    volatility: sigma,
  };
}

/** Alle vier im UI gezeigten Horizonte. */
export function scenarioHorizons(amount: number, expectedReturnPct: number, volPct: number): ScenarioBounds[] {
  const r = expectedReturnPct / 100;
  const s = volPct / 100;
  return [1, 3, 5, 10].map((y) => scenarioBounds(amount, r, s, y));
}

// ---------------------------------------------------------------------------
// Kennzahlen-Bündel für den Kopf/die Fakten
// ---------------------------------------------------------------------------

export interface QuickStats {
  last: number | null;
  dayChange: number | null;
  dayChangePct: number | null;
  ret1m: number | null;
  ret3m: number | null;
  retYtd: number | null;
  ret1y: number | null;
  volAnnual: number;
  mdd: number;
  ma50: number | null;
  ma200: number | null;
}

export function computeQuickStats(points: PricePoint[], meta?: { price?: number; previousClose?: number; changePct?: number }): QuickStats {
  const last = lastOf(points)?.c ?? meta?.price ?? null;
  const lastPoint = lastOf(points);
  const prevPoint = points.length >= 2 ? points[points.length - 2] : null;
  // Die Tagesveränderung wird immer aus den letzten beiden verfügbaren
  // Schlusskursen berechnet. Meta-Angaben von Yahoo (chartPreviousClose bezieht
  // sich bei langen Zeiträumen auf den ersten Balken) dienen nur als Fallback.
  const dayChangePct =
    lastPoint && prevPoint && prevPoint.c > 0 ? lastPoint.c / prevPoint.c - 1 : meta?.changePct !== undefined ? meta.changePct / 100 : null;
  const dayChange = lastPoint && prevPoint ? lastPoint.c - prevPoint.c : meta?.price && meta?.previousClose ? meta.price - meta.previousClose : null;

  // YTD: erster Kurs des laufenden Jahres
  let ytdBase: PricePoint | null = null;
  const year = lastPoint ? Number(lastPoint.d.slice(0, 4)) : new Date().getFullYear();
  for (const p of points) {
    if (Number(p.d.slice(0, 4)) === year) {
      ytdBase = p;
      break;
    }
  }

  return {
    last,
    dayChange,
    dayChangePct,
    ret1m: returnOverDays(points, 30),
    ret3m: returnOverDays(points, 91),
    retYtd: ytdBase && lastPoint ? lastPoint.c / ytdBase.c - 1 : null,
    ret1y: returnOverDays(points, 365),
    volAnnual: annualizedVolatility(points),
    mdd: maxDrawdown(points).mdd,
    ma50: smaLatest(points, 50),
    ma200: smaLatest(points, 200),
  };
}

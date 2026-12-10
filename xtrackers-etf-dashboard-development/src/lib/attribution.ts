// Beiträge zur Veränderung: zerlegt den Kursverlauf in monatliche
// Wasserfall-Zeilen (Start, monatliche Beiträge, aktueller Endstand).

import type { PricePoint } from '../types';
import { monthlyCloses } from './stats';
import { monthLabel } from './format';

export interface WaterfallRow {
  id: string;
  label: string;
  kind: 'start' | 'delta' | 'end';
  /** Absolute Höhe der Zeile: Start-/Endwert bzw. vorzeichenbehafteter Beitrag. */
  value: number;
  /** Kursbasis vor dem Beitrag (für die Balkenpositionierung). */
  base: number;
  /** Prozentualer Beitrag gegenüber dem Vormonatsschluss. */
  pct: number | null;
  date?: string;
}

/**
 * Erzeugt die letzten `count` monatlichen Beiträge.
 * Der erste Wert ist der Schlussstand vor dem ersten angezeigten Monat,
 * die Delta-Zeilen sind die Monatsveränderungen, die letzte Zeile der Endstand.
 */
export function monthlyWaterfall(points: PricePoint[], count = 6): WaterfallRow[] {
  const mc = monthlyCloses(points);
  if (mc.length === 0) return [];

  const transitionCount = Math.min(count, Math.max(0, mc.length - 1));
  const startIndex = mc.length - 1 - transitionCount;
  const window = mc.slice(startIndex);

  const rows: WaterfallRow[] = [];
  const first = window[0];
  rows.push({
    id: 'wf-start',
    label: `Start ${monthLabel(first.month)}`,
    kind: 'start',
    value: first.close,
    base: 0,
    pct: null,
    date: first.date,
  });

  for (let i = 1; i < window.length; i++) {
    const prev = window[i - 1].close;
    const cur = window[i];
    const delta = cur.close - prev;
    rows.push({
      id: `wf-${cur.month}`,
      label: monthLabel(cur.month),
      kind: 'delta',
      value: delta,
      base: prev,
      pct: prev > 0 ? delta / prev : null,
      date: cur.date,
    });
  }

  const last = mc[mc.length - 1];
  rows.push({
    id: 'wf-end',
    label: 'Aktuell',
    kind: 'end',
    value: last.close,
    base: 0,
    pct: null,
    date: last.date,
  });

  return rows;
}

/** Summen der positiven und negativen Beiträge (für die Zusammenfassung). */
export function waterfallTotals(rows: WaterfallRow[]): { positive: number; negative: number; net: number } {
  let positive = 0;
  let negative = 0;
  for (const r of rows) {
    if (r.kind !== 'delta') continue;
    if (r.value >= 0) positive += r.value;
    else negative += r.value;
  }
  return { positive, negative, net: positive + negative };
}

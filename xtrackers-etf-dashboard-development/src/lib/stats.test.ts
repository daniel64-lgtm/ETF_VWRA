import { describe, it, expect } from 'vitest';
import type { PricePoint } from '../types';
import {
  sma,
  dailyReturns,
  volatility,
  maxDrawdown,
  alignByDate,
  normalize,
  alignedNormalized,
  marketMood,
  monthlyReturns,
  simulateSavings,
  scenarioBounds,
  returnOverDays,
  totalReturn,
} from './stats';

const pts = (pairs: [string, number][]): PricePoint[] => pairs.map(([d, c]) => ({ d, c }));

describe('sma', () => {
  it('berechnet gleitende Durchschnitte mit null in der Anfangsphase', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it('liefert leeres Feld bei Periode 0', () => {
    expect(sma([1, 2], 0)).toEqual([null, null]);
  });
});

describe('dailyReturns', () => {
  it('berechnet relative Änderungen', () => {
    const r = dailyReturns([100, 110, 99]);
    expect(r[0]).toBeCloseTo(0.1, 10);
    expect(r[1]).toBeCloseTo(-0.1, 10);
  });
});

describe('volatility', () => {
  it('annualisiert die Stichproben-Standardabweichung mit sqrt(252)', () => {
    const v = volatility([0.01, -0.01, 0.01, -0.01]);
    expect(v).toBeGreaterThan(0.18);
    expect(v).toBeLessThan(0.19);
  });
  it('ist 0 bei zu wenigen Werten', () => {
    expect(volatility([0.01])).toBe(0);
    expect(volatility([])).toBe(0);
  });
});

describe('maxDrawdown', () => {
  it('findet den grössten Hoch-Tief-Rückgang', () => {
    const r = maxDrawdown(
      pts([
        ['2026-01-01', 10],
        ['2026-01-02', 12],
        ['2026-01-03', 8],
        ['2026-01-04', 9],
        ['2026-01-05', 6],
        ['2026-01-06', 11],
      ]),
    );
    expect(r.mdd).toBeCloseTo(-0.5, 10);
    expect(r.peakDate).toBe('2026-01-02');
    expect(r.troughDate).toBe('2026-01-05');
    expect(r.series).toHaveLength(6);
    expect(r.series[5].dd).toBeCloseTo(11 / 12 - 1, 10);
  });
});

describe('alignByDate', () => {
  it('führt einen Inner Join nach Datum durch', () => {
    const a = pts([
      ['2026-01-01', 1],
      ['2026-01-02', 2],
      ['2026-01-03', 3],
    ]);
    const b = pts([
      ['2026-01-02', 20],
      ['2026-01-03', 30],
      ['2026-01-04', 40],
    ]);
    const aligned = alignByDate([
      { key: 'A', points: a },
      { key: 'B', points: b },
    ]);
    expect(aligned.dates).toEqual(['2026-01-02', '2026-01-03']);
    expect(aligned.columns.A).toEqual([2, 3]);
    expect(aligned.columns.B).toEqual([20, 30]);
  });
});

describe('normalize / alignedNormalized', () => {
  it('normiert auf 100', () => {
    const n = normalize(pts([['2026-01-01', 50], ['2026-01-02', 75]]));
    expect(n[0].c).toBe(100);
    expect(n[1].c).toBe(150);
  });
  it('normiert gemeinsam ausgerichtete Reihen', () => {
    const { dates, lines } = alignedNormalized([
      { key: 'A', points: pts([['2026-01-01', 10], ['2026-01-02', 20]]) },
      { key: 'B', points: pts([['2026-01-01', 100], ['2026-01-02', 100]]) },
    ]);
    expect(dates).toHaveLength(2);
    expect(lines.A).toEqual([100, 200]);
    expect(lines.B).toEqual([100, 100]);
  });
});

describe('marketMood', () => {
  it('erkennt einen Bullen bei stetigem Aufwärtstrend', () => {
    const up: PricePoint[] = Array.from({ length: 70 }, (_, i) => ({ d: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`, c: 100 + i }));
    const r = marketMood(up);
    expect(r.hasEnoughData).toBe(true);
    expect(r.mood).toBe('bull');
  });
  it('erkennt einen Bären bei stetigem Abwärtstrend', () => {
    const down: PricePoint[] = Array.from({ length: 70 }, (_, i) => ({ d: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`, c: 200 - i }));
    expect(marketMood(down).mood).toBe('bear');
  });
  it('stuft einen flachen Verlauf als Seitwärts ein', () => {
    const flat: PricePoint[] = Array.from({ length: 60 }, (_, i) => ({ d: `2026-02-${String((i % 28) + 1).padStart(2, '0')}`, c: 100 }));
    expect(marketMood(flat).mood).toBe('sideways');
  });
});

describe('monthlyReturns', () => {
  const history = pts([
    ['2026-01-15', 100],
    ['2026-01-30', 110],
    ['2026-02-13', 110],
    ['2026-02-27', 121],
    ['2026-03-15', 121],
    ['2026-03-31', 133.1],
  ]);
  it('berechnet Monatsrenditen gegenüber dem Vormonatsschluss', () => {
    const m = monthlyReturns(history);
    expect(m).toHaveLength(2);
    expect(m[0].month).toBe('2026-02');
    expect(m[0].ret).toBeCloseTo(0.1, 10);
    expect(m[1].month).toBe('2026-03');
    expect(m[1].ret).toBeCloseTo(0.1, 10);
  });
  it('simuliert den Sparplan korrekt', () => {
    const r = simulateSavings(history, history, 100, 3);
    expect(r.usedMonths).toBe(2);
    expect(r.enoughHistory).toBe(false);
    expect(r.contributions).toBe(200);
    // Nach Feb: (0+100)*1.1 = 110; nach März: (110+100)*1.1 = 231
    expect(r.etfValue).toBeCloseTo(231, 8);
    expect(r.benchValue).toBeCloseTo(231, 8);
  });
  it('meldet ausreichende Historie bei 2 verfügbaren Monaten für 3-Monats-Wahl nicht fälschlich', () => {
    const r = simulateSavings(history, history, 50, 3);
    expect(r.requestedMonths).toBe(3);
    expect(r.usedMonths).toBeLessThan(r.requestedMonths);
  });
});

describe('scenarioBounds', () => {
  it('liefert bei Volatilität 0 den deterministischen Zinseszins', () => {
    const r = scenarioBounds(10_000, 0.12, 0, 10);
    const expected = 10_000 * Math.pow(1.12, 10);
    expect(r.low).toBeCloseTo(expected, 6);
    expect(r.mid).toBeCloseTo(expected, 6);
    expect(r.high).toBeCloseTo(expected, 6);
  });
  it('ordnet Untergrenze, Median und Obergrenze bei Volatilität > 0', () => {
    const r = scenarioBounds(10_000, 0.07, 0.18, 10);
    expect(r.low).toBeLessThan(r.mid);
    expect(r.mid).toBeLessThan(r.high);
    expect(r.low).toBeGreaterThan(0);
    // Median mit Drift r - sigma²/2
    const median = 10_000 * Math.exp((0.07 - (0.18 * 0.18) / 2) * 10);
    expect(r.mid).toBeCloseTo(median, 4);
  });
});

describe('weitere Helfer', () => {
  it('returnOverDays findet den Basiswert per Kalenderdatum', () => {
    const r = returnOverDays(
      pts([
        ['2026-01-01', 100],
        ['2026-01-15', 105],
        ['2026-02-01', 110],
      ]),
      31,
    );
    expect(r).toBeCloseTo(0.1, 10);
  });
  it('totalReturn berechnet die Gesamtrendite', () => {
    expect(totalReturn(pts([['2026-01-01', 80], ['2026-12-01', 100]]))).toBeCloseTo(0.25, 10);
    expect(totalReturn(pts([['2026-01-01', 80]]))).toBeNull();
  });
});

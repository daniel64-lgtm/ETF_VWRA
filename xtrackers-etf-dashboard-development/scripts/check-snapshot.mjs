#!/usr/bin/env node
/**
 * check-snapshot.mjs
 * Prueft src/data/snapshot.json auf Vollstaendigkeit (VWRA in CHF als Haupt-ETF,
 * Indizes, Wechselkurse, Stammdaten) und Aktualitaet.
 *
 * Aufruf: node scripts/check-snapshot.mjs [--strict]
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict');
const path = join(root, 'src', 'data', 'snapshot.json');

const errors = [];
const warnings = [];

let raw;
try {
  raw = readFileSync(path, 'utf8');
} catch (err) {
  console.error(`[check] snapshot.json nicht lesbar: ${err.message}`);
  process.exit(1);
}

let snap;
try {
  snap = JSON.parse(raw);
} catch (err) {
  console.error(`[check] snapshot.json ist kein gueltiges JSON: ${err.message}`);
  process.exit(1);
}

const REQUIRED_SERIES = ['ACWI', 'SPX', 'NDX', 'SX5E', 'N225', 'EEM', 'SMI', 'SPI'];
const REQUIRED_FX = ['CHF', 'USD'];

function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

assert(snap && typeof snap === 'object', 'Snapshot ist kein Objekt.');
assert(typeof snap.generatedAt === 'string' && !Number.isNaN(Date.parse(snap.generatedAt)), 'generatedAt fehlt oder ungueltig.');
assert(snap.etf && Array.isArray(snap.etf.daily) && snap.etf.daily.length > 100, 'etf.daily fehlt oder hat zu wenige Punkte (< 101).');
assert(snap.etf?.ccy === 'CHF', `etf.ccy muss CHF sein (ist ${snap.etf?.ccy}).`);
assert(snap.etf?.yahoo === 'VWRA.SW', `etf.yahoo muss VWRA.SW sein (ist ${snap.etf?.yahoo}).`);

for (const key of REQUIRED_SERIES) {
  const s = snap.series?.[key];
  assert(s && Array.isArray(s.daily) && s.daily.length > 100, `series.${key} fehlt oder hat zu wenige Tagesdaten (< 101).`);
}
for (const key of REQUIRED_FX) {
  const f = snap.fx?.[key];
  assert(f && typeof f.latest === 'number' && f.latest > 0, `fx.${key} fehlt oder ist ungueltig.`);
}
assert(Array.isArray(snap.peers) && snap.peers.length >= 3, 'Es werden mindestens 3 Peer-ETFs erwartet.');
assert(Array.isArray(snap.news) && snap.news.length >= 3, 'Mindestens 3 News-Eintraege erwartet.');
assert(Array.isArray(snap.sectors) && snap.sectors.length >= 5, 'Sektoraufteilung fehlt.');

for (const [name, s] of [['ETF', snap.etf], ...REQUIRED_SERIES.map((k) => [k, snap.series?.[k]])]) {
  if (!s || !Array.isArray(s.daily)) continue;
  const bad = s.daily.filter((p) => !p || typeof p.d !== 'string' || typeof p.c !== 'number' || !Number.isFinite(p.c) || p.c <= 0);
  if (bad.length > 0) errors.push(`Reihe ${name}: ${bad.length} ungueltige Punkte.`);
}

let ageHours = null;
if (snap.generatedAt) {
  ageHours = (Date.now() - Date.parse(snap.generatedAt)) / 3_600_000;
  if (ageHours > 20) warnings.push(`Datenstand ist ${ageHours.toFixed(1)} h alt (Schwelle 20 h).`);
  if (ageHours > 24 * 14) errors.push(`Datenstand ist mehr als 14 Tage alt (${ageHours.toFixed(0)} h).`);
}

console.log('\n[check] Vanguard FTSE All-World (VWRA in CHF) Snapshot-Pruefung');
console.log('='.repeat(64));
console.log(`  generatedAt : ${snap.generatedAt}`);
console.log(`  dataDate    : ${snap.dataDate ?? 'n. v.'}`);
if (ageHours !== null) console.log(`  Alter       : ${ageHours.toFixed(1)} Stunden`);
console.log('');
const rows = [['ETF', snap.etf], ...REQUIRED_SERIES.map((k) => [k, snap.series?.[k]])];
for (const [key, s] of rows) {
  if (!s) {
    console.log(`  ${key.padEnd(6)} FEHLT`);
    continue;
  }
  const last = s.daily[s.daily.length - 1];
  const first = s.daily[0];
  console.log(
    `  ${key.padEnd(6)} ${String(s.daily.length).padStart(5)} Tage  ${first?.d ?? 'n. v.'} -> ${last?.d ?? 'n. v.'}  letzter Schluss ${last?.c?.toFixed?.(2) ?? 'n. v.'} ${s.ccy ?? ''}`,
  );
}
console.log('');
for (const key of REQUIRED_FX) {
  const f = snap.fx?.[key];
  if (f) console.log(`  fx EUR->${key}: ${f.latest}`);
}
console.log('='.repeat(64));
for (const w of warnings) console.warn(`  WARNUNG: ${w}`);
for (const e of errors) console.error(`  FEHLER: ${e}`);

if (errors.length > 0 || (strict && warnings.length > 0)) {
  console.error(`\n[check] NICHT BESTANDEN (${errors.length} Fehler, ${warnings.length} Warnungen).\n`);
  process.exit(1);
}
console.log(`\n[check] BESTANDEN (${warnings.length} Warnungen).\n`);

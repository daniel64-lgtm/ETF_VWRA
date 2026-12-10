#!/usr/bin/env node
/**
 * fetch-snapshot.mjs
 * ------------------
 * Holt Kurse von Yahoo Finance (Chart API, Fallback: Stooq CSV / lokaler Cache)
 * für den Vanguard FTSE All-World UCITS ETF (Acc) in CHF an der SIX (VWRA.SW,
 * ISIN IE00BK5BQT80, Valor 48616202) sowie Vergleichsindizes und FX-Raten
 * und schreibt src/data/snapshot.json sowie public/snapshot.json.
 *
 * Aufruf:
 *   node scripts/fetch-snapshot.mjs [--range=5y] [--cache-only] [--no-network]
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const range = args.find((a) => a.startsWith('--range='))?.split('=')[1] || '5y';
const noNetwork = args.includes('--no-network');
const cacheOnly = args.includes('--cache-only');

const CACHE_DIR = join(tmpdir(), 'vwra-snapshot-cache');
const LEGACY_CACHE_DIR = join(tmpdir(), 'xtrackers-snapshot-cache');
mkdirSync(CACHE_DIR, { recursive: true });
const cacheFile = (symbol) => join(CACHE_DIR, symbol.replace(/[^a-zA-Z0-9._-]/g, '_') + '.json');
const legacyCacheFile = (symbol) => join(LEGACY_CACHE_DIR, symbol.replace(/[^a-zA-Z0-9._-]/g, '_') + '.json');

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const ETF_DEF = {
  key: 'ETF',
  name: 'Vanguard FTSE All-World UCITS ETF (USD) Accumulating',
  isin: 'IE00BK5BQT80',
  candidates: ['VWRA.SW'],
  ccy: 'CHF',
  yahoo: 'VWRA.SW',
};

const SERIES_DEFS = [
  { key: 'ACWI', name: 'MSCI ACWI (iShares ACWI ETF)', candidates: ['ACWI'], ccy: 'USD', yahoo: 'ACWI' },
  { key: 'SPX', name: 'S&P 500', candidates: ['^GSPC'], ccy: 'USD', yahoo: '^GSPC' },
  { key: 'NDX', name: 'Nasdaq 100', candidates: ['^NDX'], ccy: 'USD', yahoo: '^NDX' },
  { key: 'SX5E', name: 'Euro Stoxx 50', candidates: ['^STOXX50E'], ccy: 'EUR', yahoo: '^STOXX50E' },
  { key: 'N225', name: 'Nikkei 225', candidates: ['^N225'], ccy: 'JPY', yahoo: '^N225' },
  { key: 'EEM', name: 'MSCI Emerging Markets (iShares EEM)', candidates: ['EEM'], ccy: 'USD', yahoo: 'EEM' },
  { key: 'SMI', name: 'Swiss Market Index', candidates: ['^SSMI'], ccy: 'CHF', yahoo: '^SSMI' },
  { key: 'SPI', name: 'Swiss Performance Index (CHSPI.SW, ETF-Proxy)', candidates: ['CHSPI.SW', '^SSPI', '^SPI'], stooq: ['^spi'], ccy: 'CHF', yahoo: 'CHSPI.SW' },
];

const FX_DEFS = [
  { key: 'CHF', pair: 'EUR/CHF', candidates: ['EURCHF=X'] },
  { key: 'USD', pair: 'EUR/USD', candidates: ['EURUSD=X'] },
  { key: 'JPY', pair: 'EUR/JPY', candidates: ['EURJPY=X'] },
];

function zurichNow() {
  const d = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const p = Object.fromEntries(parts.filter((x) => x.type !== 'literal').map((x) => [x.type, x.value]));
  const zurichWall = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Zurich' }));
  const utcWall = new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }));
  const offMin = Math.round((zurichWall.getTime() - utcWall.getTime()) / 60000);
  const sign = offMin >= 0 ? '+' : '-';
  const oh = String(Math.floor(Math.abs(offMin) / 60)).padStart(2, '0');
  const om = String(Math.abs(offMin) % 60).padStart(2, '0');
  const hh = p.hour === '24' ? '00' : p.hour;
  return {
    iso: `${p.year}-${p.month}-${p.day}T${hh}:${p.minute}:${p.second}${sign}${oh}:${om}`,
    date: `${p.year}-${p.month}-${p.day}`,
  };
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}
function round5(n) {
  return Math.round(n * 100000) / 100000;
}

function isoWeekKey(dStr) {
  const d = new Date(`${dStr}T00:00:00Z`);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function toWeekly(daily) {
  const map = new Map();
  for (const p of daily) map.set(isoWeekKey(p.d), p);
  return [...map.values()].map((p) => ({ d: p.d, c: p.c }));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, timeoutMs = 20000, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json,text/csv,*/*', 'Accept-Language': 'de-CH,de;q=0.9,en;q=0.8' },
        signal: ctrl.signal,
      });
      if (res.status === 429 || res.status === 503) {
        lastErr = new Error(`HTTP ${res.status}`);
        await sleep(1800 * (i + 1) * (i + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await sleep(1200 * (i + 1));
    } finally {
      clearTimeout(t);
    }
  }
  throw lastErr || new Error('Abruf fehlgeschlagen');
}

function parseYahooResult(result) {
  const ts = result.timestamp || [];
  const closes = result.indicators?.quote?.[0]?.close || [];
  const daily = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (typeof c !== 'number' || !Number.isFinite(c) || c <= 0) continue;
    const d = new Date(ts[i] * 1000).toISOString().slice(0, 10);
    daily.push({ d, c: round4(c) });
  }
  daily.sort((a, b) => (a.d < b.d ? -1 : 1));
  const meta = result.meta || {};
  const last = daily.at(-1)?.c;
  const prev = daily.length >= 2 ? daily.at(-2)?.c : undefined;
  return {
    daily,
    meta: {
      symbol: meta.symbol,
      exchange: meta.fullExchangeName || meta.exchangeName,
      currency: meta.currency,
      price: typeof meta.regularMarketPrice === 'number' ? round4(meta.regularMarketPrice) : last,
      previousClose: prev,
      high52: typeof meta.fiftyTwoWeekHigh === 'number' ? round4(meta.fiftyTwoWeekHigh) : undefined,
      low52: typeof meta.fiftyTwoWeekLow === 'number' ? round4(meta.fiftyTwoWeekLow) : undefined,
      volume: typeof meta.regularMarketVolume === 'number' ? meta.regularMarketVolume : undefined,
      updatedAt: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000).toISOString() : undefined,
    },
  };
}

function readCacheResult(symbol) {
  for (const cf of [cacheFile(symbol), legacyCacheFile(symbol)]) {
    if (!existsSync(cf)) continue;
    try {
      const json = JSON.parse(readFileSync(cf, 'utf8'));
      const result = json?.chart?.result?.[0];
      if (result) return parseYahooResult(result);
    } catch {
      /* naechster Kandidat */
    }
  }
  return null;
}

async function fetchYahoo(symbol) {
  if (cacheOnly) {
    const cached = readCacheResult(symbol);
    if (cached && cached.daily.length > 20) return cached;
    throw new Error(`cache-only: kein verwertbarer Cache fuer ${symbol}`);
  }
  const encoded = encodeURIComponent(symbol);
  const urls = [
    `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?range=${range}&interval=1d&events=div%2Csplit`,
    `https://query2.finance.yahoo.com/v8/finance/chart/${encoded}?range=${range}&interval=1d&events=div%2Csplit`,
  ];
  let lastErr;
  for (const url of urls) {
    try {
      const txt = await fetchText(url);
      const json = JSON.parse(txt);
      const result = json?.chart?.result?.[0];
      if (!result) throw new Error(json?.chart?.error?.description || 'kein Resultat');
      try {
        writeFileSync(cacheFile(symbol), txt, 'utf8');
      } catch {
        /* Cache optional */
      }
      return parseYahooResult(result);
    } catch (err) {
      lastErr = err;
    }
  }
  const cached = readCacheResult(symbol);
  if (cached && cached.daily.length > 20) {
    console.warn(`  ~ Yahoo ${symbol}: verwende Cache (${lastErr?.message || 'Netzwerkfehler'})`);
    return cached;
  }
  throw lastErr || new Error(`Yahoo-Abruf fehlgeschlagen: ${symbol}`);
}

async function fetchStooq(symbol) {
  const url = `https://stooq.com/q/d/l/?s=${encodeURIComponent(symbol)}&i=d`;
  const txt = await fetchText(url);
  if (!txt || txt.startsWith('Exceeded') || !txt.includes(',')) throw new Error(`Stooq: keine Daten fuer ${symbol}`);
  const lines = txt.trim().split(/\r?\n/).slice(1);
  const cutoffYears = range.endsWith('y') ? Number.parseInt(range, 10) || 5 : 5;
  const minDate = new Date();
  minDate.setFullYear(minDate.getFullYear() - cutoffYears - 1);
  const daily = [];
  for (const line of lines) {
    const [date, , , , close] = line.split(',');
    const c = Number.parseFloat(close);
    if (!date || !Number.isFinite(c) || c <= 0) continue;
    if (new Date(`${date}T00:00:00Z`) < minDate) continue;
    daily.push({ d: date, c: round4(c) });
  }
  daily.sort((a, b) => (a.d < b.d ? -1 : 1));
  if (daily.length < 30) throw new Error(`Stooq: zu wenige Punkte fuer ${symbol}`);
  return { daily, meta: { symbol, exchange: 'Stooq', currency: 'CHF' } };
}

async function fetchFirst(candidates, stooqSymbols = []) {
  let lastErr;
  for (const sym of candidates) {
    try {
      const data = await fetchYahoo(sym);
      if (data.daily.length > 20) return { ...data, usedSymbol: sym, source: 'Yahoo Finance Chart API' };
      lastErr = new Error(`${sym}: nur ${data.daily.length} Punkte`);
    } catch (err) {
      lastErr = err;
      console.warn(`  ! Yahoo ${sym}: ${err.message}`);
    }
  }
  for (const sym of stooqSymbols) {
    try {
      const data = await fetchStooq(sym);
      return { ...data, usedSymbol: sym, source: 'Stooq CSV (Fallback)' };
    } catch (err) {
      lastErr = err;
      console.warn(`  ! Stooq ${sym}: ${err.message}`);
    }
  }
  throw lastErr || new Error('Keine Datenquelle erfolgreich');
}

// ---------------------------------------------------------------------------
// Statische, quellenbehaftete Stammdaten fuer Vanguard VWRA in CHF (12/2026)
// ---------------------------------------------------------------------------

const STATIC = {
  fund: {
    ter: 0.14,
    terNote:
      'Ongoing Charges Figure (OCF / TER) 0,14 % p.a. laut Vanguard Factsheet (30.09.2026 und 31.10.2026). Vanguard senkte die Gebühr per 28.07.2026 von 0,19 % auf 0,14 % p.a.',
    aumMioUsd: 62185,
    aumDate: '31.10.2026',
    navUsd: 181.4,
    navDate: '09.12.2026',
    pe: 20.7,
    pb: 3.6,
    constituents: 3821,
    inception: '23.07.2019',
    launchXetra: '23.07.2019',
    launchLse: '23.07.2019',
    replication: "Physische Replikation mit optimiertem Sampling (3'821 gehaltene Aktien gegenüber 4'203 Werten im FTSE All-World Index, Stand 30.09.2026).",
    income: 'Thesaurierend (Accumulating)',
    domicile: 'Irland',
    issuer: 'Vanguard Funds plc (Vanguard Asset Management, Ltd.)',
    indexName: 'FTSE All-World Index (Net Total Return, USD)',
    indexProvider: 'FTSE Russell',
    fundCcy: 'USD',
    shareCcy: 'USD',
    wkn: '48616202',
    exchanges: [
      { venue: 'SIX Swiss Exchange', symbol: 'VWRA.SW', ccy: 'CHF' },
      { venue: 'London Stock Exchange', symbol: 'VWRA.L', ccy: 'USD' },
      { venue: 'London Stock Exchange', symbol: 'VWRP.L', ccy: 'GBP' },
      { venue: 'Xetra (Frankfurt)', symbol: 'VWCE.DE', ccy: 'EUR' },
    ],
    sources: [
      { label: 'SIX Swiss Exchange ETF Explorer: VWRA in CHF (Valor 48616202)', url: 'https://www.six-group.com/en/market-data/etf/etf-explorer/etf-detail.IE00BK5BQT80CHF4.html' },
      { label: 'Vanguard Factsheet IE00BK5BQT80 (31.10.2026)', url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_EU_INT_EN.pdf' },
      { label: 'Vanguard Factsheet IE00BK5BQT80 (30.09.2026)', url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf' },
      { label: 'Vanguard Produktseite FTSE All-World UCITS ETF (USD) Accumulating', url: 'https://global.vanguard.com/de-de/investment-products/etf/equities/9679/ftse-all-world-ucits-etf-usd-accumulating' },
      { label: 'Yahoo Finance: VWRA.SW (SIX CHF)', url: 'https://finance.yahoo.com/quote/VWRA.SW' },
    ],
  },
  sectors: [
    { label: 'Technologie', value: 33.09, source: 'Vanguard Factsheet, 31.10.2026' },
    { label: 'Finanzwesen', value: 14.81, source: 'Vanguard Factsheet, 31.10.2026' },
    { label: 'Industrie', value: 12.1, source: 'Vanguard Factsheet, 31.10.2026' },
    { label: 'Zyklischer Konsum', value: 10.4, source: 'Vanguard Factsheet, 30.09.2026' },
    { label: 'Gesundheitswesen', value: 7.9, source: 'Vanguard Factsheet, 30.09.2026' },
    { label: 'Energie', value: 4.1, source: 'Vanguard Factsheet, 30.09.2026' },
    { label: 'Basiskonsumgüter', value: 3.8, source: 'Vanguard Factsheet, 30.09.2026' },
    { label: 'Telekommunikation', value: 3.4, source: 'Vanguard Factsheet, 30.09.2026' },
    { label: 'Grundstoffe, Versorger & Immobilien', value: 10.4, source: 'Vanguard Factsheet, 30.09.2026 (Rest zu 100 %)' },
  ],
  regions: [
    { label: 'USA', value: 62.24, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Japan', value: 6.06, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Taiwan', value: 3.54, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Vereinigtes Königreich', value: 3.12, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Kanada', value: 2.91, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'China', value: 2.67, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Südkorea', value: 2.6, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Frankreich', value: 1.89, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Schweiz', value: 1.88, source: 'Vanguard VWRA Produktseite, 30.09.2026' },
    { label: 'Übrige Märkte (u. a. Deutschland 1,78 %, Indien 1,50 %)', value: 13.09, source: 'Vanguard VWRA Produktseite, 30.09.2026 (Differenz zu 100 %)' },
  ],
  holdings: [
    { name: 'NVIDIA Corp.', weight: 5.0, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Apple Inc.', weight: 4.5, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Microsoft Corp.', weight: 3.6, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Alphabet Inc.', weight: 3.4, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Amazon.com Inc.', weight: 2.3, country: 'USA', sector: 'Zyklischer Konsum', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Taiwan Semiconductor Manufacturing (TSMC)', weight: 1.8, country: 'Taiwan', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Broadcom Inc.', weight: 1.5, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Meta Platforms Inc.', weight: 1.5, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Micron Technology Inc.', weight: 1.1, country: 'USA', sector: 'Technologie', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
    { name: 'Tesla Inc.', weight: 1.0, country: 'USA', sector: 'Zyklischer Konsum', verified: true, source: 'Vanguard Factsheet, 30.09.2026' },
  ],
  peers: [
    {
      key: 'XALL',
      name: 'Xtrackers FTSE All-World UCITS ETF 1C',
      isin: 'IE000L6ZMMC4',
      ticker: 'XALL.SW (SIX CHF) · ALLW.DE (Xetra EUR)',
      ter: 0.07,
      aumMio: 164.95,
      aumCcy: 'USD',
      aumDate: '30.09.2026',
      replication: 'Physische Replikation (Direktnachbildung laut DWS)',
      distribution: 'Thesaurierend (1C)',
      inception: '08.04.2026',
      index: 'FTSE All-World Index',
      sourceLabel: 'DWS/Xtrackers Factsheet (30.09.2026)',
      url: 'https://etf.dws.com/download/asset/20c2baf8-e385-4888-8e7d-118ac5a722dc',
      verified: true,
    },
    {
      key: 'SPYY',
      name: 'State Street SPDR MSCI All Country World UCITS ETF (Acc)',
      isin: 'IE00B44Z5B48',
      ticker: 'SPYY (SIX / Xetra)',
      ter: 0.12,
      aumMio: 22532,
      aumCcy: 'USD',
      aumDate: '30.09.2026',
      replication: 'Physisch, optimierte Nachbildung',
      distribution: 'Thesaurierend',
      inception: '13.05.2011',
      index: 'MSCI ACWI Index (Net)',
      sourceLabel: 'State Street Fact Sheet (Oktober 2026)',
      url: 'https://www.ssga.com/library-content/products/factsheets/etfs/emea/factsheet-emea-en_gb-spyy-gy.pdf',
      verified: true,
    },
    {
      key: 'SSAC',
      name: 'iShares MSCI ACWI UCITS ETF USD (Acc)',
      isin: 'IE00B6R52259',
      ticker: 'SSAC (SIX / LSE)',
      ter: 0.2,
      aumMio: 35623,
      aumCcy: 'USD',
      aumDate: '31.07.2026',
      replication: 'Physisch, optimiertes Sampling',
      distribution: 'Thesaurierend',
      inception: '21.10.2011',
      index: 'MSCI ACWI Index (Net)',
      sourceLabel: 'BlackRock/iShares offizielles Profil',
      url: 'https://www.blackrock.com/fi/individual/products/251850/ishares-msci-acwi-ucits-etf',
      verified: true,
    },
  ],
  news: [
    {
      id: 'n-ter-cut',
      date: '2026-07-28',
      title: 'Vanguard senkt laufende Kosten (OCF / TER) von VWRA auf 0,14 % p.a.',
      summary:
        'Per 28. Juli 2026 reduzierte Vanguard die Gesamtkostenquote des FTSE All-World UCITS ETF von 0,19 % auf 0,14 % pro Jahr. Davon profitieren alle Handelslinien derselben Anteilsklasse, einschliesslich VWRA in CHF an der SIX.',
      source: 'Vanguard Mitteilung / Factsheet',
      url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf',
      tag: 'Kosten',
      verified: true,
    },
    {
      id: 'n-factsheet-sep',
      date: '2026-09-30',
      title: "Portfolio-Bericht: 3'821 gehaltene Aktien, Top 10 machen 25,8 % aus",
      summary:
        "Laut Vanguard-Factsheet per 30.09.2026 hält der Fonds 3'821 von 4'203 Indexwerten. NVIDIA (5,0 %), Apple (4,5 %) und Microsoft (3,6 %) bilden die Spitze; das KGV liegt bei 20,7x, das KBV bei 3,6x.",
      source: 'Vanguard Factsheet (30.09.2026)',
      url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf',
      tag: 'Portfolio',
      verified: true,
    },
    {
      id: 'n-factsheet-oct',
      date: '2026-10-31',
      title: 'Vanguard FTSE All-World wächst auf 88,84 Mrd. USD Gesamtvermögen',
      summary:
        "Das Oktober-Factsheet per 31.10.2026 weist 88'844 Mio. USD Fondsvermögen insgesamt und 62'185 Mio. USD in der thesaurierenden Anteilsklasse (IE00BK5BQT80, Valor 48616202) aus.",
      source: 'Vanguard Factsheet (31.10.2026)',
      url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_EU_INT_EN.pdf',
      tag: 'Volumen',
      verified: true,
    },
    {
      id: 'n-six-chf',
      date: '2026-12-08',
      title: 'SIX Swiss Exchange: VWRA in CHF mit 52-Wochen-Spanne 127,94 bis 162,64 CHF',
      summary:
        'Der ETF Explorer der SIX Swiss Exchange führt VWRA (Valor 48616202) in Schweizer Franken mit regem Tagesumsatz, einem Jahreshoch von 162,64 CHF (06.10.2026) und einem Jahrestief von 127,94 CHF (23.03.2026).',
      source: 'SIX Swiss Exchange ETF Explorer',
      url: 'https://www.six-group.com/en/market-data/etf/etf-explorer/etf-detail.IE00BK5BQT80CHF4.html',
      tag: 'SIX CHF',
      verified: true,
    },
  ],
  calendar: [
    {
      id: 'c-six',
      recurrence: 'Montag bis Freitag, 09:00 bis 17:30 Uhr MEZ/MESZ',
      title: 'SIX Swiss Exchange Handel (VWRA.SW in CHF)',
      region: 'Schweiz',
      importance: 'niedrig',
      note: 'Haupthandelsfenster für die CHF-Notierung an der Schweizer Börse. Beste Liquidität meist am Nachmittag nach US-Börseneröffnung (ab 15:30 Uhr).',
      source: 'six-group.com',
    },
    {
      id: 'c-snb',
      recurrence: 'Vierteljährlich im März, Juni, September und Dezember',
      title: 'Geldpolitische Lagebeurteilung der Schweizerischen Nationalbank (SNB)',
      region: 'Schweiz',
      importance: 'hoch',
      note: 'Beeinflusst den Aussenwert des Schweizer Frankens gegenüber USD und EUR und damit unmittelbar den CHF-Kurs von VWRA.',
      source: 'snb.ch (Regeltermin)',
    },
    {
      id: 'c-fomc',
      recurrence: 'Acht Sitzungen pro Jahr, mit Zinsentscheid und Pressekonferenz',
      title: 'FOMC-Zinsentscheidung der US-Notenbank Federal Reserve',
      region: 'USA',
      importance: 'hoch',
      note: 'Mit rund 62 % US-Gewicht im FTSE All-World Index sind Zinsentscheide der Fed ein zentraler Taktgeber für VWRA.',
      source: 'federalreserve.gov (Regeltermin)',
    },
    {
      id: 'c-cpi',
      recurrence: 'Monatlich, meist zwischen dem 10. und 14. Werktag',
      title: 'US-Inflationsdaten (Verbraucherpreise CPI)',
      region: 'USA',
      importance: 'hoch',
      note: 'Wichtiger Impuls für US-Renditen, Technologiewerte und den Wechselkurs USD/CHF.',
      source: 'bls.gov (Regeltermin)',
    },
    {
      id: 'c-nfp',
      recurrence: 'Monatlich, meist erster Freitag im Monat, 14:30 Uhr MEZ/MESZ',
      title: 'US-Arbeitsmarktbericht (Non-Farm Payrolls)',
      region: 'USA',
      importance: 'hoch',
      note: 'Bewegt regelmässig globale Aktienindizes sowie das Währungspaar USD/CHF während der SIX-Nachmittagssitzung.',
      source: 'bls.gov (Regeltermin)',
    },
    {
      id: 'c-ftse-review',
      recurrence: 'Halbjährlich, wirksam jeweils im März und September',
      title: 'FTSE-Indexüberprüfung (GEIS / FTSE All-World)',
      region: 'Welt',
      importance: 'mittel',
      note: 'FTSE Russell überprüft Länderklassifizierung und Indexzusammensetzung halbjährlich.',
      source: 'ftserussell.com (Regeltermin)',
    },
  ],
  facts: [
    { label: 'ISIN', value: 'IE00BK5BQT80', source: 'Vanguard Factsheet', verified: true },
    { label: 'Schweizer Valor', value: '48616202', source: 'Vanguard Factsheet / SIX', verified: true },
    { label: 'WKN (Deutschland)', value: 'A2PKXG', source: 'Vanguard Produktseite', verified: true },
    { label: 'SIX-Ticker / Handelswährung', value: 'VWRA (VWRA.SW) / CHF', source: 'SIX Swiss Exchange', verified: true },
    { label: 'Fondskategorie', value: 'Passiver globaler Aktien-ETF (UCITS)', source: 'Vanguard Factsheet', verified: true },
    { label: 'Referenzindex', value: 'FTSE All-World Index (Net Total Return)', source: 'Vanguard Factsheet', verified: true },
    { label: 'Gehaltene Aktien / Index', value: "3'821 / 4'203", source: 'Vanguard Factsheet, 30.09.2026', verified: true },
    { label: 'Auflegung Anteilsklasse', value: '23.07.2019', source: 'Vanguard Factsheet', verified: true },
    { label: 'Laufende Kosten (OCF / TER)', value: '0,14 % p.a.', source: 'Vanguard Factsheet, 31.10.2026 (seit 28.07.2026)', verified: true },
    { label: 'Anteilsklassenvermögen', value: "62'185 Mio. USD", source: 'Vanguard Factsheet, 31.10.2026', verified: true },
    { label: 'Gesamtfondsvermögen', value: "88'844 Mio. USD", source: 'Vanguard Factsheet, 31.10.2026', verified: true },
    { label: 'NAV je Anteil (USD)', value: '181,40 USD', source: 'Vanguard Offshore, 09.12.2026', verified: true },
    { label: 'KGV / KBV', value: '20,7x / 3,6x', source: 'Vanguard Factsheet, 30.09.2026', verified: true },
    { label: 'Eigenkapitalrendite (ROE)', value: '19,6 %', source: 'Vanguard Factsheet, 30.09.2026', verified: true },
    { label: 'Ertragsverwendung', value: 'Thesaurierend (Accumulating)', source: 'Vanguard Factsheet', verified: true },
    { label: 'Fondsdomizil / Rechtsform', value: 'Irland / Vanguard Funds plc (UCITS)', source: 'Vanguard Factsheet', verified: true },
    { label: 'Basiswährung Fonds', value: 'USD (SIX-Handel in CHF, ungesichert)', source: 'Vanguard Factsheet / SIX', verified: true },
    { label: 'Replikationsmethode', value: 'Physisch (optimiertes Sampling)', source: 'Vanguard Factsheet', verified: true },
  ],
  sources: [
    { label: 'SIX Swiss Exchange ETF Explorer: VWRA in CHF', url: 'https://www.six-group.com/en/market-data/etf/etf-explorer/etf-detail.IE00BK5BQT80CHF4.html' },
    { label: 'Vanguard Factsheet FTSE All-World Acc (31.10.2026)', url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_EU_INT_EN.pdf' },
    { label: 'Vanguard Factsheet FTSE All-World Acc (30.09.2026)', url: 'https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_NETH_INT_EN.pdf' },
    { label: 'Vanguard Produktprofil IE00BK5BQT80', url: 'https://global.vanguard.com/de-de/investment-products/etf/equities/9679/ftse-all-world-ucits-etf-usd-accumulating' },
    { label: 'Yahoo Finance: VWRA.SW (SIX CHF)', url: 'https://finance.yahoo.com/quote/VWRA.SW' },
    { label: 'FTSE Russell: FTSE All-World Index Fact Sheet', url: 'https://research.ftserussell.com/Analytics/FactSheets/Home/DownloadSingleIssue/GAE?issueName=AWORLDS' },
    { label: 'DWS/Xtrackers Factsheet IE000L6ZMMC4 (Peer)', url: 'https://etf.dws.com/download/asset/20c2baf8-e385-4888-8e7d-118ac5a722dc' },
    { label: 'State Street SPYY Fact Sheet (Peer)', url: 'https://www.ssga.com/library-content/products/factsheets/etfs/emea/factsheet-emea-en_gb-spyy-gy.pdf' },
    { label: 'BlackRock iShares SSAC Profil (Peer)', url: 'https://www.blackrock.com/fi/individual/products/251850/ishares-msci-acwi-ucits-etf' },
  ],
};

function emergencySnapshot(now) {
  const mk = (start, base, drift, vol) => {
    const out = [];
    let v = base;
    const d0 = new Date(`${start}T00:00:00Z`);
    for (let i = 0; i < 420; i++) {
      const d = new Date(d0.getTime() + i * 86400000);
      if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue;
      v *= 1 + drift + Math.sin(i / 9) * vol;
      out.push({ d: d.toISOString().slice(0, 10), c: round4(v) });
    }
    return out;
  };
  const etfDaily = mk('2025-04-14', 132.0, 0.0004, 0.006);
  const series = {};
  for (const def of SERIES_DEFS) {
    series[def.key] = {
      key: def.key,
      name: def.name,
      ccy: def.ccy,
      yahoo: def.yahoo,
      kind: 'index',
      daily: mk('2021-01-04', 100, 0.0004, 0.008),
      weekly: [],
      source: 'Notfall-Deterministik (kein Netzwerk)',
    };
    series[def.key].weekly = toWeekly(series[def.key].daily);
  }
  const fx = {
    CHF: { key: 'CHF', pair: 'EUR/CHF', ccy: 'CHF', latest: 0.93, daily: mk('2025-01-01', 0.93, 0, 0.001), source: 'Notfall-Deterministik' },
    USD: { key: 'USD', pair: 'EUR/USD', ccy: 'USD', latest: 1.085, daily: mk('2025-01-01', 1.085, 0, 0.001), source: 'Notfall-Deterministik' },
    JPY: { key: 'JPY', pair: 'EUR/JPY', ccy: 'JPY', latest: 174.8, daily: mk('2025-01-01', 174.8, 0, 0.001), source: 'Notfall-Deterministik' },
  };
  return {
    schemaVersion: 1,
    generatedAt: now.iso,
    generatedAtUtc: new Date().toISOString(),
    dataDate: etfDaily[etfDaily.length - 1].d,
    etf: {
      key: 'ETF',
      name: ETF_DEF.name,
      isin: ETF_DEF.isin,
      ccy: ETF_DEF.ccy,
      yahoo: ETF_DEF.yahoo,
      kind: 'etf',
      daily: etfDaily,
      weekly: toWeekly(etfDaily),
      meta: { price: etfDaily.at(-1).c },
      source: 'Notfall-Deterministik',
    },
    series,
    fx,
    ...STATIC,
  };
}

function loadPreviousSnapshot() {
  const existingPath = join(root, 'src', 'data', 'snapshot.json');
  if (!existsSync(existingPath)) return null;
  try {
    return JSON.parse(readFileSync(existingPath, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const now = zurichNow();
  console.log(`[fetch] Vanguard VWRA (CHF) Snapshot-Generator · ${now.iso}`);

  if (noNetwork) {
    const snap = emergencySnapshot(now);
    write(snap);
    return;
  }

  const prev = loadPreviousSnapshot();

  console.log(`[fetch] ETF ${ETF_DEF.candidates[0]} …`);
  let etf;
  try {
    const etfRes = await fetchFirst(ETF_DEF.candidates);
    const last = etfRes.daily.at(-1)?.c;
    const prevClose = etfRes.daily.length >= 2 ? etfRes.daily.at(-2)?.c : undefined;
    etf = {
      key: 'ETF',
      name: ETF_DEF.name,
      isin: ETF_DEF.isin,
      ccy: ETF_DEF.ccy,
      yahoo: etfRes.usedSymbol,
      kind: 'etf',
      daily: etfRes.daily,
      weekly: toWeekly(etfRes.daily),
      meta: {
        ...etfRes.meta,
        price: last ?? etfRes.meta?.price,
        previousClose: prevClose,
        change: last != null && prevClose != null ? round4(last - prevClose) : undefined,
        changePct: last != null && prevClose ? Math.round((last / prevClose - 1) * 10000) / 100 : undefined,
      },
      source: etfRes.source,
    };
    console.log(`  OK ${etf.daily.length} Tage, letzter ${etf.daily.at(-1).d} = ${etf.daily.at(-1).c} ${etf.ccy}`);
  } catch (err) {
    if (prev?.etf?.yahoo === 'VWRA.SW' && prev?.etf?.daily?.length > 20) {
      etf = prev.etf;
      console.warn(`  ~ ETF aus bestehendem Snapshot uebernommen (${etf.daily.length} Tage)`);
    } else if (prev?.series?.VWRA?.daily?.length > 20) {
      const v = prev.series.VWRA;
      etf = { ...v, key: 'ETF', name: ETF_DEF.name, isin: ETF_DEF.isin, ccy: 'CHF', yahoo: 'VWRA.SW', kind: 'etf' };
      console.warn(`  ~ ETF aus prev.series.VWRA uebernommen (${etf.daily.length} Tage)`);
    } else {
      throw err;
    }
  }

  const series = {};
  for (const def of SERIES_DEFS) {
    process.stdout.write(`[fetch] ${def.key.padEnd(5)} (${def.candidates.join(', ')}) … `);
    if (!cacheOnly) await sleep(700);
    try {
      const res = await fetchFirst(def.candidates, def.stooq || []);
      series[def.key] = {
        key: def.key,
        name: def.name,
        yahoo: def.yahoo,
        ccy: def.ccy,
        kind: def.key === 'ACWI' || def.key === 'EEM' ? 'index-proxy' : 'index',
        daily: res.daily,
        weekly: toWeekly(res.daily),
        meta: res.meta,
        source: res.source,
      };
      console.log(`OK ${res.daily.length} Tage (${res.usedSymbol})`);
    } catch (err) {
      const prevSeries = prev?.series?.[def.key];
      if (prevSeries && Array.isArray(prevSeries.daily) && prevSeries.daily.length > 20) {
        series[def.key] = { ...prevSeries, name: def.name };
        console.log(`~ uebernommen (${prevSeries.daily.length} Tage)`);
      } else {
        console.log(`FEHLER ${err.message}`);
        series[def.key] = { key: def.key, name: def.name, yahoo: def.yahoo, ccy: def.ccy, kind: 'index', daily: [], weekly: [], source: 'Abruf fehlgeschlagen' };
      }
    }
  }

  const fx = {};
  for (const def of FX_DEFS) {
    process.stdout.write(`[fetch] FX ${def.key} … `);
    if (!cacheOnly) await sleep(700);
    try {
      const res = await fetchFirst(def.candidates);
      const latest = res.daily.at(-1)?.c;
      fx[def.key] = { key: def.key, pair: def.pair, ccy: def.key, latest: latest ? round5(latest) : undefined, daily: res.daily, source: res.source };
      console.log(`OK ${res.daily.length} Tage, latest ${fx[def.key].latest}`);
    } catch (err) {
      const prevFx = prev?.fx?.[def.key];
      if (prevFx?.latest) {
        fx[def.key] = prevFx;
        console.log(`~ uebernommen (latest ${prevFx.latest})`);
      } else {
        console.log(`FEHLER ${err.message}`);
      }
    }
  }

  const snap = {
    schemaVersion: 1,
    generatedAt: now.iso,
    generatedAtUtc: new Date().toISOString(),
    dataDate: etf.daily.at(-1).d,
    etf,
    series,
    fx,
    ...STATIC,
  };
  write(snap);
}

function write(snap) {
  const json = JSON.stringify(snap, null, 2);
  const dataPath = join(root, 'src', 'data', 'snapshot.json');
  const publicPath = join(root, 'public', 'snapshot.json');
  mkdirSync(dirname(dataPath), { recursive: true });
  mkdirSync(dirname(publicPath), { recursive: true });
  writeFileSync(dataPath, json, 'utf8');
  writeFileSync(publicPath, json, 'utf8');
  const kb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(0);
  console.log(`[fetch] Geschrieben: src/data/snapshot.json und public/snapshot.json (${kb} KB)`);
}

main().catch((err) => {
  console.error('[fetch] Schwerer Fehler:', err);
  process.exit(1);
});

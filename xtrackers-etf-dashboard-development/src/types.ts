// Zentrale Typen für das Vanguard FTSE All-World (VWRA in CHF) Dashboard.
// Das Schema von snapshot.json muss diesen Typen entsprechen.

export type CurrencyCode = 'EUR' | 'CHF' | 'USD';

/** Ein einzelner Kurspunkt: Datum (YYYY-MM-DD) und Schlusskurs. */
export interface PricePoint {
  d: string;
  c: number;
}

export interface SeriesMeta {
  price?: number;
  previousClose?: number;
  change?: number;
  changePct?: number;
  high52?: number;
  low52?: number;
  volume?: number;
  exchange?: string;
  symbol?: string;
  updatedAt?: string;
}

/** Eine Kursreihe (ETF oder Index) mit täglichen und wöchentlichen Punkten. */
export interface Series {
  key: string;
  name: string;
  yahoo?: string;
  /** Währung der Kurse (EUR, USD, CHF, JPY ...). */
  ccy: string;
  kind?: 'etf' | 'index' | 'index-proxy' | 'fx';
  daily: PricePoint[];
  weekly: PricePoint[];
  intra?: PricePoint[];
  meta?: SeriesMeta;
  source?: string;
}

/** Ein Wechselkurs: Einheiten von `key` je 1 EUR. */
export interface FxRate {
  key: string;
  pair: string;
  ccy: string;
  /** Letzter verfügbarer Kurs (Einheiten Fremdwährung je 1 EUR). */
  latest: number;
  daily: PricePoint[];
  source?: string;
}

export interface Holding {
  name: string;
  weight: number;
  sector?: string;
  country?: string;
  verified: boolean;
  source?: string;
}

export interface Slice {
  label: string;
  value: number;
  source?: string;
}

export interface NewsItem {
  id: string;
  /** ISO-Datum (YYYY-MM-DD). */
  date: string;
  title: string;
  summary: string;
  source: string;
  url?: string;
  tag?: string;
  verified: boolean;
}

export type Importance = 'hoch' | 'mittel' | 'niedrig';

export interface CalendarEvent {
  id: string;
  /** Konkretes Datum ISO, falls bekannt. */
  date?: string;
  /** Beschreibung der Wiederholung, z. B. "monatlich, meist erster Freitag". */
  recurrence?: string;
  title: string;
  region?: string;
  importance: Importance;
  note?: string;
  source?: string;
}

export interface PeerFund {
  key: string;
  name: string;
  isin: string;
  ticker?: string;
  /** Gesamtkostenquote in Prozent p.a., null wenn nicht verifiziert. */
  ter: number | null;
  /** Fondsvolumen in der angegebenen Währung (Mio.). */
  aumMio: number | null;
  aumCcy?: string;
  aumDate?: string;
  replication: string;
  distribution: string;
  inception?: string;
  index: string;
  sourceLabel: string;
  url?: string;
  verified: boolean;
}

export interface FundExchange {
  venue: string;
  symbol: string;
  ccy: string;
}

export interface FundSource {
  label: string;
  url: string;
  note?: string;
}

export interface FundMetrics {
  ter: number | null;
  terNote?: string;
  aumMioUsd?: number | null;
  aumDate?: string;
  navUsd?: number | null;
  navDate?: string;
  pe?: number | null;
  pb?: number | null;
  constituents?: number | null;
  inception: string;
  launchXetra?: string;
  launchLse?: string;
  replication: string;
  income: string;
  domicile: string;
  issuer: string;
  indexName: string;
  indexProvider: string;
  fundCcy: string;
  shareCcy: string;
  wkn?: string;
  exchanges: FundExchange[];
  sources: FundSource[];
}

export interface Fact {
  label: string;
  value: string;
  source?: string;
  verified?: boolean;
}

/** Das vollständige, vom Build eingebettete Datenstand-Objekt. */
export interface Snapshot {
  schemaVersion: number;
  /** ISO-Zeitstempel mit Zürich-Offset. */
  generatedAt: string;
  generatedAtUtc: string;
  /** Letztes ETF-Handelsdatum (YYYY-MM-DD). */
  dataDate: string;
  etf: Series;
  series: Record<string, Series>;
  fx: Record<string, FxRate>;
  fund: FundMetrics;
  holdings: Holding[];
  sectors: Slice[];
  regions: Slice[];
  peers: PeerFund[];
  news: NewsItem[];
  calendar: CalendarEvent[];
  facts: Fact[];
  sources: FundSource[];
}

/** Live-Kurs aus dem Browser-Abruf (optional, darf still scheitern). */
export interface LiveQuote {
  symbol: string;
  price: number;
  previousClose?: number;
  changePct?: number;
  currency?: string;
  at: string;
}

export type DataFreshness = 'live' | 'snapshot' | 'stale';

export type DataSourceKind = 'embedded' | 'remote-snapshot' | 'live';

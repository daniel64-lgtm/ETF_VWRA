// Zentrale deutsche Texte, Abschnittsstruktur und das Glossar
// für den Vanguard FTSE All-World UCITS ETF (Acc) in CHF an der SIX (VWRA).
// Tonalität: ruhig, editorial, einfaches Deutsch, Schweizer Schreibweise (ss), keine Anlageberatung.

export const FUND_NAME = 'Vanguard FTSE All-World UCITS ETF (CHF)';
export const FUND_SUBNAME = 'USD Accumulating · SIX Swiss Exchange: VWRA';
export const FUND_ISIN = 'IE00BK5BQT80';
export const FUND_VALOR = '48616202';
export const FUND_WKN = 'A2PKXG';

export const DISCLAIMER_SHORT =
  'Reine Information, keine Anlageberatung, keine Kaufempfehlung. Vergangene Kurse sagen nichts über künftige Ergebnisse aus.';

export const DISCLAIMER_FOOTER =
  'Diese Seite ist ein privates, nicht-kommerzielles Informationsdashboard für den Vanguard FTSE All-World UCITS ETF in CHF an der SIX Swiss Exchange (Symbol VWRA, ISIN IE00BK5BQT80, Valor 48616202). Alle Angaben wurden mit Sorgfalt aus den genannten Quellen übernommen, für Richtigkeit, Vollständigkeit und Aktualität wird jedoch keine Gewähr übernommen. Die Inhalte stellen keine Anlageberatung, keine Anlageempfehlung und kein Angebot zum Kauf oder Verkauf von Finanzinstrumenten dar. ETFs können im Wert fallen; ein Totalverlust ist möglich. Massgeblich sind allein der Verkaufsprospekt, das Basisinformationsblatt (KID) sowie die offiziellen Angaben von Vanguard, SIX Swiss Exchange und FTSE Russell.';

export const RULE_HINT = 'Vereinfachte Faustregel auf Basis von Kursdaten, keine Prognose und keine Anlageempfehlung.';

export interface SectionMeta {
  id: string;
  nav: string;
  index: string;
  title: string;
  kicker: string;
  description: string;
}

export const SECTIONS: SectionMeta[] = [
  { id: 'kopf', nav: 'Kopf', index: '01', title: 'Kurs und Überblick', kicker: 'Kopf', description: 'Aktueller Börsenkurs der SIX-Notierung VWRA in CHF, Tagesveränderung und Datenstand.' },
  { id: 'marktlage', nav: 'Marktlage', index: '02', title: 'Marktlage auf einen Blick', kicker: 'Marktlage', description: 'Eine einfache technische Faustregel ordnet den Verlauf von VWRA in CHF als Bulle, Bär oder Seitwärts ein.' },
  { id: 'verlauf', nav: 'Kursverlauf', index: '03', title: 'Kursverlauf', kicker: 'Kursverlauf', description: 'Der Verlauf von Vanguard VWRA an der SIX Swiss Exchange (VWRA.SW), umgerechnet in die gewählte Währung.' },
  { id: 'treiber', nav: 'Treiber', index: '04', title: 'Beiträge zur Veränderung', kicker: 'Wasserfall', description: 'Monat für Monat: Diese Balken zeigen die einzelnen Kursbeiträge je Anteil in CHF.' },
  { id: 'vergleich', nav: 'Vergleich', index: '05', title: 'Wertentwicklung im Vergleich', kicker: 'Vergleich', description: 'Vanguard VWRA (CHF) und wichtige Welt- sowie Schweizer Indizes, normiert auf 100, plus Drawdown.' },
  { id: 'heatmap', nav: 'Heatmap', index: '06', title: 'Monatsrenditen-Heatmap', kicker: 'Saisonalität', description: 'Monatliche Renditen in Prozent: Grün für Gewinne, Rot für Verluste.' },
  { id: 'sparplan', nav: 'Sparplan', index: '07', title: 'Sparplan-Rechner', kicker: 'Rechner', description: 'Simulation eines monatlichen VWRA-Sparplans mit echten historischen Monatsrenditen in CHF.' },
  { id: 'peers', nav: 'Peer-ETFs', index: '08', title: 'Vergleich mit anderen Welt-ETFs', kicker: 'Peers', description: 'Gebühr, Volumen und Nachbildung von Vanguard VWRA im Vergleich zu Xtrackers, SPDR und iShares.' },
  { id: 'szenarien', nav: 'Szenarien', index: '09', title: 'Zukunftsszenarien', kicker: 'Illustration', description: 'Rein mathematische, spekulative Illustration eines Lognormal-Modells in CHF. Keine Prognose.' },
  { id: 'portfolio', nav: 'Portfolio', index: '10', title: 'Portfolio und Aufteilung', kicker: 'Bestand', description: 'Sektoren, Länder (inkl. Schweiz) und die zehn grössten Einzelpositionen von Vanguard VWRA.' },
  { id: 'kennzahlen', nav: 'Kennzahlen', index: '11', title: 'Kennzahlen und Fakten', kicker: 'Stammdaten', description: 'Offizielle Fondskennzahlen und Stammdaten von Vanguard und SIX mit Quellenangabe.' },
  { id: 'news', nav: 'News', index: '12', title: 'Nachrichten', kicker: 'Nachrichten', description: 'Ausgewählte, verifizierte Meldungen rund um Vanguard VWRA in CHF und den FTSE All-World Index.' },
  { id: 'kalender', nav: 'Kalender', index: '13', title: 'Börsen- und Konjunkturkalender', kicker: 'Kalender', description: 'Wiederkehrende Termine von SIX, SNB, Fed und FTSE, die Aktien- und Frankenkurs bewegen können.' },
  { id: 'wissen', nav: 'Wissen', index: '14', title: 'Hintergrund und Stellschrauben', kicker: 'Wissen', description: 'Kurz erklärt: Was Vanguard VWRA macht, was die Kennzahlen bedeuten und wie die Einstellungen wirken.' },
];

export interface GlossaryTerm {
  term: string;
  short: string;
  detail: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: 'OCF / TER (Laufende Kosten)',
    short: 'Jährliche Gesamtkostenquote des Fonds (0,14 % p.a.).',
    detail:
      'Die Ongoing Charges Figure (OCF, oft als TER bezeichnet) deckt Verwaltung, Depotbank, Prüfung und Lizenzgebühren ab. Sie wird laufend aus dem Fondsvermögen entnommen und ist bereits im Börsenkurs enthalten. Vanguard senkte die Gebühr des FTSE All-World UCITS ETF per 28.07.2026 von 0,19 % auf 0,14 % pro Jahr.',
  },
  {
    term: 'Thesaurierend (Accumulating · VWRA)',
    short: 'Dividenden werden automatisch im Fonds wieder angelegt.',
    detail:
      'Die Anteilsklasse IE00BK5BQT80 (SIX-Ticker VWRA in CHF, Valor 48616202) schüttet keine Bardividenden aus, sondern reinvestiert alle Nettoerträge direkt im Fonds. Hinweis für Schweizer Privatanleger: Auch thesaurierte Erträge sind in der Steuererklärung gemäss ICTax der ESTV als steuerbares Einkommen relevant.',
  },
  {
    term: 'FTSE All-World Index',
    short: 'Weltaktienindex über Industrie- und Schwellenländer.',
    detail:
      "Der Index von FTSE Russell bündelt rund 4'203 grosse und mittelgrosse Unternehmen aus etwa 49 Industrie- und Schwellenländern nach Streubesitz-Marktkapitalisierung. Vanguard bildet davon rund 3'821 Aktien physisch ab.",
  },
  {
    term: 'Physisches Sampling',
    short: 'Der Fonds kauft echte Aktien einer repräsentativen Auswahl.',
    detail:
      "Beim optimierten Sampling hält Vanguard die wichtigsten und liquidesten Titel des Index direkt im Sondervermögen (3'821 von 4'203 Aktien laut Factsheet vom 30.09.2026) und verzichtet auf kleinste, schwer handelbare Randwerte, um Transaktionskosten niedrig zu halten.",
  },
  {
    term: 'Handelswährung CHF vs. Fondswährung USD',
    short: 'Kauf in Franken ohne Wechselgebühr beim Broker, aber ohne Währungsabsicherung.',
    detail:
      'An der SIX Swiss Exchange wird VWRA direkt in Schweizer Franken (CHF) gehandelt; Sie sparen sich beim Kauf in CHF den Währungswechsel am Handelsplatz. Das wirtschaftliche Währungsrisiko hängt jedoch von den im Fonds enthaltenen Aktien (rund 62 % USA in USD, Japan in JPY, Europa in EUR, Schweiz knapp 2 % in CHF) ab und ist nicht währungsgesichert.',
  },
  {
    term: 'Volatilität',
    short: 'Mass für die jährliche Schwankungsbreite der Renditen.',
    detail:
      'Die annualisierte Volatilität rechnet die Standardabweichung der täglichen Kursrenditen mit Wurzel aus 252 auf ein Jahr hoch. Hohe Werte bedeuten kräftige Kursausschläge in beide Richtungen.',
  },
  {
    term: 'Maximaler Drawdown',
    short: 'Grösster prozentualer Rückgang vom Zwischenhoch zum Tief.',
    detail:
      'Der maximale Drawdown zeigt den tiefsten Rücksetzer innerhalb des betrachteten Zeitfensters. In Franken gerechnet dämpft oder verstärkt die Bewegung des CHF gegenüber dem USD solche Rücksetzer zusätzlich.',
  },
  {
    term: 'Lognormal-Modell',
    short: 'Mathematische Illustration möglicher Vermögenspfade.',
    detail:
      'Das Modell nimmt normalverteilte logarithmische Jahresrenditen an und zeigt das 5.-, 50.- (Median) und 95.-Perzentil. Reale Aktienmärkte weisen häufig dickere Verteilungsenden und längere Verlustphasen auf als diese Formel.',
  },
];

export const KEYBOARD_HINTS = [
  { keys: ['Cmd/Ctrl', 'K'], action: 'Befehlspalette öffnen' },
  { keys: ['R'], action: 'Daten aktualisieren' },
  { keys: ['Leertaste'], action: 'Ticker starten oder pausieren' },
  { keys: ['Esc'], action: 'Dialog oder Maximierungsansicht schliessen' },
];

// Lettura delle pagine HTML del sito agrometeo (nessuna API: si analizza l'HTML).

export const BASE = 'https://agricoltura.regione.campania.it/meteo/';

export interface StazioneIndice {
  codice: string;     // es. "falciano", "gromola", "pignataro2" (preso dall'href, mai costruito a mano)
  comune: string;
  provincia: string;  // AV BN CE NA SA
  lat?: number;
  lon?: number;
  alt?: number;
  url: string;        // pagina della stazione per l'anno dell'indice
}

export interface FileSettimana {
  url: string;        // URL assoluto del file
  nome: string;
  settimana?: number; // "N. 47"
  periodo?: string;   // "16-22 novembre"
  disponibile: boolean; // falso se il sito lo segna come "non disponibile"
}

export interface PaginaStazione {
  lat?: number; lon?: number; alt?: number;
  strumenti: string[];
  files: FileSettimana[];
}

const strip = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const num = (s?: string) => (s != null && s.trim() !== '' && isFinite(+s) ? +s : undefined);

/** Codice stazione dall'URL "dati_2026/gromola_2026.html" → "gromola". */
export function codiceDaUrl(u: string): string | null {
  const m = u.match(/dati_(\d{4})\/([^/]+?)_\1\.html?$/i);
  return m ? m[2].toLowerCase() : null;
}

// pagine di dati aggregati per parametro (non sono stazioni)
export const NON_STAZIONI = /^(bagnatura|direzione|pressione|pioggia|radiazione|raffiche|temperatura_\w+|umidita_\w+|velocita\w*|suolo|umidita|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)$/;

/** Indice meteo_AAAA.html: tabella "elenco" (comune (PR) | lat | lon | alt | link) e marker della mappa. */
export function leggiIndice(html: string, urlIndice: string): StazioneIndice[] {
  const out = new Map<string, StazioneIndice>();
  for (const tr of html.split(/<tr[\s>]/i).slice(1)) {
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    const href = tr.match(/href=["']([^"']+_\d{4}\.html?)["']/i)?.[1];
    if (!href || tds.length < 2) continue;
    const codice = codiceDaUrl(href);
    if (!codice || NON_STAZIONI.test(codice)) continue;
    const nome = strip(tds[0]);
    const pm = nome.match(/^(.*?)\s*\(([A-Z]{2})\)\s*$/);
    out.set(codice, {
      codice,
      comune: pm ? pm[1] : nome,
      provincia: pm ? pm[2] : '',
      lat: num(strip(tds[1] ?? '')),
      lon: num(strip(tds[2] ?? '')),
      alt: num(strip(tds[3] ?? '')),
      url: new URL(href, urlIndice).href,
    });
  }
  // marker della mappa: coordinate più precise e stazioni non presenti in tabella
  for (const m of html.matchAll(/L\.marker\(\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\][\s\S]*?bindPopup\(\s*["']([\s\S]*?)["']\s*\)/g)) {
    const popup = m[3];
    const href = popup.match(/href=['"]?([^'" >]+)/)?.[1];
    const codice = href ? codiceDaUrl(href) : null;
    if (!codice || NON_STAZIONI.test(codice)) continue;
    const nomePopup = strip(popup.match(/<strong>(.*?)<\/strong>/)?.[1] ?? '');
    // a volte il marker usa un codice diverso dalla tabella (es. san-lorenzo-maggiore / san_lorenzo): si abbina per nome
    const s = out.get(codice) ?? [...out.values()].find((x) => nomePopup && x.comune.toLowerCase() === nomePopup.toLowerCase());
    const alt = num(popup.match(/Altitudine:\s*([-\d.]+)/)?.[1]);
    if (s) { s.lat = +m[1]; s.lon = +m[2]; s.alt ??= alt; }
    else out.set(codice, { codice, comune: nomePopup || codice, provincia: '', lat: +m[1], lon: +m[2], alt, url: new URL(href!, urlIndice).href });
  }
  // link semplici (indici degli anni vecchi, senza tabella né mappa)
  if (!out.size) for (const m of html.matchAll(/<a[^>]+href=["']([^"']*dati_\d{4}\/[^"']+_\d{4}\.html?)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const codice = codiceDaUrl(m[1]);
    if (!codice || NON_STAZIONI.test(codice) || out.has(codice)) continue;
    const testo = strip(m[2]);
    out.set(codice, { codice, comune: testo && !/vai alla|scheda/i.test(testo) ? testo : codice, provincia: '', url: new URL(m[1], urlIndice).href });
  }
  return [...out.values()].sort((a, b) => a.comune.localeCompare(b.comune, 'it'));
}

/** Pagina di una stazione: coordinate, strumenti, file settimanali. */
export function leggiPaginaStazione(html: string, urlPagina: string): PaginaStazione {
  const coord = (k: string) => num(html.match(new RegExp(`<strong>\\s*${k}\\s*</strong>\\s*([-\\d.]+)`, 'i'))?.[1]);
  const strumenti: string[] = [];
  const sm = html.match(/Strumentazione[\s\S]*?<ul>([\s\S]*?)<\/ul>/i);
  if (sm) for (const li of sm[1].matchAll(/<li>([\s\S]*?)<\/li>/gi)) strumenti.push(strip(li[1]));

  const files: FileSettimana[] = [];
  const visti = new Set<string>();
  for (const tr of html.split(/<tr[\s>]/i).slice(1)) {
    const a = tr.match(/<a[^>]*href=["']([^"']+\.xlsx?)["'][^>]*>/i);
    if (!a) continue;
    const url = new URL(a[1], urlPagina).href;
    if (visti.has(url)) continue;
    visti.add(url);
    const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => strip(m[1]));
    const sett = tds.map((t) => t.match(/^N\.?\s*(\d+)/i)?.[1]).find(Boolean);
    const disponibile = !/disabled/i.test(a[0]) && !tds.some((t) => /non disponibile/i.test(t));
    files.push({ url, nome: decodeURIComponent(url.split('/').pop()!), settimana: sett ? +sett : undefined, periodo: tds[1] || undefined, disponibile });
  }
  // pagine senza tabella: qualsiasi link a .xls/.xlsx
  if (!files.length)
    for (const m of html.matchAll(/href=["']([^"']+\.xlsx?)["']/gi)) {
      const url = new URL(m[1], urlPagina).href;
      if (visti.has(url)) continue;
      visti.add(url);
      files.push({ url, nome: decodeURIComponent(url.split('/').pop()!), disponibile: true });
    }
  return { lat: coord('LAT'), lon: coord('LONG'), alt: coord('ALT'), strumenti, files };
}

/** Anni disponibili dall'archivio (archivio_meteo.html) più l'anno corrente. */
export function leggiArchivio(html: string): number[] {
  return [...new Set([...html.matchAll(/meteo_(\d{4})\.html/g)].map((m) => +m[1]))].sort();
}

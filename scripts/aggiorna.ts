// Scarica i dati della rete agrometeo della Regione Campania e li salva in data/ in formato pulito.
//
// Uso:
//   node scripts/aggiorna.ts                 anno corrente (e il precedente a gennaio)
//   node scripts/aggiorna.ts --anni 2020-2026
//   node scripts/aggiorna.ts --pausa 300     millisecondi tra una richiesta e l'altra
//
// Fonti (lette dall'HTML, il sito non ha API):
//  • meteo_AAAA.html → elenco stazioni (codice dall'href, comune, provincia, coordinate) e zip mensili;
//  • zip mensili (dati_AAAA/gennaio_AAAA.zip, dal 2020): un file .xlsx per stazione con i dati giornalieri del mese;
//  • pagina stazione dati_AAAA/<codice>_AAAA.html → file settimanali; servono per le settimane non ancora
//    coperte da uno zip mensile (il mese in corso). Si scaricano solo le settimane mancanti più la più recente.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { leggiXlsx, type FileLetto } from './parser.ts';
import { PARAMS, PARAM_BY_KEY, normalizza } from './params.ts';
import { BASE, leggiIndice, leggiPaginaStazione, type StazioneIndice, NON_STAZIONI } from './scrape.ts';

const DATA = join(import.meta.dirname, '..', 'data');
const GIORNI = join(DATA, 'giorni');
const UA = 'meteo-dati/1.0 (archivio dati agrometeo Campania; GitHub Actions)';

// ------------------------------------------------------------------ argomenti
const args = process.argv.slice(2);
const arg = (n: string) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
const oggi = new Date();
const annoCorrente = oggi.getUTCFullYear();
let anni: number[] = [annoCorrente];
if (oggi.getUTCMonth() === 0) anni.unshift(annoCorrente - 1);
if (arg('anni')) {
  const [a, b] = arg('anni')!.split('-').map(Number);
  anni = []; for (let y = a; y <= (b || a); y++) anni.push(y);
}
const PAUSA = Number(arg('pausa') ?? 250);

// ------------------------------------------------------------------ rete
let richieste = 0;
const dorme = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function scarica(url: string): Promise<Uint8Array> {
  let ultimo: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      if (richieste++) await dorme(PAUSA);
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (r.status === 404) throw new Error('file non trovato (404)');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const tipo = r.headers.get('content-type') ?? '';
      const buf = new Uint8Array(await r.arrayBuffer());
      if (/text\/html/.test(tipo) && !url.endsWith('.html')) throw new Error('il sito ha risposto con una pagina HTML invece del file');
      return buf;
    } catch (e) {
      ultimo = e;
      if (String(e).includes('404')) break;
      await dorme(2000 * (i + 1));
    }
  }
  throw ultimo;
}
const testo = async (url: string) => new TextDecoder('utf-8').decode(await scarica(url));

// ------------------------------------------------------------------ stato persistente
interface VoceRegistro { ok: boolean; quando: string; giorni?: number; errore?: string; tentativi?: number; bytes?: number }
const leggiJson = <T>(f: string, def: T): T => (existsSync(join(DATA, f)) ? JSON.parse(readFileSync(join(DATA, f), 'utf8')) : def);
const registro: Record<string, VoceRegistro> = leggiJson('registro.json', {});
interface StazioneOut extends StazioneIndice {
  strumenti: string[]; fileBase: string[]; attiva: boolean; parametri: string[]; anni: number[];
  primoGiorno?: string; ultimoGiorno?: string; giorniPerAnno: Record<string, number>;
}
const stazioni: Record<string, StazioneOut> = Object.fromEntries(
  leggiJson<StazioneOut[]>('stazioni.json', []).filter((s) => !NON_STAZIONI.test(s.codice) && !(s as { regione?: string }).regione).map((s) => [s.codice, s]),
);
interface Errore { codice?: string; url: string; errore: string }
const errori: Errore[] = [];
const nuoviNomi = new Map<string, { nome: string; unita: string }>(); // parametri non riconosciuti

// dati in memoria: "codice|anno" → data → colonna → valore
const dati = new Map<string, Map<string, Map<string, number>>>();
const toccati = new Set<string>();

function caricaCsv(codice: string, anno: number) {
  const k = `${codice}|${anno}`;
  if (dati.has(k)) return dati.get(k)!;
  const m = new Map<string, Map<string, number>>();
  const f = join(GIORNI, codice, `${anno}.csv`);
  if (existsSync(f)) {
    const righe = readFileSync(f, 'utf8').trim().split('\n');
    const head = righe[0].split(',');
    for (const r of righe.slice(1)) {
      const c = r.split(',');
      const g = new Map<string, number>();
      for (let j = 1; j < head.length; j++) if (c[j] !== '' && c[j] != null) g.set(head[j], +c[j]);
      m.set(c[0], g);
    }
  }
  dati.set(k, m);
  return m;
}

function unisci(codice: string, f: FileLetto) {
  for (const c of f.colonne) if (!PARAM_BY_KEY[c.key.replace(/_\d+$/, '')]) nuoviNomi.set(c.key, { nome: c.nomeParametro || c.originale, unita: c.unita });
  for (const r of f.righe) {
    const anno = +r.data.slice(0, 4);
    const m = caricaCsv(codice, anno);
    let g = m.get(r.data);
    if (!g) { g = new Map(); m.set(r.data, g); }
    g.set(`${r.key}.${r.stat}`, r.valore);
    toccati.add(`${codice}|${anno}`);
  }
}

const giornoPresente = (codice: string, iso: string) => (caricaCsv(codice, +iso.slice(0, 4)).get(iso)?.size ?? 0) > 0;

// ------------------------------------------------------------------ nomi file → codice stazione
const chiaveNome = (s: string) => normalizza(s).replace(/[^a-z0-9]/g, '');
/** comune senza provincia e rete: "San Marco dei Cavoti (BN)" → "sanmarcodeicavoti" */
const chiaveComune = (s: string) => chiaveNome(s.replace(/\(.*?\)/g, '').replace(/-\s*rete.*$/i, ''));
/** "Falciano_del_Massico-47.xlsx" → "falcianodelmassico"; "Pignataro_Maggiore-47_bis.xlsx" → "pignataromaggiorebis" */
export function baseSettimanale(nome: string): string {
  const s = nome.replace(/\.xlsx?$/i, '');
  const bis = /bis$/i.test(s);
  return chiaveNome(s.replace(/[-_]?\d+([-_]?bis)?$/i, '')) + (bis ? 'bis' : '');
}
const nomeACodice = new Map<string, string>();
function trovaCodice(nomeFile: string, f?: FileLetto): string | null {
  const base = chiaveNome(nomeFile.replace(/\.xlsx?$/i, ''));
  if (nomeACodice.has(base)) return nomeACodice.get(base)!;
  // "Pignataro_Maggiore-01_bis.xlsx", "Pignataro_Maggiore-bis.xlsx": stessa regola dei file settimanali
  const senza = nomeFile.replace(/\.xlsx?$/i, '');
  const b2 = /bis$/i.test(senza) ? chiaveNome(senza.replace(/([-_]?\d+)?[-_]?bis$/i, '')) + 'bis' : base;
  if (nomeACodice.has(b2)) return nomeACodice.get(b2)!;
  if (/bis(\.xlsx?)?$/i.test(nomeFile)) return null; // mai assegnare un file "bis" alla stazione principale
  // dal nome stazione nelle intestazioni ("San Marco dei Cavoti 690 - Temperatura aria - …")
  const orig = f?.colonne[0]?.originale ?? '';
  const st = chiaveNome(orig.split(/\s+-\s+/)[0].replace(/\s+\d+\s*$/, ''));
  const cand = Object.values(stazioni).filter((s) => {
    const c = chiaveComune(s.comune);
    return (st && (c === st || c.startsWith(st) || st.startsWith(c))) || c === base || c.startsWith(base) || base.startsWith(c);
  });
  if (cand.length === 1) { nomeACodice.set(base, cand[0].codice); return cand[0].codice; }
  return null;
}

/** La pagina di una stazione a volte elenca file di un'altra (es. San Marco sulla pagina di San Paolo):
 *  se il nome del file non somiglia al comune della pagina ma a un solo altro comune, il file va a quello. */
const simile = (a: string, b: string) => a.slice(0, 6) === b.slice(0, 6);
function codiceFile(base: string, codicePagina: string): string {
  const st = stazioni[codicePagina];
  if (!st || simile(base.replace(/bis$/, ''), chiaveComune(st.comune))) return codicePagina;
  const alt = Object.values(stazioni).filter((x) => simile(base, chiaveComune(x.comune)));
  const comuni = new Set(alt.map((x) => chiaveComune(x.comune)));
  if (comuni.size !== 1) return codicePagina;
  return (alt.find((x) => x.attiva) ?? alt[0]).codice;
}

// ------------------------------------------------------------------ settimane ISO
function fineSettimanaIso(anno: number, n: number): string {
  const g4 = new Date(Date.UTC(anno, 0, 4));
  const lun1 = g4.getTime() - ((g4.getUTCDay() + 6) % 7) * 86400000;
  return new Date(lun1 + (7 * (n - 1) + 6) * 86400000).toISOString().slice(0, 10);
}
const giorniSettimana = (anno: number, n: number) => {
  const fine = Date.parse(fineSettimanaIso(anno, n));
  return Array.from({ length: 7 }, (_, i) => new Date(fine - (6 - i) * 86400000).toISOString().slice(0, 10));
};

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const adesso = () => new Date().toISOString();

// ------------------------------------------------------------------ main
async function anno(y: number) {
  console.log(`\n=== ${y} ===`);
  const urlIndice = `${BASE}meteo_${y}.html`;
  let html: string;
  try { html = await testo(urlIndice); } catch (e) { errori.push({ url: urlIndice, errore: String(e) }); return; }
  const attuale = y === annoCorrente;
  // negli anni passati il codice può essere diverso: si riporta a quello attuale abbinando il comune
  const indice = leggiIndice(html, urlIndice).map((s) => {
    if (attuale || stazioni[s.codice]) return s;
    const c = Object.values(stazioni).find((x) => chiaveComune(x.comune) === chiaveComune(s.comune));
    return c ? { ...s, codice: c.codice, comune: c.comune, provincia: c.provincia || s.provincia } : s;
  });
  console.log(`stazioni nell'indice: ${indice.length}`);
  if (attuale) for (const s of Object.values(stazioni)) s.attiva = false;
  for (const s of indice) {
    const prima = stazioni[s.codice];
    stazioni[s.codice] = {
      strumenti: [], fileBase: [], parametri: [], anni: [], giorniPerAnno: {},
      ...prima, ...(attuale || !prima ? s : {}), codice: s.codice,
      lat: s.lat ?? prima?.lat, lon: s.lon ?? prima?.lon, alt: s.alt ?? prima?.alt,
      attiva: attuale ? true : prima?.attiva ?? false,
    } as StazioneOut;
  }

  // pagine delle stazioni: coordinate, strumenti, file settimanali, nomi dei file
  const settimanali: { codice: string; url: string; nome: string; settimana?: number; ultimo: boolean }[] = [];
  for (const s of indice) {
    try {
      const p = leggiPaginaStazione(await testo(s.url), s.url);
      const st = stazioni[s.codice];
      if (attuale) {
        st.lat = p.lat ?? st.lat; st.lon = p.lon ?? st.lon; st.alt = p.alt ?? st.alt;
        if (p.strumenti.length) st.strumenti = p.strumenti;
      }
      const basi = new Set(st.fileBase);
      p.files.forEach((f, i) => {
        const b = baseSettimanale(f.nome);
        const cod = codiceFile(b, s.codice);
        if (cod === s.codice) basi.add(b); else stazioni[cod].fileBase = [...new Set([...stazioni[cod].fileBase, b])];
        nomeACodice.set(b, cod);
        if (f.disponibile) settimanali.push({ codice: cod, url: f.url, nome: f.nome, settimana: f.settimana, ultimo: i === 0 && cod === s.codice });
      });
      st.fileBase = [...basi];
    } catch (e) { errori.push({ codice: s.codice, url: s.url, errore: 'pagina stazione: ' + String(e) }); }
  }

  // zip mensili
  const zips = [...html.matchAll(/href=["']([^"']+\.zip)["']/gi)].map((m) => new URL(m[1], urlIndice).href)
    .filter((u) => MESI.some((mese) => u.toLowerCase().includes(mese)));
  zips.sort((a, b) => MESI.findIndex((m) => a.toLowerCase().includes(m)) - MESI.findIndex((m) => b.toLowerCase().includes(m)));
  const ultimoZip = zips[zips.length - 1];
  for (const u of zips) {
    const reg = registro[u];
    if (reg?.ok && !(attuale && u === ultimoZip)) continue;
    process.stdout.write(`zip ${u.split('/').pop()} … `);
    try {
      const buf = await scarica(u);
      if (reg?.ok && reg.bytes === buf.length) { console.log('invariato'); continue; } // ultimo zip già letto e identico
      const files = unzipSync(buf);
      let n = 0;
      const nonAbbinati: string[] = [];
      for (const [percorso, contenuto] of Object.entries(files)) {
        const nome = percorso.split('/').pop()!;
        if (!/\.xlsx?$/i.test(nome)) continue;
        if (/^[A-Z]{2}\.xlsx?$/.test(nome) || /^situazione/i.test(nome)) continue; // riepiloghi per parametro
        let f: FileLetto;
        try { f = leggiXlsx(contenuto); } catch (e) { errori.push({ url: `${u}#${nome}`, errore: 'lettura: ' + String(e) }); continue; }
        const codice = trovaCodice(nome, f);
        if (!codice) { nonAbbinati.push(nome); continue; }
        unisci(codice, f);
        n++;
      }
      if (nonAbbinati.length) errori.push({ url: u, errore: `file senza stazione corrispondente: ${nonAbbinati.join(', ')}` });
      // con file non abbinati lo zip si rilegge (al massimo 3 volte): una correzione dell'abbinamento li recupera
      const parziale = nonAbbinati.length > 0 && (reg?.tentativi ?? 0) < 2;
      registro[u] = { ok: !parziale, quando: adesso(), giorni: n, bytes: buf.length, ...(parziale ? { tentativi: (reg?.tentativi ?? 0) + 1, errore: 'file non abbinati' } : {}) };
      console.log(`${n} stazioni`);
    } catch (e) {
      registro[u] = { ok: false, quando: adesso(), errore: String(e), tentativi: (reg?.tentativi ?? 0) + 1 };
      errori.push({ url: u, errore: String(e) });
      console.log('ERRORE ' + e);
    }
  }

  // file settimanali: solo settimane non coperte + la più recente di ogni stazione (può essere ripubblicata)
  let scaricati = 0;
  for (const f of settimanali) {
    const reg = registro[f.url];
    const giorni = f.settimana ? giorniSettimana(y, f.settimana) : [];
    const coperta = giorni.length > 0 && giorni.every((d) => giornoPresente(f.codice, d));
    if (!(attuale && f.ultimo)) {
      if (coperta) continue;
      if (reg?.ok) continue;
      if (reg && !reg.ok && (reg.tentativi ?? 0) >= 3) { errori.push({ codice: f.codice, url: f.url, errore: reg.errore ?? 'errore' }); continue; }
    }
    try {
      const fl = leggiXlsx(await scarica(f.url));
      unisci(f.codice, fl);
      if (!reg?.ok || reg.giorni !== fl.giorni.length) registro[f.url] = { ok: true, quando: adesso(), giorni: fl.giorni.length };
      scaricati++;
    } catch (e) {
      registro[f.url] = { ok: false, quando: adesso(), errore: String(e), tentativi: (reg?.tentativi ?? 0) + 1 };
      errori.push({ codice: f.codice, url: f.url, errore: String(e) });
    }
  }
  console.log(`file settimanali scaricati: ${scaricati}`);
}

// ------------------------------------------------------------------ scrittura
const ORDINE_PARAM = new Map(PARAMS.map((p, i) => [p.key, i]));
const ORDINE_STAT: Record<string, number> = { val: 0, min: 1, max: 2 };
function ordinaColonne(a: string, b: string) {
  const [ka, sa] = a.split('.'), [kb, sb] = b.split('.');
  const pa = ORDINE_PARAM.get(ka.replace(/_\d+$/, '')) ?? 999, pb = ORDINE_PARAM.get(kb.replace(/_\d+$/, '')) ?? 999;
  return pa - pb || ka.localeCompare(kb) || ORDINE_STAT[sa] - ORDINE_STAT[sb];
}

function scrivi() {
  for (const k of toccati) {
    const [codice, anno] = k.split('|');
    const m = dati.get(k)!;
    const colonne = [...new Set([...m.values()].flatMap((g) => [...g.keys()]))].sort(ordinaColonne);
    const righe = [...m.keys()].sort().map((d) => {
      const g = m.get(d)!;
      return [d, ...colonne.map((c) => (g.has(c) ? String(Math.round(g.get(c)! * 1000) / 1000) : ''))].join(',');
    });
    mkdirSync(join(GIORNI, codice), { recursive: true });
    writeFileSync(join(GIORNI, codice, `${anno}.csv`), ['data,' + colonne.join(','), ...righe].join('\n') + '\n');
  }

  // manifest e riepilogo per stazione da tutti i file presenti
  const manifest: Record<string, { sha1: string; bytes: number; giorni: number; da: string; a: string; colonne: string[] }> = {};
  for (const s of Object.values(stazioni)) { s.parametri = []; s.anni = []; s.giorniPerAnno = {}; delete s.primoGiorno; delete s.ultimoGiorno; }
  // stazioni di altre regioni, scritte dai loro convertitori (scripts/arpae.ts → stazioni-er.json)
  const altre: Record<string, StazioneOut> = Object.fromEntries(leggiJson<(StazioneIndice & { chiave?: string })[]>('stazioni-er.json', [])
    .map(({ chiave: _c, ...e }) => [e.codice, { ...e, strumenti: [], fileBase: [], attiva: true, parametri: [], anni: [], giorniPerAnno: {} } as StazioneOut]));
  if (existsSync(GIORNI))
    for (const codice of readdirSync(GIORNI).sort())
      for (const f of readdirSync(join(GIORNI, codice)).filter((x) => x.endsWith('.csv')).sort()) {
        const txt = readFileSync(join(GIORNI, codice, f), 'utf8');
        const righe = txt.trim().split('\n');
        const colonne = righe[0].split(',').slice(1);
        const giorni = righe.slice(1).map((r) => r.slice(0, 10));
        const path = `giorni/${codice}/${f}`;
        manifest[path] = { sha1: createHash('sha1').update(txt).digest('hex'), bytes: Buffer.byteLength(txt), giorni: giorni.length, da: giorni[0], a: giorni[giorni.length - 1], colonne };
        const s = stazioni[codice] ?? altre[codice];
        if (!s) continue;
        const anno = +f.slice(0, 4);
        s.anni.push(anno);
        s.giorniPerAnno[anno] = giorni.length;
        s.parametri = [...new Set([...s.parametri, ...colonne.map((c) => c.split('.')[0])])];
        if (!s.primoGiorno || giorni[0] < s.primoGiorno) s.primoGiorno = giorni[0];
        if (!s.ultimoGiorno || giorni[giorni.length - 1] > s.ultimoGiorno) s.ultimoGiorno = giorni[giorni.length - 1];
      }
  const limiteAttiva = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  for (const s of Object.values(altre)) s.attiva = !!s.ultimoGiorno && s.ultimoGiorno >= limiteAttiva;
  const elenco = [...Object.values(stazioni), ...Object.values(altre).filter((s) => s.anni.length)].sort((a, b) => a.comune.localeCompare(b.comune, 'it'));
  for (const s of elenco) s.parametri.sort((a, b) => ordinaColonne(a + '.val', b + '.val'));

  const parametri = leggiJson<Record<string, unknown>>('parametri.json', {});
  for (const p of PARAMS) parametri[p.key] = { label: p.label, unit: p.unit, icon: p.icon, agg: p.agg, group: p.group };
  for (const [k, v] of nuoviNomi) if (!parametri[k]) parametri[k] = { label: v.nome, unit: v.unita, icon: '•', agg: 'media', group: 'x_' + k, nonRiconosciuto: true };

  // scrive solo se il contenuto cambia (a parte la data "aggiornato"): niente commit inutili
  const sw = (f: string, o: Record<string, unknown> | unknown[]) => {
    const vecchio = leggiJson<Record<string, unknown> | null>(f, null);
    const senzaData = (x: unknown) => JSON.stringify(x && !Array.isArray(x) ? { ...(x as object), aggiornato: undefined } : x);
    if (vecchio && senzaData(vecchio) === senzaData(o)) return;
    writeFileSync(join(DATA, f), JSON.stringify(o, null, 1) + '\n');
  };
  sw('stazioni.json', elenco);
  sw('parametri.json', parametri);
  sw('registro.json', Object.fromEntries(Object.entries(registro).sort()));
  sw('errori.json', { aggiornato: adesso(), errori });
  sw('manifest.json', {
    formato: 1,
    aggiornato: adesso(),
    fonte: 'Regione Campania – rete agrometeorologica regionale (agricoltura.regione.campania.it/meteo)',
    fonti: {
      Campania: 'Regione Campania – rete agrometeorologica regionale (agricoltura.regione.campania.it/meteo)',
      'Emilia-Romagna': 'Arpae Emilia-Romagna, Struttura IdroMeteoClima – rete agrometeorologica, dati osservati (dati-simc.arpae.it), CC BY 4.0',
    },
    nota: 'Dati GIORNALIERI. Colonne <parametro>.<val|min|max>; val = media del giorno (totale per pioggia, bagnatura, ET0).',
    stazioni: 'stazioni.json',
    parametri: 'parametri.json',
    files: manifest,
  });
}

mkdirSync(GIORNI, { recursive: true });
// prima l'anno corrente (fissa i codici delle stazioni), poi gli anni passati dal più recente
anni.sort((a, b) => (a === annoCorrente ? -1 : b === annoCorrente ? 1 : b - a));
if (!anni.includes(annoCorrente) && !Object.keys(stazioni).length) anni.unshift(annoCorrente);
if (!args.includes('--solo-indice')) for (const y of anni) await anno(y);
scrivi();
console.log(`\nrichieste: ${richieste}, file aggiornati: ${toccati.size}, errori: ${errori.length}`);
for (const e of errori.slice(0, 30)) console.log(' !', e.codice ?? '', e.url, '→', e.errore);

// Stazioni agrometeorologiche dell'Emilia-Romagna (Arpae-SIMC, rete "agrmet"), licenza CC BY 4.0.
// Fonte: https://dati-simc.arpae.it/opendata/osservati/meteo/storico/AAAA-MM.json.gz
// (una riga JSON DB-All.e per stazione e istante, valori ogni 15 minuti; temperature in kelvin).
// Produce gli stessi CSV giornalieri della Campania in data/giorni/er-<nome>/<anno>.csv e l'elenco data/stazioni-er.json.
// Giorno = giornata civile italiana (Europe/Rome), come i dati della Campania.
//
// Uso: node scripts/arpae.ts            → mesi nuovi o ripubblicati (confronto con data/arpae-stato.json)
//      node scripts/arpae.ts --da 2020-01 → rielabora da quel mese
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';

const BASE = 'https://dati-simc.arpae.it/opendata/osservati/meteo/storico/';
const DATA = 'data', GIORNI = join(DATA, 'giorni');
const RETE = 'agrmet';
const PRIMO_MESE = '2020-01';
const MIN_CAMPIONI = 80; // su 92–100 quarti d'ora: sotto, il giorno è incompleto e non si scrive

export interface Riga { stazione: string; nome: string; lat: number; lon: number; alt?: number; utc: string; T?: number; Tmin?: number; Tmax?: number; ur?: number; urMin?: number; urMax?: number; pioggia?: number }

const tr = (t?: number[]) => (t ? t.join(',') : '');
/** Estrae da una riga DB-All.e i valori a 15 minuti che servono. Restituisce null per le altre reti. */
export function leggiRiga(l: string): Riga | null {
  if (!l.includes(`"network": "${RETE}"`) && !l.includes(`"network":"${RETE}"`)) return null;
  const j = JSON.parse(l);
  if (j.network !== RETE) return null;
  const r: Riga = { stazione: `${j.lat}_${j.lon}`, nome: '', lat: j.lat / 1e5, lon: j.lon / 1e5, utc: j.date };
  for (const d of j.data ?? []) {
    const v = d.vars ?? {};
    if (!d.timerange && !d.level) { r.nome = v.B01019?.v ?? r.nome; if (v.B07030?.v != null) r.alt = v.B07030.v; continue; }
    const t = tr(d.timerange), liv = tr(d.level);
    if (liv === '103,2000,,' || liv === '103,2000') {
      const T = v.B12101?.v != null ? Math.round((v.B12101.v - 273.15) * 100) / 100 : undefined;
      const U = v.B13003?.v ?? undefined;
      if (t === '0,0,900') { r.T = T; r.ur = U; }
      else if (t === '3,0,900') { r.Tmin = T; r.urMin = U; }
      else if (t === '2,0,900') { r.Tmax = T; r.urMax = U; }
    } else if (t === '1,0,900' && v.B13011?.v != null) r.pioggia = v.B13011.v;
  }
  return r;
}

// ------------------------------------------------------------------ giorno civile italiano
const fmtRoma = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const cacheGiorno = new Map<string, string>();
/** "2026-10-31T23:15:00Z" → "2026-11-01" (fine dell'intervallo di 15 minuti, ora italiana). */
export function giornoLocale(utc: string): string {
  // il valore delle 00:00 locali chiude il quarto d'ora del giorno prima: si sposta indietro di un minuto
  const ms = Date.parse(utc) - 60_000;
  const chiave = new Date(ms).toISOString().slice(0, 13);
  let g = cacheGiorno.get(chiave);
  if (!g) { g = fmtRoma.format(new Date(ms)).slice(0, 10); cacheGiorno.set(chiave, g); }
  return g;
}

// ------------------------------------------------------------------ accumulo giornaliero
interface Acc { n: number; sT: number; nT: number; tmin: number; tmax: number; sU: number; nU: number; umin: number; umax: number; p: number; nP: number }
const nuovoAcc = (): Acc => ({ n: 0, sT: 0, nT: 0, tmin: Infinity, tmax: -Infinity, sU: 0, nU: 0, umin: Infinity, umax: -Infinity, p: 0, nP: 0 });
export function accumula(a: Acc, r: Riga) {
  a.n++;
  if (r.T != null) { a.sT += r.T; a.nT++; }
  const lo = r.Tmin ?? r.T, hi = r.Tmax ?? r.T;
  if (lo != null) a.tmin = Math.min(a.tmin, lo);
  if (hi != null) a.tmax = Math.max(a.tmax, hi);
  if (r.ur != null) { a.sU += r.ur; a.nU++; }
  const ulo = r.urMin ?? r.ur, uhi = r.urMax ?? r.ur;
  if (ulo != null) a.umin = Math.min(a.umin, ulo);
  if (uhi != null) a.umax = Math.max(a.umax, uhi);
  if (r.pioggia != null) { a.p += r.pioggia; a.nP++; }
}
const r1 = (x: number) => Math.round(x * 10) / 10;
export function chiudi(a: Acc): Record<string, number> {
  const o: Record<string, number> = {};
  if (a.nT >= MIN_CAMPIONI) { o['t_aria.val'] = r1(a.sT / a.nT); o['t_aria.min'] = r1(a.tmin); o['t_aria.max'] = r1(a.tmax); }
  if (a.nU >= MIN_CAMPIONI) { o['ur.val'] = r1(a.sU / a.nU); o['ur.min'] = r1(a.umin); o['ur.max'] = r1(a.umax); }
  if (a.nP >= MIN_CAMPIONI) o['pioggia.val'] = r1(a.p);
  return o;
}

export const slug = (s: string) => 'er-' + s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ------------------------------------------------------------------ CSV
const COLONNE = ['t_aria.val', 't_aria.min', 't_aria.max', 'ur.val', 'ur.min', 'ur.max', 'pioggia.val'];
function leggiCsv(p: string) {
  const m = new Map<string, Record<string, number>>();
  if (!existsSync(p)) return m;
  const [testa, ...righe] = readFileSync(p, 'utf8').trim().split('\n');
  const col = testa.split(',').slice(1);
  for (const r of righe) { const c = r.split(','); const o: Record<string, number> = {}; col.forEach((k, i) => { if (c[i + 1] !== '' && c[i + 1] != null) o[k] = +c[i + 1]; }); m.set(c[0], o); }
  return m;
}
function scriviCsv(p: string, m: Map<string, Record<string, number>>) {
  const righe = [...m.keys()].sort().map((d) => [d, ...COLONNE.map((c) => m.get(d)![c] ?? '')].join(','));
  const txt = ['data,' + COLONNE.join(','), ...righe].join('\n') + '\n';
  if (existsSync(p) && readFileSync(p, 'utf8') === txt) return false;
  writeFileSync(p, txt);
  return true;
}

// ------------------------------------------------------------------ elaborazione
async function* righeDi(body: ReadableStream<Uint8Array>) {
  let buf = '';
  for await (const c of Readable.fromWeb(body as any).pipe(createGunzip())) {
    buf += c.toString('utf8');
    let i;
    while ((i = buf.indexOf('\n')) >= 0) { yield buf.slice(0, i); buf = buf.slice(i + 1); }
  }
  if (buf) yield buf;
}

async function indice(): Promise<Map<string, string>> {
  const r = await fetch(BASE);
  if (!r.ok) throw new Error(`indice: HTTP ${r.status}`);
  const html = await r.text();
  const out = new Map<string, string>();
  for (const m of html.matchAll(/href="(\d{4}-\d{2})\.json\.gz"[\s\S]*?(\d{4}-\d{2}-\d{2} \d{2}:\d{2})/g)) out.set(m[1], m[2]);
  return out;
}

const meseDopo = (m: string) => { const [y, mm] = m.split('-').map(Number); return mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`; };
const mesePrima = (m: string) => { const [y, mm] = m.split('-').map(Number); return mm === 1 ? `${y - 1}-12` : `${y}-${String(mm - 1).padStart(2, '0')}`; };

async function main() {
  const arg = process.argv.indexOf('--da');
  const statoPath = join(DATA, 'arpae-stato.json');
  const stato: Record<string, string> = existsSync(statoPath) ? JSON.parse(readFileSync(statoPath, 'utf8')) : {};
  const idx = await indice();
  const oggiMese = new Date().toISOString().slice(0, 7);
  const disponibili = [...idx.keys()].filter((m) => m >= PRIMO_MESE && m <= oggiMese).sort();
  const daFare = arg > 0 ? disponibili.filter((m) => m >= process.argv[arg + 1]) : disponibili.filter((m) => stato[m] !== idx.get(m));
  console.log(`mesi disponibili ${disponibili[0]}…${disponibili.at(-1)} (${disponibili.length}); da elaborare: ${daFare.join(' ') || 'nessuno'}`);
  if (!daFare.length) return;

  // si legge anche il mese precedente al primo da fare, per completare il primo giorno (a cavallo dei file)
  const leggere = new Set<string>();
  for (const m of daFare) { leggere.add(m); if (idx.has(mesePrima(m)) && mesePrima(m) >= PRIMO_MESE) leggere.add(mesePrima(m)); }
  const ordine = [...leggere].sort();
  // giorni da scrivere: quelli dei mesi da fare (e il primo giorno del mese successivo, che inizia nel file precedente)
  const scrivibili = (g: string) => daFare.some((m) => g.startsWith(m) || (g.startsWith(meseDopo(m)) && g.endsWith('-01')));

  const anag = new Map<string, { nome: string; lat: number; lon: number; alt?: number }>();
  const acc = new Map<string, Map<string, Acc>>(); // stazione → giorno → accumulo
  for (const m of ordine) {
    const t0 = Date.now();
    const r = await fetch(BASE + m + '.json.gz');
    if (!r.ok || !r.body) { console.log(`${m}: HTTP ${r.status}`); continue; }
    let n = 0;
    for await (const l of righeDi(r.body)) {
      const x = l ? leggiRiga(l) : null;
      if (!x) continue;
      n++;
      if (x.nome) anag.set(x.stazione, { nome: x.nome, lat: x.lat, lon: x.lon, alt: x.alt ?? anag.get(x.stazione)?.alt });
      const g = giornoLocale(x.utc);
      if (!scrivibili(g)) continue;
      let s = acc.get(x.stazione);
      if (!s) acc.set(x.stazione, (s = new Map()));
      let a = s.get(g);
      if (!a) s.set(g, (a = nuovoAcc()));
      accumula(a, x);
    }
    console.log(`${m}: ${n} righe ${RETE} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }

  // scrittura per stazione e anno
  const elencoPath = join(DATA, 'stazioni-er.json');
  const elenco: Record<string, any> = Object.fromEntries((existsSync(elencoPath) ? JSON.parse(readFileSync(elencoPath, 'utf8')) : []).map((s: any) => [s.chiave, s]));
  let scritti = 0;
  for (const [k, giorni] of acc) {
    const a = anag.get(k);
    if (!a) continue;
    const codice = elenco[k]?.codice ?? slug(a.nome);
    elenco[k] = { chiave: k, codice, comune: a.nome, provincia: '', regione: 'Emilia-Romagna', lat: a.lat, lon: a.lon, alt: a.alt, rete: 'Arpae-SIMC agrometeo', url: 'https://dati-simc.arpae.it/opendata/osservati/meteo/', licenza: 'CC BY 4.0' };
    const perAnno = new Map<string, [string, Record<string, number>][]>();
    for (const [g, x] of giorni) { const o = chiudi(x); if (!Object.keys(o).length) continue; const y = g.slice(0, 4); if (!perAnno.has(y)) perAnno.set(y, []); perAnno.get(y)!.push([g, o]); }
    for (const [y, righe] of perAnno) {
      mkdirSync(join(GIORNI, codice), { recursive: true });
      const p = join(GIORNI, codice, `${y}.csv`);
      const m = leggiCsv(p);
      for (const [g, o] of righe) m.set(g, o);
      if (scriviCsv(p, m)) scritti++;
    }
  }
  writeFileSync(elencoPath, JSON.stringify(Object.values(elenco).sort((x: any, y: any) => x.comune.localeCompare(y.comune, 'it')), null, 1) + '\n');
  for (const m of daFare) stato[m] = idx.get(m)!;
  writeFileSync(statoPath, JSON.stringify(stato, null, 1) + '\n');
  console.log(`stazioni ${acc.size}, file scritti ${scritti}`);
}

if (process.argv[1]?.endsWith('arpae.ts')) main().catch((e) => { console.error(e); process.exit(1); });

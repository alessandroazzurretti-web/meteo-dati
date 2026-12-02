// Parser generico dei file Excel settimanali della rete agrometeo della Regione Campania.
//
// Formati verificati sui file reali (vedi test/fixtures):
//  • 2025-2026 (rete principale): una riga di intestazione,
//      "Data" | "Falciano del Massico 89 - Temperatura aria - Min (°C)" | ... "- Max (°C)" | "- Grezzo (°C)"
//    l'ordine Min/Max/Grezzo cambia tra un anno e l'altro: si legge sempre dall'intestazione.
//  • stazioni PESSL (es. Pignataro Maggiore "_bis"): due righe di intestazione,
//      riga 1 = parametro con unità tra [] su celle unite, riga 2 = "Data/Ora" | avg | max | min | somma | time | last;
//      l'ultima colonna "ET0 [mm]" ha il nome solo nella seconda riga.
//  • 2015-2020: "GIORNO" | "Acerra Ist_ Temperatura aria  (MED MAX CALC) ?C" (codifica a volte rovinata).
// In tutti i casi le righe sono GIORNALIERE. "Grezzo"/"MED"/"avg" = media del giorno (totale per pioggia e bagnatura).

import * as XLSX from 'xlsx';
import { normalizza, riconosci, type Stat } from './params.ts';

export interface Riga { data: string; key: string; stat: Stat; valore: number }
export interface Colonna { key: string; stat: Stat; originale: string; unita: string; nomeParametro: string }
export interface FileLetto { righe: Riga[]; colonne: Colonna[]; avvisi: string[]; giorni: string[] }

const RE_DATA = /^(data|giorno|date|data ?\/ ?ora|timestamp)\b/;
const STAT_WORDS = /^(avg|min|max|somma|sum|time|last|media|tot)$/;

function statDa(testo: string): Stat {
  const t = normalizza(testo);
  if (/\bmin\b|minim/.test(t)) return 'min';
  if (/\bmax\b|massim/.test(t) && !/velocit\S* massima vento/.test(t)) return 'max';
  return 'val';
}

function unitaDa(testo: string): string {
  let u = '';
  const br = testo.match(/\[([^\]]+)\]\s*$/);
  if (br) u = br[1];
  else {
    const par = testo.match(/\(([^)]*)\)\s*$/);
    if (par && !/med|calc/i.test(par[1])) u = par[1];
    else {
      const after = testo.match(/\)\s*([^()]+)$/);
      if (after) u = after[1];
    }
  }
  u = u.trim();
  if (/^\?c$|^.c$/i.test(u) && !/^%/.test(u)) u = '°C';
  return u.replace(/^\?/, '°');
}

/** Toglie la statistica e l'unità, lascia "Stazione - Parametro" o "Stazione Parametro". */
function nomeParametroDa(testo: string): string {
  const parti = testo.split(/\s*-\s+|\s+-\s*/);
  if (parti.length >= 3) return parti[parti.length - 2].trim();
  return testo.replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\).*$/, '').trim();
}

export function dataISO(v: unknown): string | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number' && isFinite(v)) {
    if (v < 1000 || v > 100000) return null;
    const ms = Math.round((v - 25569) * 86400000);
    return new Date(ms).toISOString().slice(0, 10);
  }
  if (v instanceof Date) return new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate())).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? '20' + m[3] : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

function numero(v: unknown): number | null {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const t = v.trim().replace(',', '.');
    if (t === '' || !/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(t)) return null;
    return parseFloat(t);
  }
  return null;
}

type Cella = string | number | boolean | null | undefined;

function leggiFoglio(rows: Cella[][], avvisi: string[], nomeFoglio: string): { righe: Riga[]; colonne: Colonna[] } {
  // 1. riga con la colonna data
  let h = -1;
  let dueRighe = false;
  for (let i = 0; i < Math.min(15, rows.length); i++) {
    const c0 = normalizza(String(rows[i]?.[0] ?? ''));
    if (RE_DATA.test(c0)) { h = i; break; }
  }
  if (h < 0) { avvisi.push(`foglio "${nomeFoglio}": intestazione non trovata`); return { righe: [], colonne: [] }; }
  // la riga di intestazione è fatta solo di parole statistiche? allora la riga sopra ha i nomi (formato PESSL)
  const statRow = rows[h].slice(1).filter((c) => c != null && String(c).trim() !== '');
  if (h > 0 && statRow.length && statRow.filter((c) => STAT_WORDS.test(normalizza(String(c)))).length >= statRow.length / 2) dueRighe = true;

  const ncol = Math.max(...rows.slice(h, h + 3).map((r) => r?.length ?? 0));
  const colonne: (Colonna | null)[] = [null];
  const visti = new Map<string, string>(); // key|stat -> originale
  let gruppo = '';
  for (let j = 1; j < ncol; j++) {
    let originale: string; let statTxt: string;
    if (dueRighe) {
      const top = String(rows[h - 1]?.[j] ?? '').trim();
      const sub = String(rows[h]?.[j] ?? '').trim();
      if (top) gruppo = top;
      if (sub && !STAT_WORDS.test(normalizza(sub))) { originale = sub; statTxt = ''; gruppo = ''; }
      else if (gruppo) { originale = gruppo; statTxt = sub; }
      else { colonne.push(null); continue; }
    } else {
      originale = String(rows[h]?.[j] ?? '').trim();
      if (!originale) { colonne.push(null); continue; }
      const parti = originale.split(/\s*-\s+|\s+-\s*/);
      const m = originale.match(/\(([^)]*(med|calc)[^)]*)\)/i);
      statTxt = parti.length >= 3 ? parti[parti.length - 1].replace(/\(.*$/, '') : m ? m[1] : '';
    }
    const nomeParametro = nomeParametroDa(originale);
    const { key: base } = riconosci(nomeParametro || originale);
    const stat = statDa(statTxt);
    let key = base;
    let n = 2;
    // due sensori diversi con lo stesso parametro standard: chiavi distinte
    while (visti.has(key + '|' + stat) && visti.get(key + '|' + stat) !== nomeParametro) key = `${base}_${n++}`;
    visti.set(key + '|' + stat, nomeParametro);
    colonne.push({ key, stat, originale, unita: unitaDa(originale), nomeParametro });
  }

  const righe: Riga[] = [];
  for (let i = h + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const d = dataISO(r[0]);
    if (!d) continue;
    for (let j = 1; j < colonne.length; j++) {
      const c = colonne[j];
      if (!c) continue;
      const v = numero(r[j]);
      if (v == null) continue;
      righe.push({ data: d, key: c.key, stat: c.stat, valore: v });
    }
  }
  return { righe, colonne: colonne.filter((c): c is Colonna => !!c) };
}

export function leggiXlsx(buf: ArrayBuffer | Uint8Array): FileLetto {
  const wb = XLSX.read(buf, { type: buf instanceof Uint8Array ? 'array' : 'array', cellDates: false });
  const avvisi: string[] = [];
  const righe: Riga[] = [];
  const colonne: Colonna[] = [];
  for (const nome of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<Cella[]>(wb.Sheets[nome], { header: 1, raw: true, defval: null, blankrows: false });
    if (!rows.length) continue;
    const r = leggiFoglio(rows, avvisi, nome);
    righe.push(...r.righe);
    for (const c of r.colonne) if (!colonne.some((x) => x.key === c.key && x.stat === c.stat)) colonne.push(c);
  }
  // duplicati (stesso giorno/parametro/statistica): vince l'ultimo
  const m = new Map<string, Riga>();
  for (const x of righe) m.set(`${x.data}|${x.key}|${x.stat}`, x);
  const finali = [...m.values()];
  const giorni = [...new Set(finali.map((x) => x.data))].sort();
  if (!finali.length) avvisi.push('nessun dato numerico trovato');
  return { righe: finali, colonne, avvisi, giorni };
}

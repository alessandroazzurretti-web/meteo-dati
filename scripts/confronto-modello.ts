// Confronto tra le misure delle stazioni della Campania e i dati di modello Open-Meteo (archivio storico) negli stessi punti.
// Serve a dare un numero al "può scostarsi di qualche grado" della modalità tutta Italia dell'app.
// Anno 2025, valori giornalieri: Tmin, Tmax (scarto medio e scarto assoluto medio) e pioggia annua.
// Scrive verifica/confronto-modello.md e data/confronto-modello.json.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';

const ANNO = 2025;
interface St { codice: string; comune: string; provincia: string; lat?: number; lon?: number; alt?: number }
const stazioni: St[] = JSON.parse(readFileSync('data/stazioni.json', 'utf8'));

function misure(codice: string) {
  const p = `data/giorni/${codice}/${ANNO}.csv`;
  if (!existsSync(p)) return null;
  const [testa, ...righe] = readFileSync(p, 'utf8').trim().split('\n');
  const col = testa.split(',');
  const i = (k: string) => col.indexOf(k);
  const out = new Map<string, { tmin?: number; tmax?: number; pioggia?: number }>();
  for (const r of righe) {
    const c = r.split(',');
    const n = (k: string) => (i(k) >= 0 && c[i(k)] !== '' ? +c[i(k)] : undefined);
    out.set(c[0], { tmin: n('t_aria.min'), tmax: n('t_aria.max'), pioggia: n('pioggia.val') });
  }
  return out;
}

async function modello(lat: number, lon: number) {
  const u = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${ANNO}-01-01&end_date=${ANNO}-12-31&daily=temperature_2m_min,temperature_2m_max,precipitation_sum&timezone=Europe%2FRome`;
  for (let t = 0; t < 3; t++) {
    const r = await fetch(u);
    if (r.ok) { const j = await r.json(); return { quota: j.elevation as number, d: j.daily as Record<string, (number | null)[] | string[]> }; }
    await new Promise((ok) => setTimeout(ok, 5000 * (t + 1)));
  }
  throw new Error('archivio non raggiungibile');
}

const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const mediana = (x: number[]) => { const s = [...x].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const f = (x: number, n = 1) => (isFinite(x) ? x.toFixed(n).replace('.', ',') : '—');

async function main() {
  const ris: any[] = [];
  for (const st of stazioni) {
    if (st.lat == null || st.lon == null) continue;
    const mis = misure(st.codice);
    if (!mis) continue;
    try {
      const { quota, d } = await modello(st.lat, st.lon);
      const dMin: number[] = [], dMax: number[] = [];
      let pM = 0, pO = 0, giorniP = 0;
      (d.time as string[]).forEach((g, k) => {
        const m = mis.get(g); if (!m) return;
        const omin = d.temperature_2m_min[k] as number | null, omax = d.temperature_2m_max[k] as number | null, op = d.precipitation_sum[k] as number | null;
        if (m.tmin != null && omin != null) dMin.push(omin - m.tmin);
        if (m.tmax != null && omax != null) dMax.push(omax - m.tmax);
        if (m.pioggia != null && op != null) { pM += m.pioggia; pO += op; giorniP++; }
      });
      if (dMin.length < 200) continue;
      ris.push({ codice: st.codice, comune: st.comune, provincia: st.provincia, quotaStazione: st.alt ?? null, quotaModello: quota, giorni: dMin.length,
        tminScarto: media(dMin), tminAss: media(dMin.map(Math.abs)), tmaxScarto: media(dMax), tmaxAss: media(dMax.map(Math.abs)),
        pioggiaStazione: giorniP > 300 ? pM : null, pioggiaModello: giorniP > 300 ? pO : null });
    } catch (e) { console.error(st.codice, e); }
  }
  ris.sort((a, b) => a.tminAss - b.tminAss);
  const riass = { anno: ANNO, stazioni: ris.length, tminScartoMediano: mediana(ris.map((r) => r.tminScarto)), tminAssMediano: mediana(ris.map((r) => r.tminAss)), tmaxScartoMediano: mediana(ris.map((r) => r.tmaxScarto)), tmaxAssMediano: mediana(ris.map((r) => r.tmaxAss)) };
  writeFileSync('data/confronto-modello.json', JSON.stringify({ ...riass, generato: new Date().toISOString(), dettaglio: ris }, null, 1));
  mkdirSync('verifica', { recursive: true });
  writeFileSync('verifica/confronto-modello.md', [
    `# Stazioni della Campania e dati di modello Open-Meteo (${ANNO})`, '',
    'Scarto = modello − stazione, in °C, sui giorni con entrambi i valori. Pioggia: totale annuo in mm (solo stazioni con più di 300 giorni).', '',
    `**${ris.length} stazioni.** Mediana dello scarto della minima ${f(riass.tminScartoMediano)} °C (assoluto ${f(riass.tminAssMediano)}); della massima ${f(riass.tmaxScartoMediano)} °C (assoluto ${f(riass.tmaxAssMediano)}).`, '',
    '| stazione | quota staz. / modello | giorni | Tmin scarto | Tmin ass. | Tmax scarto | Tmax ass. | pioggia staz. / modello |', '|---|---|---|---|---|---|---|---|',
    ...ris.map((r) => `| ${r.comune} (${r.provincia}) | ${r.quotaStazione ?? '—'} / ${Math.round(r.quotaModello)} m | ${r.giorni} | ${f(r.tminScarto)} | ${f(r.tminAss)} | ${f(r.tmaxScarto)} | ${f(r.tmaxAss)} | ${r.pioggiaStazione != null ? `${f(r.pioggiaStazione, 0)} / ${f(r.pioggiaModello, 0)}` : '—'} |`),
  ].join('\n') + '\n');
  console.log(JSON.stringify(riass));
}
main();

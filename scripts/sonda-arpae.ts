// Sonda del formato dei dati osservati Arpae Emilia-Romagna (DB-All.e JSON per riga, mensili gzip).
// Esegue: indice dello storico, un mese, statistiche di reti, variabili, livelli e intervalli. Scrive verifica/arpae.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';

const BASE = 'https://dati-simc.arpae.it/opendata/osservati/meteo/';
const out: string[] = ['# Sonda dati Arpae', '', `Eseguita il ${new Date().toISOString()}`, ''];
const blocco = (s: string) => '```\n' + s.slice(0, 6000) + '\n```';

async function main() {
  const idx = await fetch(BASE + 'storico/');
  const html = await idx.text();
  const file = [...html.matchAll(/href="([^"]+\.json\.gz)"/g)].map((m) => m[1]);
  out.push(`## Indice storico`, `HTTP ${idx.status} · ${file.length} file · primo ${file[0]} · ultimo ${file.at(-1)}`, blocco(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1500)));
  const mese = file.find((f) => f.includes('2026-10')) ?? file.filter((f) => f < '2027').at(-1)!;
  const t0 = Date.now();
  const r = await fetch(BASE + 'storico/' + mese);
  // lettura a blocchi: si ferma se una riga supera 20 MB (per capire la struttura del file)
  async function* righeDi(stream: NodeJS.ReadableStream) {
    let buf = '', tot = 0, testa = '';
    for await (const c of stream as any) {
      const t = c.toString('utf8'); tot += t.length;
      if (testa.length < 3000) testa += t.slice(0, 3000 - testa.length);
      buf += t;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { yield buf.slice(0, i); buf = buf.slice(i + 1); }
      if (buf.length > 20_000_000) { out.push('', `Riga lunghissima: oltre 20 MB senza a capo dopo ${(tot / 1048576).toFixed(0)} MB letti. Inizio del file:`, blocco(testa), 'Fine del blocco:', blocco(buf.slice(-1500))); return; }
    }
    if (buf) yield buf;
  }
  const rl = righeDi(Readable.fromWeb(r.body as any).pipe(createGunzip()));
  const reti = new Map<string, number>(), staz = new Map<string, { rete: string; nome?: string; lat: number; lon: number; vars: Set<string> }>();
  const combo = new Map<string, number>();
  let esempioAnag = '', n = 0, byte = 0;
  const prime: string[] = [], agrPrime: string[] = [];
  for await (const l of rl) {
    if (!l) continue;
    n++; byte += l.length;
    if (prime.length < 2) prime.push(l.slice(0, 1500));
    const j = JSON.parse(l);
    if (/agr/i.test(j.network) && agrPrime.length < 3) agrPrime.push(l.slice(0, 2500));
    reti.set(j.network, (reti.get(j.network) ?? 0) + 1);
    const k = `${j.network}|${j.lat}|${j.lon}|${j.ident ?? ''}`;
    let s = staz.get(k);
    if (!s) staz.set(k, (s = { rete: j.network, lat: j.lat, lon: j.lon, vars: new Set() }));
    for (const d of j.data ?? []) {
      if (!d.timerange && !d.level) { if (d.vars?.B01019) s.nome = d.vars.B01019.v; if (!esempioAnag) esempioAnag = JSON.stringify(d); continue; }
      for (const v of Object.keys(d.vars ?? {})) {
        const c = `${j.network} · ${v} · liv ${JSON.stringify(d.level)} · tr ${JSON.stringify(d.timerange)}`;
        combo.set(c, (combo.get(c) ?? 0) + 1);
        s.vars.add(v);
      }
    }
  }
  out.push('', `## Mese ${mese}`, `HTTP ${r.status} · ${(byte / 1048576).toFixed(0)} MB decompressi · ${n} righe · ${Date.now() - t0} ms`);
  out.push('', 'Prime righe:', blocco(prime.join('\n')), '', 'Prime righe rete agrometeo:', blocco(agrPrime.join('\n')));
  out.push('', '## Reti (righe)', ...[...reti].sort((a, b) => b[1] - a[1]).map(([k, n]) => `- ${k}: ${n}`));
  out.push('', '## Anagrafica (esempio)', blocco(esempioAnag));
  out.push('', `## Stazioni: ${staz.size}`, '', '| rete | nome | lat | lon | variabili |', '|---|---|---|---|---|',
    ...[...staz.values()].filter((s) => /agr/i.test(s.rete)).slice(0, 80).map((s) => `| ${s.rete} | ${s.nome ?? ''} | ${s.lat} | ${s.lon} | ${[...s.vars].sort().join(' ')} |`));
  out.push('', '## Combinazioni variabile/livello/intervallo (prime 120 per frequenza)', '', ...[...combo].sort((a, b) => b[1] - a[1]).slice(0, 120).map(([k, n]) => `- ${k}: ${n}`));
  const rt = await fetch(BASE + 'realtime/realtime.jsonl');
  const rrl = righeDi(Readable.fromWeb(rt.body as any));
  let rn = 0, rb = 0, rp = ''; let tmin = '9', tmax = '0';
  for await (const l of rrl) { if (!l) continue; rn++; rb += l.length; if (!rp) rp = l.slice(0, 1500); const dt = JSON.parse(l).date ?? ''; if (dt < tmin) tmin = dt; if (dt > tmax) tmax = dt; }
  out.push('', '## Realtime', `HTTP ${rt.status} · ${(rb / 1048576).toFixed(1)} MB · ${rn} righe · dal ${tmin} al ${tmax}`, blocco(rp));
}
main().catch((e) => out.push('**Errore:** ' + String(e?.cause ?? e))).finally(() => {
  mkdirSync('verifica', { recursive: true });
  writeFileSync('verifica/arpae.md', out.join('\n') + '\n');
  console.log(out.slice(0, 40).join('\n'));
});

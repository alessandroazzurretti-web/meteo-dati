// Sonda del formato dei dati osservati Arpae Emilia-Romagna (DB-All.e JSON per riga, mensili gzip).
// Esegue: indice dello storico, un mese, statistiche di reti, variabili, livelli e intervalli. Scrive verifica/arpae.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const BASE = 'https://dati-simc.arpae.it/opendata/osservati/meteo/';
const out: string[] = ['# Sonda dati Arpae', '', `Eseguita il ${new Date().toISOString()}`, ''];
const blocco = (s: string) => '```\n' + s.slice(0, 6000) + '\n```';

async function main() {
  const idx = await fetch(BASE + 'storico/');
  const html = await idx.text();
  const file = [...html.matchAll(/href="([^"]+\.json\.gz)"/g)].map((m) => m[1]);
  out.push(`## Indice storico`, `HTTP ${idx.status} · ${file.length} file · primo ${file[0]} · ultimo ${file.at(-1)}`, blocco(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1500)));
  const mese = file.find((f) => f.includes('2026-10')) ?? file.at(-1)!;
  const t0 = Date.now();
  const r = await fetch(BASE + 'storico/' + mese);
  const gz = Buffer.from(await r.arrayBuffer());
  const testo = gunzipSync(gz).toString('utf8');
  const righe = testo.split('\n').filter(Boolean);
  out.push('', `## Mese ${mese}`, `HTTP ${r.status} · ${(gz.length / 1048576).toFixed(1)} MB compressi · ${(testo.length / 1048576).toFixed(1)} MB · ${righe.length} righe · ${Date.now() - t0} ms`);
  out.push('', 'Prime 3 righe:', blocco(righe.slice(0, 3).join('\n')));
  const reti = new Map<string, number>(), staz = new Map<string, { rete: string; nome?: string; lat: number; lon: number; vars: Set<string> }>();
  const combo = new Map<string, number>();
  let esempioAnag = '';
  for (const l of righe) {
    const j = JSON.parse(l);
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
  out.push('', '## Reti (righe)', ...[...reti].sort((a, b) => b[1] - a[1]).map(([k, n]) => `- ${k}: ${n}`));
  out.push('', '## Anagrafica (esempio)', blocco(esempioAnag));
  out.push('', `## Stazioni: ${staz.size}`, '', '| rete | nome | lat | lon | variabili |', '|---|---|---|---|---|',
    ...[...staz.values()].filter((s) => /agr/i.test(s.rete)).slice(0, 60).map((s) => `| ${s.rete} | ${s.nome ?? ''} | ${s.lat} | ${s.lon} | ${[...s.vars].sort().join(' ')} |`));
  out.push('', '## Combinazioni variabile/livello/intervallo (prime 120 per frequenza)', '', ...[...combo].sort((a, b) => b[1] - a[1]).slice(0, 120).map(([k, n]) => `- ${k}: ${n}`));
  const rt = await fetch(BASE + 'realtime/realtime.jsonl');
  const rtTesto = await rt.text();
  out.push('', '## Realtime', `HTTP ${rt.status} · ${(rtTesto.length / 1048576).toFixed(1)} MB · ${rtTesto.split('\n').length} righe`, blocco(rtTesto.split('\n').slice(0, 2).join('\n')));
}
main().catch((e) => out.push('**Errore:** ' + String(e?.cause ?? e))).finally(() => {
  mkdirSync('verifica', { recursive: true });
  writeFileSync('verifica/arpae.md', out.join('\n') + '\n');
  console.log(out.slice(0, 40).join('\n'));
});

// Verifica dei portali open data regionali: scarica metadati e un campione di ogni fonte
// e scrive verifica/rapporto.md. Gira su GitHub (rete libera), avviato da push o a mano.
import { writeFileSync, mkdirSync } from 'node:fs';

type Sonda = { regione: string; nome: string; url: string; tipo?: 'ckan' | 'socrata' | 'grezzo' };

const SONDE: Sonda[] = [
  // Secondo giro: portali spostati o da approfondire
  // Emilia-Romagna: dati.arpae.it è passato a Opendatasoft (Huwise)
  { regione: 'Emilia-Romagna', nome: 'Catalogo meteo', url: 'https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22meteo%22)&limit=30&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license' },
  { regione: 'Emilia-Romagna', nome: 'Catalogo agrometeo', url: 'https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22agrometeo%22)&limit=20&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license' },
  { regione: 'Emilia-Romagna', nome: 'Catalogo stazioni', url: 'https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22stazioni%22)&limit=20&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license' },
  // Alto Adige: API spostata su geoservices
  { regione: 'Alto Adige', nome: 'Sensori stazione 86900MS', url: 'https://geoservices.buergernetz.bz.it/services/meteo/v1/sensors?station_code=86900MS' },
  { regione: 'Alto Adige', nome: 'Serie temperatura nov 2025', url: 'https://geoservices.buergernetz.bz.it/services/meteo/v1/timeseries?station_code=86900MS&sensor_code=LT&date_from=20251101&date_to=20251102' },
  { regione: 'Alto Adige', nome: 'Serie temperatura giu 2023', url: 'https://geoservices.buergernetz.bz.it/services/meteo/v1/timeseries?station_code=86900MS&sensor_code=LT&date_from=20230601&date_to=20230602' },
  { regione: 'Alto Adige', nome: 'Stazioni (numero)', url: 'https://geoservices.buergernetz.bz.it/services/meteo/v1/stations?output_format=JSON' },
  // Lombardia: anagrafica e archivi per grandezza
  { regione: 'Lombardia', nome: 'Anagrafica sensori (campione)', url: 'https://www.dati.lombardia.it/resource/nf78-nj6b.json?$limit=3' },
  { regione: 'Lombardia', nome: 'Anagrafica: tipi di sensore', url: 'https://www.dati.lombardia.it/resource/nf78-nj6b.json?$select=tipologia,count(*)&$group=tipologia' },
  { regione: 'Lombardia', nome: 'Archivio temperatura dal 2021 (metadati)', url: 'https://www.dati.lombardia.it/api/views/w9wd-u6jh.json', tipo: 'socrata' },
  { regione: 'Lombardia', nome: 'Archivio temperatura dal 2021 (campione)', url: 'https://www.dati.lombardia.it/resource/w9wd-u6jh.json?$limit=3' },
  { regione: 'Lombardia', nome: 'Catalogo precipitazione/bagnatura/radiazione', url: 'https://www.dati.lombardia.it/api/catalog/v1?q=precipitazione%20dal%202021&limit=10' },
  // Piemonte, Toscana, FVG, Calabria: link utili nelle pagine
  { regione: 'Piemonte', nome: 'Pagina rete agrometeorologica (link)', url: 'https://www.regione.piemonte.it/web/temi/agricoltura/agroambiente-meteo-suoli/rete-agrometeorologica-piemonte-ram', tipo: 'grezzo' },
  { regione: 'Piemonte', nome: 'Catalogo dati.piemonte.it', url: 'https://www.dati.piemonte.it/#/catalogo?search=agrometeorologia', tipo: 'grezzo' },
  { regione: 'Toscana', nome: 'SIR home (link)', url: 'https://www.sir.toscana.it/', tipo: 'grezzo' },
  { regione: 'Friuli VG', nome: 'Sito OSMER (link)', url: 'https://www.meteo.fvg.it/', tipo: 'grezzo' },
  { regione: 'Calabria', nome: 'Dati storici (link e iframe)', url: 'https://www.cfd.calabria.it/index.php/dati-stazioni/dati-storici', tipo: 'grezzo' },
];

const UA = { 'user-agent': 'meteo-dati-verifica/1.0 (+https://github.com/alessandroazzurretti-web/meteo-dati)' };

/** Scarica al massimo `max` byte (i file grandi si interrompono). */
async function prendi(url: string, max = 200_000) {
  const t0 = Date.now();
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45_000), redirect: 'follow' });
  const reader = r.body?.getReader();
  const parti: Uint8Array[] = [];
  let n = 0, troncato = false;
  if (reader) for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parti.push(value); n += value.length;
    if (n >= max) { troncato = true; await reader.cancel().catch(() => {}); break; }
  }
  const buf = Buffer.concat(parti);
  return { status: r.status, tipo: r.headers.get('content-type') ?? '', urlFinale: r.url, byte: n, troncato, ms: Date.now() - t0, testo: buf.toString('utf8') };
}

const blocco = (s: string, righe = 15, car = 2500) => '```\n' + s.split('\n').slice(0, righe).join('\n').slice(0, car) + '\n```';
const testoPagina = (html: string) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

async function sondaCkan(s: Sonda, out: string[]) {
  const r = await prendi(s.url, 2_000_000);
  out.push(`HTTP ${r.status} · ${r.ms} ms`);
  const j = JSON.parse(r.testo);
  const p = j.result;
  if (!p) { out.push(blocco(r.testo)); return; }
  out.push(`- **Titolo:** ${p.title}\n- **Licenza:** ${p.license_title ?? p.license_id ?? '—'}\n- **Ultima modifica metadati:** ${p.metadata_modified}\n- **Organizzazione:** ${p.organization?.title ?? '—'}\n- **Risorse:** ${p.resources?.length ?? 0}`);
  const res = (p.resources ?? []) as any[];
  out.push('', '| Risorsa | Formato | Ultima modifica | URL |', '|---|---|---|---|');
  for (const x of res.slice(0, 40)) out.push(`| ${String(x.name ?? '').replace(/\|/g, '/')} | ${x.format ?? ''} | ${x.last_modified ?? x.created ?? ''} | ${x.url} |`);
  // campioni: le 3 risorse dati più recenti (per nome o data)
  const dati = res.filter((x) => /csv|json|xlsx?|zip|txt/i.test(`${x.format} ${x.url}`))
    .sort((a, b) => String(b.last_modified ?? b.created ?? b.name).localeCompare(String(a.last_modified ?? a.created ?? a.name)) || String(b.name).localeCompare(String(a.name)));
  const scelte = [...new Set([...dati.slice(0, 2), ...dati.filter((x) => /anagrafic|stazion|registry/i.test(x.name ?? '')).slice(0, 1)])];
  for (const x of scelte) {
    out.push('', `**Campione: ${x.name}** (${x.url})`);
    try {
      const c = await prendi(x.url, 8_000);
      out.push(`HTTP ${c.status} · ${c.tipo} · ${c.troncato ? 'troncato a 8 KB' : c.byte + ' byte'}`);
      out.push(/zip|excel|spreadsheet|octet/i.test(c.tipo) ? '(file binario, contenuto non mostrato)' : blocco(c.testo, 8));
    } catch (e) { out.push('Errore: ' + String(e)); }
  }
}

async function sondaSocrata(s: Sonda, out: string[]) {
  const r = await prendi(s.url, 2_000_000);
  out.push(`HTTP ${r.status} · ${r.ms} ms`);
  const j = JSON.parse(r.testo);
  out.push(`- **Nome:** ${j.name}\n- **Licenza:** ${j.license?.name ?? j.licenseId ?? '—'}\n- **Righe aggiornate:** ${j.rowsUpdatedAt ? new Date(j.rowsUpdatedAt * 1000).toISOString() : '—'}\n- **Descrizione:** ${(j.description ?? '').slice(0, 600)}`);
  out.push('- **Colonne:** ' + (j.columns ?? []).map((c: any) => `${c.fieldName} (${c.dataTypeName})`).join(', '));
}

async function main() {
  const out: string[] = [`# Verifica portali open data regionali`, '', `Eseguita il ${new Date().toISOString()} da GitHub Actions.`, ''];
  let regione = '';
  for (const s of SONDE) {
    if (s.regione !== regione) { regione = s.regione; out.push('', `## ${regione}`); }
    out.push('', `### ${s.nome}`, s.url, '');
    try {
      if (s.tipo === 'ckan') await sondaCkan(s, out);
      else if (s.tipo === 'socrata') await sondaSocrata(s, out);
      else {
        const r = await prendi(s.url);
        out.push(`HTTP ${r.status} · ${r.tipo} · ${r.byte} byte${r.troncato ? ' (troncato)' : ''} · ${r.ms} ms${r.urlFinale !== s.url ? ' · finale: ' + r.urlFinale : ''}`);
        if (s.tipo === 'grezzo') {
          out.push(blocco(testoPagina(r.testo).slice(0, 2500), 40));
          const link = [...new Set([...r.testo.matchAll(/(?:href|src)=["']([^"']+)["']/gi)].map((m) => m[1])
            .filter((l) => /\.(csv|zip|xlsx?|json|xml)\b|archivi|storic|download|scarica|open ?data|dati\.|licen|agrometeo|iframe|banca|api/i.test(l)))].slice(0, 60);
          if (link.length) out.push('Link a file:', ...link.map((l) => '- ' + l));
        } else if (/json/i.test(r.tipo) || /^[\[{]/.test(r.testo.trim())) {
          try {
            const j = JSON.parse(r.testo);
            const arr = Array.isArray(j) ? j : j.result?.results ?? j.results ?? j.features ?? null;
            if (arr) {
              out.push(`Elementi: ${j.result?.count ?? j.resultSetSize ?? arr.length}`);
              out.push(blocco(JSON.stringify(arr.slice(0, 3).map((x: any) => x.resource ? { nome: x.resource.name, id: x.resource.id, aggiornato: x.resource.data_updated_at ?? x.resource.updatedAt, descr: String(x.resource.description ?? '').slice(0, 200) } : x.title && x.resources ? { titolo: x.title, nome: x.name, licenza: x.license_title, modificato: x.metadata_modified, risorse: x.resources.length } : x), null, 1), 60, 4000));
              if (j.results?.[0]?.resource) out.push('Tutti: ' + j.results.map((x: any) => `${x.resource.name} [${x.resource.id}] ${x.resource.data_updated_at ?? ''}`).join(' · '));
              if (j.result?.results) out.push('Tutti: ' + j.result.results.map((x: any) => `${x.title} [${x.name}] ${x.license_title ?? ''} ${x.metadata_modified?.slice(0, 10) ?? ''}`).join(' · '));
            } else out.push(blocco(JSON.stringify(j, null, 1), 40));
          } catch { out.push(blocco(r.testo, 20)); }
        } else out.push(blocco(r.testo, 20));
      }
    } catch (e) { out.push('**Errore:** ' + String((e as Error)?.cause ?? e)); }
  }
  mkdirSync('verifica', { recursive: true });
  writeFileSync('verifica/rapporto-2.md', out.join('\n') + '\n');
  console.log(out.join('\n'));
}
main();

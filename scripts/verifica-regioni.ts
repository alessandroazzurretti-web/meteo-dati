// Verifica dei portali open data regionali: scarica metadati e un campione di ogni fonte
// e scrive verifica/rapporto.md. Gira su GitHub (rete libera), avviato da push o a mano.
import { writeFileSync, mkdirSync } from 'node:fs';

type Sonda = { regione: string; nome: string; url: string; tipo?: 'ckan' | 'socrata' | 'grezzo' };

const SONDE: Sonda[] = [
  // Quinto giro: API Open-Meteo per la modalità "tutta Italia" dell'app
  { regione: 'Open-Meteo', nome: 'Storico orario (Verona, 3 giorni)', url: 'https://archive-api.open-meteo.com/v1/archive?latitude=45.44&longitude=10.99&start_date=2026-11-01&end_date=2026-11-03&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,wind_speed_10m,shortwave_radiation,et0_fao_evapotranspiration&timezone=Europe%2FRome&wind_speed_unit=ms' },
  { regione: 'Open-Meteo', nome: 'Storico: ultimo giorno disponibile', url: 'https://archive-api.open-meteo.com/v1/archive?latitude=45.44&longitude=10.99&start_date=2026-11-20&end_date=2026-12-03&daily=temperature_2m_max&timezone=Europe%2FRome' },
  { regione: 'Open-Meteo', nome: 'Ricerca comuni', url: 'https://geocoding-api.open-meteo.com/v1/search?name=Vignola&count=5&language=it&countryCode=IT' },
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
            if (j.dataset_id && j.metas) {
              const m = j.metas.default ?? {};
              out.push(`- **Titolo:** ${m.title}`, `- **Licenza:** ${m.license}`, `- **Modificato:** ${m.modified}`, `- **Allegati:** ${(j.attachments ?? []).length}`, '', blocco(testoPagina(String(m.description ?? '')).slice(0, 4000), 80, 4000));
              for (const a of j.attachments ?? []) out.push(`- ${a.id} · ${a.title ?? ''} · ${a.mimetype ?? ''} · ${a.url ?? ''}`);
              continue;
            }
            if (Array.isArray(j.attachments) || (Array.isArray(j.results) && j.results[0]?.href)) {
              const lista = j.attachments ?? j.results;
              out.push(`Allegati: ${lista.length}`, blocco(JSON.stringify(lista.slice(0, 40), null, 1), 200, 12000));
              for (const a of lista.slice(0, 3)) {
                const u = a.href ?? a.url ?? a.links?.[0]?.href; if (!u) continue;
                const c = await prendi(String(u).startsWith('http') ? u : 'https://dati.arpae.it' + u, 3000);
                out.push(`Anteprima ${u}: HTTP ${c.status} · ${c.tipo} · ${c.byte} byte`, blocco(/zip|octet/.test(c.tipo) ? '(binario)' : c.testo, 20));
              }
              continue;
            }
            if (j.results?.[0]?.dataset_id) {
              out.push(`Dataset trovati: ${j.total_count}`, '', '| id | titolo | licenza | modificato | record |', '|---|---|---|---|---|');
              for (const d of j.results) { const m = d.metas?.default ?? {}; out.push(`| ${d.dataset_id} | ${String(m.title ?? '').replace(/\|/g, '/')} | ${m.license ?? ''} | ${String(m.modified ?? m.data_processed ?? '').slice(0, 10)} | ${m.records_count ?? ''} |`); }
              continue;
            }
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
  writeFileSync('verifica/rapporto-5.md', out.join('\n') + '\n');
  console.log(out.join('\n'));
}
main();

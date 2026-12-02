import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { BASE, leggiIndice, leggiPaginaStazione } from '../scripts/scrape.ts';

const html = (f: string) => readFileSync(`test/fixtures/${f}`, 'utf8');

test('indice 2026: 38 stazioni, codici presi dagli href', () => {
  const s = leggiIndice(html('meteo_2026.html'), BASE + 'meteo_2026.html');
  expect(s.length).toBe(38);
  const by = Object.fromEntries(s.map((x) => [x.codice, x]));
  expect(by.gromola.comune).toMatch(/Capaccio|Gromola/);
  expect(by.fontenovella.provincia).toBe('AV');
  expect(by.pignataro2).toBeDefined();
  expect(by.falciano).toMatchObject({ provincia: 'CE', lat: 41.14042, alt: 89 });
  expect(by.falciano.url).toBe(BASE + 'dati_2026/falciano_2026.html');
  // il marker della mappa usa "san-lorenzo-maggiore", la tabella "san_lorenzo": una sola stazione
  expect(s.filter((x) => /lorenzo/.test(x.codice)).length).toBe(1);
  expect(s.every((x) => ['AV', 'BN', 'CE', 'NA', 'SA'].includes(x.provincia))).toBe(true);
});

test('pagina stazione: coordinate, strumenti e 47 file settimanali', () => {
  const p = leggiPaginaStazione(html('falciano_2026.html'), BASE + 'dati_2026/falciano_2026.html');
  expect(p.lat).toBe(41.14042);
  expect(p.lon).toBe(13.9617867);
  expect(p.strumenti).toContain('Pluviometro');
  expect(p.files.length).toBe(47);
  expect(p.files[0]).toMatchObject({ settimana: 47, periodo: '16-22 novembre', disponibile: true, url: BASE + 'dati_2026/dati/Falciano_del_Massico-47.xlsx' });
});

test('Barano: settimane "non disponibile" riconosciute', () => {
  const p = leggiPaginaStazione(html('barano_2026.html'), BASE + 'dati_2026/barano_2026.html');
  const no = p.files.filter((f) => !f.disponibile).map((f) => f.settimana);
  expect(no).toEqual([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test('pagina 2025: file in sottocartelle mensili', () => {
  const p = leggiPaginaStazione(html('falciano_2025.html'), BASE + 'dati_2025/falciano_2025.html');
  expect(p.files.length).toBe(52);
  expect(p.files[0].url).toBe(BASE + 'dati_2025/12_2025/Falciano_del_Massico-04.xlsx');
});

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { leggiXlsx, dataISO } from '../scripts/parser.ts';
import { riconosci } from '../scripts/params.ts';

const leggi = (f: string) => leggiXlsx(readFileSync(`test/fixtures/${f}`));
const valore = (r: ReturnType<typeof leggi>, data: string, key: string, stat: string) =>
  r.righe.find((x) => x.data === data && x.key === key && x.stat === stat)?.valore;

describe('file reali della rete agrometeo', () => {
  test('Falciano 2026 (formato "Stazione - Parametro - Min/Max/Grezzo (unità)")', () => {
    const r = leggi('falciano_2026_47.xlsx');
    expect(r.giorni).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22']);
    expect(valore(r, '2026-11-16', 't_aria', 'min')).toBe(13.8);
    expect(valore(r, '2026-11-16', 't_aria', 'max')).toBe(20.6);
    expect(valore(r, '2026-11-16', 't_aria', 'val')).toBe(16.9);
    expect(valore(r, '2026-11-16', 'bagnatura', 'val')).toBe(518.6);
    const keys = new Set(r.colonne.map((c) => c.key));
    expect([...keys].sort()).toEqual(['bagnatura', 'pioggia', 't_aria', 'ur', 'vento_dir', 'vento_raffica', 'vento_vel']);
    expect(r.colonne.find((c) => c.key === 'vento_dir')?.unita).toBe('°N');
    expect(r.avvisi).toEqual([]);
  });

  test('Falciano 2025: ordine Grezzo/Min/Max diverso, letto dalle intestazioni', () => {
    const r = leggi('falciano_2025_52.xlsx');
    expect(valore(r, '2025-12-22', 't_aria', 'val')).toBe(13.7);
    expect(valore(r, '2025-12-22', 't_aria', 'min')).toBe(11);
    expect(valore(r, '2025-12-22', 't_aria', 'max')).toBe(17.9);
  });

  test('Pignataro Maggiore PESSL: due righe di intestazione e ET0 solo nella seconda', () => {
    const r = leggi('pignataro2_pessl_2026_47.xlsx');
    expect(r.giorni.length).toBe(7);
    expect(valore(r, '2026-11-16', 't_aria', 'val')).toBe(15.85);
    expect(valore(r, '2026-11-16', 't_aria', 'max')).toBe(20.39);
    expect(valore(r, '2026-11-16', 't_aria', 'min')).toBe(12.24);
    expect(valore(r, '2026-11-17', 'et0', 'val')).toBe(0.6);
    expect(valore(r, '2026-11-16', 'et0', 'val')).toBeUndefined(); // cella vuota
    expect(valore(r, '2026-11-16', 'vento_raffica', 'max')).toBe(9.6);
    expect(valore(r, '2026-11-16', 'bagnatura', 'val')).toBe(640);
    for (const k of ['rugiada', 'radiazione', 'vpd', 'deltat', 'pannello', 'batteria']) expect(r.colonne.some((c) => c.key === k)).toBe(true);
  });

  test('Pignataro Maggiore (rete principale): suolo e umidità del suolo', () => {
    const r = leggi('pignataro_2026_47.xlsx');
    expect(valore(r, '2026-11-16', 't_suolo', 'val')).toBe(16.5);
    expect(valore(r, '2026-11-16', 'ur_suolo', 'val')).toBe(26.3);
    expect(r.colonne.find((c) => c.key === 'ur_suolo')?.unita).toBe('%VWC');
  });

  test('Gromola: cella vuota (T min 18/11) non diventa zero', () => {
    const r = leggi('gromola_2026_47.xlsx');
    expect(valore(r, '2026-11-18', 't_aria', 'min')).toBeUndefined();
    expect(valore(r, '2026-11-18', 't_aria', 'max')).toBe(21.5);
  });

  test('Montella: radiazione solare', () => {
    const r = leggi('montella_2026_30.xlsx');
    expect(valore(r, '2026-07-20', 'radiazione', 'val')).toBe(307.5);
    expect(valore(r, '2026-07-20', 't_aria', 'max')).toBe(35.1);
  });

  test('2020: "GIORNO" e statistiche "(MED MAX CALC)"', () => {
    const r = leggi('falciano_2020_01.xlsx');
    expect(r.giorni[0]).toBe('2019-12-30');
    expect(valore(r, '2019-12-30', 't_aria', 'max')).toBe(13.3);
    expect(valore(r, '2019-12-30', 't_aria', 'min')).toBe(3.9);
    expect(valore(r, '2019-12-30', 't_aria', 'val')).toBe(7.6);
  });

  test('2015: date testuali e codifica rovinata ("Umidit‡", "?C")', () => {
    const r = leggi('acerra_2015.xlsx');
    expect(r.giorni[0]).toBe('2015-12-21');
    expect(valore(r, '2015-12-21', 't_aria', 'min')).toBe(0.3);
    expect(valore(r, '2015-12-21', 'ur', 'val')).toBe(90);
    expect(r.colonne.find((c) => c.key === 't_aria')?.unita).toBe('°C');
  });
});

describe('riconoscimento parametri', () => {
  test.each([
    ['Temperatura aria HC [°C]', 't_aria'],
    ['Umidità relativa HC [%]', 'ur'],
    ['Umidit‡ aria', 'ur'],
    ['Millimetri di pioggia', 'pioggia'],
    ['Velocità massima vento [m/s]', 'vento_raffica'],
    ['Raffica vento AX', 'vento_raffica'],
    ['VEL Grezzo', 'vento_vel'],
    ['Umidità terreno', 'ur_suolo'],
    ['ET0 [mm]', 'et0'],
  ])('%s → %s', (nome, key) => expect(riconosci(nome).key).toBe(key));

  test('colonna sconosciuta: salvata con chiave x_', () => expect(riconosci('Sensore misterioso [V]').key).toBe('x_sensore_misterioso'));
});

test('date', () => {
  expect(dataISO(46342)).toBe('2026-11-16');
  expect(dataISO('2026-11-16 00:00:00')).toBe('2026-11-16');
  expect(dataISO('21/12/2015          ')).toBe('2015-12-21');
  expect(dataISO('')).toBeNull();
});

test('nomi di colonna PESSL in inglese e varianti italiane', () => {
  const k = (n: string) => riconosci(n).key;
  expect(k('HC Air temperature')).toBe('t_aria');
  expect(k('HC Relative humidity')).toBe('ur');
  expect(k('Precipitation')).toBe('pioggia');
  expect(k('Leaf Wetness')).toBe('bagnatura');
  expect(k('Wind speed max')).toBe('vento_raffica');
  expect(k('Wind speed')).toBe('vento_vel');
  expect(k('Umidità')).toBe('ur');
  expect(k('Umidità del terreno')).toBe('ur_suolo');
  expect(k('Velocità vento max')).toBe('vento_raffica');
});

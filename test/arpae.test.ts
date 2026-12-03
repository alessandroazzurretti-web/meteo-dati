import { describe, expect, it } from 'vitest';
import { accumula, chiudi, giornoLocale, leggiRiga, slug } from '../scripts/arpae.ts';

const riga = (date: string, K: number, extra = '') => `{"version": "0.1", "network": "agrmet", "ident": null, "lon": 1182495, "lat": 4491940, "date": "${date}", "data": [{"vars": {"B01019": {"v": "Copparo"}, "B01194": {"v": "agrmet"}, "B05001": {"v": 44.9194}, "B06001": {"v": 11.82495}, "B07030": {"v": 1.0}}}, {"timerange": [1, 0, 900], "level": [1, null, null, null], "vars": {"B13011": {"v": 0.2}}}, {"timerange": [0, 0, 900], "level": [103, 2000, null, null], "vars": {"B12101": {"v": ${K}}, "B13003": {"v": 95}}}, {"timerange": [3, 0, 900], "level": [103, 2000, null, null], "vars": {"B12101": {"v": ${K - 0.5}}, "B13003": {"v": 93}}}, {"timerange": [2, 0, 900], "level": [103, 2000, null, null], "vars": {"B12101": {"v": ${K + 0.5}}, "B13003": {"v": 97}}}${extra}]}`;

describe('Arpae DB-All.e', () => {
  it('legge temperatura (da kelvin), umidità e pioggia a 15 minuti', () => {
    const r = leggiRiga(riga('2026-10-01T00:15:00Z', 286.15))!;
    expect(r).toMatchObject({ nome: 'Copparo', lat: 44.9194, lon: 11.82495, alt: 1, T: 13, Tmin: 12.5, Tmax: 13.5, ur: 95, urMin: 93, urMax: 97, pioggia: 0.2 });
  });
  it('ignora le altre reti senza leggerle', () => {
    expect(leggiRiga('{"network": "simnpr", "data": []}')).toBeNull();
  });
  it('ignora i valori orari e giornalieri (solo 15 minuti)', () => {
    const r = leggiRiga(riga('2026-10-01T01:00:00Z', 286.15, ', {"timerange": [1, 0, 86400], "level": [1, null, null, null], "vars": {"B13011": {"v": 9.9}}}'))!;
    expect(r.pioggia).toBe(0.2);
  });
  it('giorno civile italiano, con il valore delle 00:00 al giorno prima', () => {
    expect(giornoLocale('2026-10-31T23:15:00Z')).toBe('2026-11-01'); // 00:15 ora solare
    expect(giornoLocale('2026-10-31T23:00:00Z')).toBe('2026-10-31'); // 00:00: chiude il giorno prima
    expect(giornoLocale('2026-07-01T21:45:00Z')).toBe('2026-07-01'); // 23:45 ora legale
    expect(giornoLocale('2026-07-01T22:00:00Z')).toBe('2026-07-01'); // 00:00 del 2 luglio
    expect(giornoLocale('2026-07-01T22:15:00Z')).toBe('2026-07-02');
  });
  it('un giorno completo dà media, minima, massima e totale; incompleto niente', () => {
    const a = { n: 0, sT: 0, nT: 0, tmin: Infinity, tmax: -Infinity, sU: 0, nU: 0, umin: Infinity, umax: -Infinity, p: 0, nP: 0 };
    for (let i = 0; i < 96; i++) accumula(a, { stazione: 'x', nome: '', lat: 0, lon: 0, utc: '', T: i < 48 ? 5 : 15, Tmin: i < 48 ? 4 : 14, Tmax: i < 48 ? 6 : 16, ur: 80, pioggia: 0.1 });
    expect(chiudi(a)).toEqual({ 't_aria.val': 10, 't_aria.min': 4, 't_aria.max': 16, 'ur.val': 80, 'ur.min': 80, 'ur.max': 80, 'pioggia.val': 9.6 });
    const b = { ...a, nT: 50, nU: 50, nP: 50 };
    expect(chiudi(b)).toEqual({});
  });
  it('codici stazione', () => {
    expect(slug("S. Nicolo'")).toBe('er-s-nicolo');
    expect(slug('Castel San Pietro Arpa')).toBe('er-castel-san-pietro-arpa');
  });
});

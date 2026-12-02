// Tabella di mappatura: nome originale della colonna → parametro standard.
// I file della rete agrometeo campana sono GIORNALIERI: per ogni parametro ci sono
// fino a tre statistiche del giorno (min, max e "valore" = media o totale giornaliero).

export type Aggregazione = 'media' | 'somma' | 'max' | 'min' | 'circolare';
export type Stat = 'val' | 'min' | 'max';

export interface ParamDef {
  key: string;
  label: string;      // etichetta italiana
  unit: string;
  icon: string;
  agg: Aggregazione;  // come aggregare più giorni (settimana, mese)
  group: string;      // gruppo per i grafici impilati (unità compatibili)
  match: RegExp;      // riconoscimento del nome originale (già normalizzato, minuscolo, senza accenti)
}

export const PARAMS: ParamDef[] = [
  { key: 't_aria', label: 'Temperatura aria', unit: '°C', icon: '🌡', agg: 'media', group: 'temp', match: /temperatura aria|temp(\.|eratura)? ?aria|^ta$|air temperature/ },
  { key: 't_suolo', label: 'Temperatura suolo', unit: '°C', icon: '🌱', agg: 'media', group: 'temp', match: /temperatura (terreno|suolo)/ },
  { key: 'rugiada', label: 'Punto di rugiada', unit: '°C', icon: '🌫', agg: 'media', group: 'temp', match: /punto di rugiada|dew ?point/ },
  { key: 'deltat', label: 'Delta T', unit: '°C', icon: 'Δ', agg: 'media', group: 'deltat', match: /^delta ?t\b/ },
  { key: 'ur', label: 'Umidità relativa', unit: '%', icon: '💧', agg: 'media', group: 'perc', match: /umidit\S* (aria|relativa)|^ur\b|^umidit\S*( \(%\))?$|relative humidity/ },
  { key: 'ur_suolo', label: 'Umidità suolo', unit: '%VWC', icon: '🪴', agg: 'media', group: 'suolo', match: /umidit\S* (del )?(terreno|suolo)/ },
  { key: 'pioggia', label: 'Pioggia', unit: 'mm', icon: '🌧', agg: 'somma', group: 'mm', match: /precipitazion|pluviometro|pioggia|precipitation/ },
  { key: 'et0', label: 'Evapotraspirazione ET0', unit: 'mm', icon: '🌾', agg: 'somma', group: 'mm', match: /^et0\b|evapotraspiraz|\bet0\b/ },
  { key: 'bagnatura', label: 'Bagnatura fogliare', unit: 'min', icon: '🍃', agg: 'somma', group: 'bagn', match: /bagnatura|leaf wetness/ },
  { key: 'vento_vel', label: 'Velocità vento', unit: 'm/s', icon: '💨', agg: 'media', group: 'vento', match: /velocit\S* (del )?vento(?! max)|^vento$|^vel\b|wind speed(?! max)/ },
  { key: 'vento_raffica', label: 'Raffica vento', unit: 'm/s', icon: '🌬', agg: 'max', group: 'vento', match: /raffica|raffiche|velocit\S* massima vento|velocit\S* (del )?vento max|wind speed max|wind gust/ },
  { key: 'vento_dir', label: 'Direzione vento', unit: '°N', icon: '🧭', agg: 'circolare', group: 'dir', match: /direzione (del )?vento|wind dir/ },
  { key: 'radiazione', label: 'Radiazione solare', unit: 'W/m²', icon: '☀️', agg: 'media', group: 'rad', match: /radiazione|solar radiation/ },
  { key: 'pressione', label: 'Pressione', unit: 'hPa', icon: '⏲', agg: 'media', group: 'press', match: /pressione/ },
  { key: 'vpd', label: 'Deficit pressione vapore', unit: 'kPa', icon: '🫧', agg: 'media', group: 'vpd', match: /^vpd\b|deficit/ },
  { key: 'pannello', label: 'Pannello solare', unit: 'mV', icon: '🔋', agg: 'media', group: 'tecnico', match: /pannello solare|solar panel/ },
  { key: 'batteria', label: 'Batteria', unit: 'mV', icon: '🔋', agg: 'media', group: 'tecnico', match: /batteria|battery/ },
];

export const PARAM_BY_KEY: Record<string, ParamDef> = Object.fromEntries(PARAMS.map((p) => [p.key, p]));

/** Toglie accenti e caratteri rovinati da codifiche sbagliate (es. "Umidit‡", "?C"). */
export function normalizza(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7e°²]/g, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Restituisce il parametro standard per un nome originale, oppure una chiave "x_<slug>". */
export function riconosci(nome: string): { key: string; def?: ParamDef } {
  const n = normalizza(nome);
  for (const p of PARAMS) if (p.match.test(n)) return { key: p.key, def: p };
  const slug = n.replace(/\[.*?\]|\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  return { key: 'x_' + (slug || 'colonna') };
}

/** Definizione da mostrare anche per i parametri non riconosciuti. */
export function defOf(key: string, nomeOriginale?: string, unit?: string): ParamDef {
  return (
    PARAM_BY_KEY[key] ?? {
      key,
      label: nomeOriginale ?? key.replace(/^x_/, '').replace(/_/g, ' '),
      unit: unit ?? '',
      icon: '•',
      agg: 'media',
      group: 'x_' + key,
      match: /$^/,
    }
  );
}

export function statLabel(s: Stat, agg: Aggregazione): string {
  if (s === 'min') return 'min';
  if (s === 'max') return 'max';
  return agg === 'somma' ? 'totale' : 'media';
}

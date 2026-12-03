# meteo-dati

Archivio automatico dei dati delle stazioni agrometeorologiche della **Regione Campania**
(<https://agricoltura.regione.campania.it/meteo/agrometeo.htm>), convertiti in CSV.
Lo usa l'app *Meteo Campania*, che legge solo da qui.

## Come si aggiorna

La GitHub Action `.github/workflows/aggiorna.yml` gira ogni giorno (06:23 UTC) e:

1. legge l'indice dell'anno e le pagine delle stazioni;
2. scarica gli zip mensili (solo quelli nuovi; l'ultimo viene ricontrollato) e i file settimanali non coperti;
3. riconosce colonne e unità dei file xlsx, unisce per giorno e scrive i CSV;
4. fa commit solo se qualcosa è cambiato.

Avvio manuale: **Actions → Aggiorna dati → Run workflow**, con il campo `anni` (es. `2020-2026`) per ricostruire lo storico.

In locale: `npm ci && npm test && node scripts/aggiorna.ts --anni 2025-2026`.

## Formato

```
data/
  manifest.json      elenco dei file con sha1, byte, giorni, primo/ultimo giorno, colonne
  stazioni.json      codice, comune, provincia, coordinate, strumenti, parametri, anni, attiva
  parametri.json     etichetta, unità, icona e aggregazione di ogni parametro
  errori.json        file del sito non scaricabili o non abbinati
  registro.json      file già letti (evita di riscaricarli)
  giorni/<codice>/<anno>.csv
```

CSV: una riga per giorno, colonne `parametro.stat` dove `stat` è `val` (media o totale), `min`, `max`.
Esempio: `data,t_aria.val,t_aria.min,t_aria.max,ur.val,…,pioggia.val,bagnatura.val`.
Unità: °C, %, mm, minuti (bagnatura), m/s, W/m², hPa. Valori vuoti = dato mancante.

## Emilia-Romagna

`scripts/arpae.ts` legge i file mensili dei dati osservati di Arpae-SIMC
(`dati-simc.arpae.it/opendata/osservati/meteo/storico/AAAA-MM.json.gz`, formato DB-All.e, un valore ogni 15 minuti,
licenza CC BY 4.0), tiene solo la rete agrometeorologica (`agrmet`, 34 stazioni) e scrive i CSV giornalieri
in `data/giorni/er-<nome>/` con l'elenco in `data/stazioni-er.json`. `aggiorna.ts` li unisce a `stazioni.json` e al manifest.
Ogni giorno si rielaborano solo i mesi ripubblicati (stato in `data/arpae-stato.json`); `--da AAAA-MM` rielabora da un mese.
Il giorno è quello civile italiano e si scrive solo con almeno 80 quarti d'ora validi.

## Confronto con i dati di modello

`scripts/confronto-modello.ts` confronta le stazioni della Campania con l'archivio storico Open-Meteo negli stessi punti
(rapporto in `verifica/confronto-modello.md`, dati in `data/confronto-modello.json`).

## Note

- Dal 2020 la Regione pubblica un file per stazione; prima un file per parametro (non importato).
- Una stazione che cambia codice tra gli anni viene ricondotta al codice attuale tramite il comune.
- Dati: Regione Campania, rete agrometeorologica regionale. Verifica le condizioni d'uso sul sito della Regione.

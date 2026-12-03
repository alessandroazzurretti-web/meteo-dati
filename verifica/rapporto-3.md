# Verifica portali open data regionali

Eseguita il 2026-12-03T09:25:05.350Z da GitHub Actions.


## Emilia-Romagna

### Catalogo: meteo
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22meteo%22)&limit=40

HTTP 200 · application/json; charset=utf-8 · 212992 byte (troncato) · 953 ms
```
{"total_count": 36, "results": [{"visibility": "domain", "fields": [], "dataset_id": "clima-precipitazioni-estive-1991-2015-ed2017", "dataset_uid": "da_jkocd0", "has_records": false, "features": [], "attachments": [], "alternative_exports": [], "data_visible": true, "metas": {"default": {"title": "Clima \u2013 precipitazioni estive 1991-2015 ed. 2017", "title_en": "Clima \u2013 precipitazioni estive 1991-2015 ed. 2017", "title_it": "Clima \u2013 precipitazioni estive 1991-2015 ed. 2017", "description": "Media sul periodo 1991-2015 della cumulata estiva delle precipitazioni giornaliere (mm)\n\n<hr>\n<h2>Dati e risorse</h2>\n<table border=\"0\" cellpadding=\"8\" cellspacing=\"10\" width=\"100%\">\n<tbody>\n<tr>\n<td align=\"center\" width=\"50\">\n<img alt=\"ZIP File\" height=\"32\" src=\"https://apps.arpae.it/libs/fontawesome-pro-5/svgs/light/external-link.svg\" width=\"32\"/>\n</td>\n<td align=\"center\" bgcolor=\"#0066cc\" width=\"100\">\n<a href=\"https://servizi-gis.arpae.it/geovistasl/documenti/dwn/CLIMA/Prec_Seasonal_JJA_Mean_Sum_9115_E32.zip\" target=\"_blank\"><font color=\"white\"><b>Download</b></font></a>\n</td>\n<td>\n<b>Precipitazioni stagionali estive - Clima</b><br>Media sul periodo 1991-2015 della cumulata estiva delle precipitazioni giornaliere (mm)\n            </td>\n</tr>\n<tr>\n<td align=\"center\" width=\"50\">\n<img alt=\"Web Link\" height=\"32\" src=\"https://apps.arpae.it/libs/fontawesome-pro-5/svgs/light/external-link.svg\" width=\"32\"/>\n</td>\n<td align=\"center\" bgcolor=\"#0066cc\" width=\"100\">\n<a href=\"https://www.arpae.it/it/dati-e-report/dati-ambientali/il-portale-cartografico-di-arpae\" target=\"_blank\"><font color=\"white\"><b>Link</b></font></a>\n</td>\n<td>\n<b>Geoportale Arpae ER</b><br>Portale cartografico di Arpae Emilia-Romagna\n            </td>\n</tr>\n<tr>\n<td align=\"center\" width=\"50\">\n<img alt=\"Map Service\" height=\"32\" src=\"https://apps.arpae.it/libs/fontawesome-pro-5/svgs/light/external-link.svg\" width=\"32\"/>\n</td>\n<td align=\"center\" bgcolor=\"#0066cc\" width=\"100\">\n<a href=\"https://servizi-gis.arpae.it/server/rest/services/Geoportal/CLIMAatlante2017/MapServer\" target=\"_blank\"><font color=\"white\"><b>Link</b></font></a>\n</td>\n<td>\n<b>ArcGIS Map Service CLIMAatlante2017</b><br>Servizio cartografico con dati climatici\n            </td>\n</tr>\n</tbody>\n</table>", "description_en": "Media sul periodo 1991-2015 della cumulata estiva delle precipitazioni giornaliere (mm)\n\n<hr>\
```

### Catalogo: agrometeo
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22agrometeo%22)&limit=20

HTTP 200 · application/json; charset=utf-8 · 40920 byte · 467 ms
Dataset trovati: 2

| id | titolo | licenza | modificato | record |
|---|---|---|---|---|
| meteo-dati-osservati-recenti | Meteo – dati osservati recenti | CC BY 4.0 | 2026-08-07 | 0 |
| clima-erg5-dati-meteo-orari-giornalieri-dal-2001 | Clima – ERG5 dati meteo orari e giornalieri dal 2001 | CC BY 4.0 | 2022-06-28 | 0 |

### Catalogo: stazioni
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22stazioni%22)&limit=20

HTTP 200 · application/json; charset=utf-8 · 212992 byte (troncato) · 705 ms
```
{"total_count": 19, "results": [{"visibility": "domain", "fields": [{"name": "codice_regionale_stazione", "description": null, "annotations": {}, "label": "\ufeff\ufeffCODICE_REGIONALE_STAZIONE", "type": "text", "label_en": "\ufeff\ufeffCODICE_REGIONALE_STAZIONE", "label_it": "\ufeff\ufeffCODICE_REGIONALE_STAZIONE", "description_en": null, "description_it": null}, {"name": "codice_eu_stazione", "description": null, "annotations": {}, "label": "CODICE_EU_STAZIONE", "type": "text", "label_en": "CODICE_EU_STAZIONE", "label_it": "CODICE_EU_STAZIONE", "description_en": null, "description_it": null}, {"name": "data", "description": null, "annotations": {}, "label": "DATA", "type": "date", "label_en": "DATA", "label_it": "DATA", "description_en": null, "description_it": null}, {"name": "anno", "description": "Anno di riferimento relativo al dato", "annotations": {"timeserie_precision": "year"}, "label": "Anno", "type": "date", "label_en": "Anno", "label_it": "Anno", "description_en": "Anno di riferimento relativo al dato", "description_it": "Anno di riferimento relativo al dato"}, {"name": "parametro", "description": null, "annotations": {}, "label": "PARAMETRO", "type": "text", "label_en": "PARAMETRO", "label_it": "PARAMETRO", "description_en": null, "description_it": null}, {"name": "valore_testo", "description": null, "annotations": {}, "label": "VALORE_TESTO", "type": "text", "label_en": "VALORE_TESTO", "label_it": "VALORE_TESTO", "description_en": null, "description_it": null}, {"name": "valore_numerico", "description": null, "annotations": {}, "label": "VALORE_NUMERICO", "type": "double", "label_en": "VALORE_NUMERICO", "label_it": "VALORE_NUMERICO", "description_en": null, "description_it": null}, {"name": "simbolo_soglia", "description": null, "annotations": {}, "label": "SIMBOLO_SOGLIA", "type": "text", "label_en": "SIMBOLO_SOGLIA", "label_it": "SIMBOLO_SOGLIA", "description_en": null, "description_it": null}, {"name": "unita_misura", "description": null, "annotations": {}, "label": "UNITA_MISURA", "type": "text", "label_en": "UNITA_MISURA", "label_it": "UNITA_MISURA", "description_en": null, "description_it": null}], "dataset_id": "acqua-fiumi-monitoraggio-2010-2019", "dataset_uid": "da_kt2xwh", "has_records": true, "features": ["timeserie", "analyze"], "attachments": [], "alternative_exports": [], "data_visible": true, "metas": {"default": {"title": "Acqua \u2013 Monitoraggio Fiumi 2010-2019", "title_en": "Acqua \u2013 Monitoraggio Fiumi 2010-2019", "ti
```

### Catalogo: ERG5
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22erg5%22)&limit=20

HTTP 200 · application/json; charset=utf-8 · 122853 byte · 216 ms
Dataset trovati: 7

| id | titolo | licenza | modificato | record |
|---|---|---|---|---|
| clima-indicatori-mite-siccita | Clima – indicatori MITE siccità | CC BY 4.0 | 2025-05-29 | 48 |
| clima-dati-meteoclimatici-comunali | Clima – dati meteo-climatici comunali | Creative Commons Attribution | 2022-09-02 | 0 |
| clima-indicatori-mite-precipitazioni-intense | Clima – indicatori MITE precipitazioni intense | CC BY 4.0 | 2025-05-29 | 48 |
| clima-erg5-dati-meteo-orari-giornalieri-dal-2001 | Clima – ERG5 dati meteo orari e giornalieri dal 2001 | CC BY 4.0 | 2022-06-28 | 0 |
| clima-eraclito61-dati-climatici-dal-1961 | Clima – Eraclito61 dati climatici dal 1961 | CC BY 4.0 | 2022-06-28 | 0 |
| clima-eraclito91-dati-climatici-dal-1991 | Clima – Eraclito91 dati climatici dal 1991 | Creative Commons Attribution | 2023-08-28 | 0 |
| clima-indicatori-mite-ondate-calore | Clima – indicatori MITE ondate di calore | CC BY 4.0 | 2025-05-29 | 48 |

### Dext3r (pagina)
https://simc.arpae.it/dext3r/

HTTP 200 · text/html; charset=UTF-8 · 12288 byte · 497 ms
```
dext3r DEXT3R beta! info_outline Guida Selezione periodo date prefissate Ultimi 2 giorni Ultima settimana Ultimo mese Ultimo anno o selezionare/perfezionare il periodo per cui estrarre i dati di seguito da a Selezione variabili Selezionare un metodo di ricerca delle variabili è possibile mixare i metodi per categoria lista completa Selezione stazioni Le stazioni sono mostrate in funzione delle variabili e degli estremi del periodo indicati. Saranno visualizzate le stazioni che hanno misurato almeno una variabile nel periodo. per bacino per provincia per rete su mappa lista completa Variabili selezionate nessuna Stazioni selezionate nessuna CSV XLS PDF send Estrai i dati Made by SI@SIMC@ARPAE using Materialize , debra, meteozen, arkimet Benvenuti in Dext3r Dext3r è la webapp di estrazione dati di Arpae Simc. Per potere procedere è necessario fornire un indirizzo di posta valido e avere letto, compreso e accettato le note legali leggibili nella guida Indirizzo di posta elettronica A tale indirizzo saranno recapitati i dati, si invita quindi ad assicurarsi che l'indirizzo sia inserito correttamente , in caso contrario sarà impossibile recuperare i dati per i quali si sta richiedendo l'estrazione. immettere un indirizzo valido per procedere cliccare su "procedi" implica l'accettazione delle note legali e della modalità d'uso del servizio Procedi Login utente esperto @dext3r Username Password Se non hai la password Se sei capitato in questa pagina per errore, o se non conosci le credenziali, puoi comunque usare DEXT3R nella versione senza login. Vai alla versione libera Ok Modal Header Ok Cerca un comune in Emilia-Romagna Reset mappa Torna
```
Link a file:
- https://fonts.googleapis.com/icon?family=Material+Icons

### Guida open data meteo-clima
https://www.arpae.it/it/temi-ambientali/clima/dati-e-indicatori/open-data-meteo-clima

HTTP 200 · text/html;charset=utf-8 · 32990 byte · 500 ms
```
Open data meteo-climatici — Arpae Emilia-Romagna Vai al Contenuto Vai alla navigazione del sito Italiano English Arpae Emilia-Romagna agenzia prevenzione ambiente energia Cerca nel sito SEARCH Toggle navigation chiudi Arpae Attività e servizi Il territorio Temi ambientali Dati e report Documenti Tu sei qui: Home Temi ambientali Clima Dati e indicatori Open data meteo-clima Clima Sezioni Dati e indicatori Previsioni e proiezioni Rapporti e documenti Progetti Scopri di più Chi siamo Cosa fa Arpae Open data meteo-climatici Arpae fornisce diverse tipologie di prodotti meteo-climatici, che si differenziano per caratteristiche e possibilità di utilizzo (vedi elenco). https://www.arpae.it/it/temi-ambientali/clima/dati-e-indicatori/open-data-meteo-clima https://www.arpae.it/@@site-logo/nuovo_logo.svg Open data meteo-climatici Arpae fornisce diverse tipologie di prodotti meteo-climatici, che si differenziano per caratteristiche e possibilità di utilizzo (vedi elenco). Per individuare il prodotto adatto alle proprie necessità è possibile seguire la scelta guidata che, con una serie di domande mirate, indirizza l’utente al prodotto adeguato. Per approfondimenti è disponibile una mappa concettuale che evidenzia la relazione tra tutti i prodotti meteo-climatici, e la guida completa agli open data che contiene informazioni dettagliate di tipo teorico e pratico. I dataset sono disponibile sul portale Open data Informazioni Pagina Date Pubblicato il 4/3/2024 — Modificato il 22/10/2026 ultima modifica 2026-10-22T19:30:44+01:00 Dati e indicatori per il clima Grafici climatici regionali Atlante climatico Tabelle climatologiche Open data meteo-clima Open data: dataset Indicatori climatici regionali Indicatori climatici nazionali Archivio climatico centro Nord Italia Monitoraggio regionale della siccità Iscrizione sul registro stampa periodica del tribunale di Bologna n. 8586 del 12/05/2022. Direttore responsabile: Stefano Folli RECAPITI DIREZIONE GENERALE Via Po, 5 – 40139 Bologna centralino: 051 6223811 P.IVA 04290860370 Cerca persone e strutture URP Contatta l'Agenzia Sedi e contatti in regione Scrivici via PEC Pronto intervento ambientale TRASPARENZA Amministrazione Trasparente Prevenzione della corruzione Accesso civico SEGUICI SUI SOCIAL Twitter You Tube LinkedIn Instagram Contatta l'Agenzia Informazioni sul sito e crediti Note legali e copyright Trattamento dei dati personali Cookies policy Accessibilità
```
Link a file:
- https://arpae.opendatasoft.com/explore/?refines=themes:Clima

# Verifica portali open data regionali

Eseguita il 2026-12-03T09:21:18.819Z da GitHub Actions.


## Emilia-Romagna

### Catalogo meteo
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22meteo%22)&limit=30&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license

HTTP 400 · application/json · 153 byte · 581 ms
```
{
 "error_code": "ODSQLError",
 "message": "ODSQL query is malformed: Unknown field: metas.default.title. Clause(s) containing the error(s): select."
}
```

### Catalogo agrometeo
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22agrometeo%22)&limit=20&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license

HTTP 400 · application/json · 153 byte · 441 ms
```
{
 "error_code": "ODSQLError",
 "message": "ODSQL query is malformed: Unknown field: metas.default.title. Clause(s) containing the error(s): select."
}
```

### Catalogo stazioni
https://dati.arpae.it/api/explore/v2.1/catalog/datasets?where=search(%22stazioni%22)&limit=20&select=dataset_id,metas.default.title,metas.default.modified,metas.default.license

HTTP 400 · application/json · 153 byte · 138 ms
```
{
 "error_code": "ODSQLError",
 "message": "ODSQL query is malformed: Unknown field: metas.default.title. Clause(s) containing the error(s): select."
}
```

## Alto Adige

### Sensori stazione 86900MS
https://geoservices.buergernetz.bz.it/services/meteo/v1/sensors?station_code=86900MS

HTTP 200 · application/json;charset=utf-8 · 1107 byte · 1145 ms
Elementi: 6
```
[
 {
  "SCODE": "86900MS",
  "TYPE": "LT",
  "DESC_D": "Lufttemperatur",
  "DESC_I": "Temperatura dell´aria",
  "DESC_L": "Temperatura dl’aria",
  "UNIT": "°C",
  "DATE": "2026-12-03T10:10:00CET",
  "VALUE": -1.9
 },
 {
  "SCODE": "86900MS",
  "TYPE": "N",
  "DESC_D": "Niederschlag",
  "DESC_I": "Precipitazioni",
  "DESC_L": "plueia",
  "UNIT": "mm",
  "DATE": "2026-12-03T10:10:00CET",
  "VALUE": 0
 },
 {
  "SCODE": "86900MS",
  "TYPE": "LF",
  "DESC_D": "relative Luftfeuchte",
  "DESC_I": "Umidità relativa",
  "DESC_L": "Tume relatif",
  "UNIT": "%",
  "DATE": "2026-12-03T10:10:00CET",
  "VALUE": 86.5
 }
]
```

### Serie temperatura nov 2025
https://geoservices.buergernetz.bz.it/services/meteo/v1/timeseries?station_code=86900MS&sensor_code=LT&date_from=20251101&date_to=20251102

HTTP 200 · application/json;charset=utf-8 · 7397 byte · 128 ms
Elementi: 145
```
[
 {
  "DATE": "2025-11-02T00:00:00CET",
  "VALUE": 13.3
 },
 {
  "DATE": "2025-11-01T23:50:00CET",
  "VALUE": 13.2
 },
 {
  "DATE": "2025-11-01T23:40:00CET",
  "VALUE": 13.2
 }
]
```

### Serie temperatura giu 2023
https://geoservices.buergernetz.bz.it/services/meteo/v1/timeseries?station_code=86900MS&sensor_code=LT&date_from=20230601&date_to=20230602

HTTP 200 · application/json;charset=utf-8 · 7542 byte · 130 ms
Elementi: 145
```
[
 {
  "DATE": "2023-06-02T00:00:00CEST",
  "VALUE": 18.6
 },
 {
  "DATE": "2023-06-01T23:50:00CEST",
  "VALUE": 19.1
 },
 {
  "DATE": "2023-06-01T23:40:00CEST",
  "VALUE": 19.8
 }
]
```

### Stazioni (numero)
https://geoservices.buergernetz.bz.it/services/meteo/v1/stations?output_format=JSON

HTTP 200 · application/json;charset=utf-8 · 95015 byte · 4136 ms
Elementi: 231
```
[
 {
  "type": "Feature",
  "geometry": {
   "type": "Point",
   "coordinates": [
    669803.015637213,
    5123442.043259705
   ]
  },
  "properties": {
   "SCODE": "89940PG",
   "NAME_D": "ETSCH BEI SALURN",
   "NAME_I": "ADIGE A SALORNO",
   "NAME_L": "ETSCH BEI SALURN",
   "NAME_E": "ETSCH BEI SALURN",
   "ALT": 205.57,
   "LONG": 11.20262,
   "LAT": 46.243333
  }
 },
 {
  "type": "Feature",
  "geometry": {
   "type": "Point",
   "coordinates": [
    626295.144330621,
    5164467.604860652
   ]
  },
  "properties": {
   "SCODE": "08155PG",
   "NAME_D": "ETSCH BEI EYRS",
   "NAME_I": "ADIGE A ORIS",
   "NAME_L": "ETSCH BEI EYRS",
   "NAME_E": "ETSCH BEI EYRS",
   "ALT": 873.99,
   "LONG": 10.64963,
   "LAT": 46.621876
  }
 },
 {
  "type": "Feature",
  "geometry": {
   "type": "Point",
   "coordinates": [
    744723.3507957777,
    5192575.7005686425
   ]
  },
  "properties": {
   "SCODE": "45200SF",
   "NAME_D": "Gsies Pfinnalm",
   "NAME_I": "Casies Malga Pfinn",
   "NAME_L": "Gsies Pfinnalm",
   "NAME_E": "Gsies Pfinnalm",
   "ALT": 2152,
   "LONG": 12.2096,
   "LAT": 46.8417
  }
```

## Lombardia

### Anagrafica sensori (campione)
https://www.dati.lombardia.it/resource/nf78-nj6b.json?$limit=3

HTTP 200 · application/json;charset=utf-8 · 1296 byte · 1105 ms
Elementi: 3
```
[
 {
  "idsensore": "11811",
  "tipologia": "Velocità Vento",
  "unit_dimisura": "m/s",
  "idstazione": "1202",
  "nomestazione": "Vercana",
  "quota": "980",
  "provincia": "CO",
  "datastart": "2012-04-02T00:00:00.000",
  "storico": "N",
  "cgb_nord": "5114303",
  "cgb_est": "525058",
  "lng": "9.32468906",
  "lat": "46.18185467",
  "location": {
   "type": "Point",
   "coordinates": [
    9.32468906,
    46.18185467
   ]
  },
  ":@computed_region_af5v_nc64": "7",
  ":@computed_region_ttgh_9sm5": "2"
 },
 {
  "idsensore": "2613",
  "tipologia": "Temperatura",
  "unit_dimisura": "°C",
  "idstazione": "212",
  "nomestazione": "Canzo",
  "quota": "1233",
  "provincia": "CO",
  "datastart": "2011-04-20T00:00:00.000",
  "storico": "N",
  "cgb_nord": "5077224",
  "cgb_est": "524701",
  "lng": "9.31813681",
  "lat": "45.84814356",
  "location": {
   "type": "Point",
   "coordinates": [
    9.31813681,
    45.84814356
   ]
  },
  ":@computed_region_af5v_nc64": "3",
  ":@computed_region_ttgh_9sm5": "2"
 },
 {
  "idsensore": "8692",
  "tipologia": "Precipitazione",
  "unit_dimisura": "mm",
  "idstazione": "866",
  "nomestazione": "Paderno Dugnano Palazzolo",
  "quota": "168",
  "provincia": "MI",
  "datastart": "2006-02-07T00:00:00.000",
  "datastop": "2014-11-24T00:00:00.000",
  "storico": "S",
```

### Anagrafica: tipi di sensore
https://www.dati.lombardia.it/resource/nf78-nj6b.json?$select=tipologia,count(*)&$group=tipologia

HTTP 200 · application/json;charset=utf-8 · 420 byte · 151 ms
Elementi: 9
```
[
 {
  "tipologia": "Altezza Neve",
  "count": "57"
 },
 {
  "tipologia": "Direzione Vento",
  "count": "155"
 },
 {
  "tipologia": "Livello Idrometrico",
  "count": "86"
 }
]
```

### Archivio temperatura dal 2021 (metadati)
https://www.dati.lombardia.it/api/views/w9wd-u6jh.json

HTTP 200 · 162 ms
- **Nome:** Temperatura dal 2021
- **Licenza:** Creative Commons 1.0 Universal (Public Domain Dedication)
- **Righe aggiornate:** 2026-03-06T20:50:13.000Z
- **Descrizione:** Temperatura dell'aria (in °C) rilevata dai termometri della rete di monitoraggio Idro-nivo-meteorologica di ARPA Lombardia dal 1 gennaio 2021. La disposizione dei sensori e delle stazioni e la data di inizio e fine delle serie si possono trovare nel file di anagrafica: https://www.dati.lombardia.it/Ambiente/Stazioni-Meteorologiche/nf78-nj6b/data. Per ulteriori informazioni contattare ARPA Lombardia - Servizio IdroNivoMeteoClima (dati.idrometeo@arpalombardia.it).

NB: l’orario del dato è "ora solare" e si riferisce alla fine dell'intervallo di misura.
- **Colonne:** idsensore (text), data (calendar_date), valore (number), stato (text)

### Archivio temperatura dal 2021 (campione)
https://www.dati.lombardia.it/resource/w9wd-u6jh.json?$limit=3

HTTP 200 · application/json;charset=utf-8 · 247 byte · 156 ms
Elementi: 3
```
[
 {
  "idsensore": "12",
  "data": "2022-01-14T00:20:00.000",
  "valore": "2.60",
  "stato": "VA"
 },
 {
  "idsensore": "12",
  "data": "2022-01-14T00:30:00.000",
  "valore": "2.60",
  "stato": "VA"
 },
 {
  "idsensore": "12",
  "data": "2022-01-14T00:40:00.000",
  "valore": "2.20",
  "stato": "VA"
 }
]
```

### Catalogo precipitazione/bagnatura/radiazione
https://www.dati.lombardia.it/api/catalog/v1?q=precipitazione%20dal%202021&limit=10

HTTP 200 · application/json;charset=utf-8 · 4268 byte · 114 ms
Elementi: 1
```
[
 {
  "nome": "Precipitazioni dal 2021",
  "id": "pstb-pga6",
  "aggiornato": "2026-03-06T17:54:22.000Z",
  "descr": "Dati rilevati dai pluviometri della rete di monitoraggio Idro-nivo-meteorologica di ARPA Lombardia dal 1 gennaio 2021. I dati sono pubblicati alla massima risoluzione disponibile fino a 10 minuti di p"
 }
]
```
Tutti: Precipitazioni dal 2021 [pstb-pga6] 2026-03-06T17:54:22.000Z

## Piemonte

### Pagina rete agrometeorologica (link)
https://www.regione.piemonte.it/web/temi/agricoltura/agroambiente-meteo-suoli/rete-agrometeorologica-piemonte-ram

**Errore:** ConnectTimeoutError: Connect Timeout Error (attempted address: www.regione.piemonte.it:443, timeout: 10000ms)

### Catalogo dati.piemonte.it
https://www.dati.piemonte.it/#/catalogo?search=agrometeorologia

HTTP 200 · text/html · 3420 byte · 1177 ms · finale: https://www.dati.piemonte.it/
```
Il portale degli Open Data della regione Piemonte – Dati Piemonte Siamo spiacenti, ma Open Data non funziona correttamente senza JavaScript abilitato. Per continuare è necessario abilitarlo.
```

## Toscana

### SIR home (link)
https://www.sir.toscana.it/

HTTP 200 · text/html; charset=utf-8 · 23953 byte · 1301 ms
```
SIR - SIR Competenze e attivit&agrave; Storia Atti e normativa Dove siamo News Newsletter Privacy Licenze DATI Idrometria Pluviometria Termometria Anemometria Igrometria Mareografia Nivometria Archivio storico ELABORAZIONI Criteri di validazione Report idrologici Strati GIS LSPP Modellistica Statistiche Allerta Meteo BIBLIOTECA Annali idrologici Studi e progetti Galleria Foto Dati caratteristici Rilievi storici Meno Rischio AREA RISERVATA Servizio Idrologico Regionale Portale della Direzione Difesa del Suolo e Protezione Civile --> Manutenzione straordinaria Mercoled&igrave; 16 ottobre potrebbero verificarsi disservizi a causa di un intervento straordinario sulla fornitura di energia. --> Archivio dati &Egrave; possibile ricercare e scaricare i dati della rete meteo-idrologica, mareografica, freatimetrica regionale in archivio e in tempo reale G I dati di precipitazione estrema possono essere scaricati in un unico file per l'intera rete pluviometrica Report idrologici Periodicamente il Servizio Idrologico regionale pubblica i report pluviometrico, idrometrico e freatimetrico per l'analisi dei dati afferenti alla risorsa idrica superficiale e sotterranea. Scarica l'ultimo report di Ottobre accedendo alla sezione Report idrologici Statistiche Allerte Meteo Le statistiche relative al numero di emissioni delle allerte meteo in Regione Toscana, ai sensi delle DG 395/2015 e DG 1526/2025, sono consultabili liberamente, al seguente link allerte meteo Geoportale del Settore idrologico e geologico Accesso ai Geodata su piattaforma Web Gis Rete di monitoraggio Acque sotterranee Ricerca rapida Ricerca i dati giornalieri di Pioggia Temperatura Vento della stazione prossima al tuo comune Comune Data 2026 2025 2024 2023 2022 2021 2020 2019 2018 2017 2016 Ricerca dati di Ieri - Oggi per Regione - Province Dati estremi Centro Funzionale Previsione, monitoraggio e sorveglianza in tempo reale degli eventi e dei conseguenti effetti sul territorio www.cfr.toscana.it × Utente Password Entra con credenziali Entra con CNS / SPID / CIE Per migliorare l'esperienza di navigazione delle pagine e di fruizione dei servizi online, questo sito utilizza cookie tecnici e analitici. Per informazioni sui cookie dei siti di Regione Toscana e su come eventualmente disabilitarli, leggi la " privacy policy " o clicca qui per acconsentire all'uso dei cookie VIA L.L. ZAMENHOF 1 - 56127 PISA - servizio.idrol.geologico@regione.toscana.it - 055 438 6780
```
Link a file:
- /licenze
- /rilievi-storici
- ../supports/download/annali/estreme.csv

## Friuli VG

### Sito OSMER (link)
https://www.meteo.fvg.it/

HTTP 200 · text/html · 315 byte · 971 ms
```
Arpa FVG - Osservatorio meteorologico regionale del Friuli Venezia Giulia
```

## Calabria

### Dati storici (link e iframe)
https://www.cfd.calabria.it/index.php/dati-stazioni/dati-storici

HTTP 200 · text/html; charset=utf-8 · 18610 byte · 859 ms
```
Consultazioni banca dati storici Informativa Questo sito o gli strumenti terzi da questo utilizzati si avvalgono di cookie necessari al funzionamento ed utili alle finalità illustrate nella cookie policy. Se vuoi saperne di più o negare il consenso a tutti o ad alcuni cookie, consulta la cookie policy . Chiudendo questo banner, scorrendo questa pagina, cliccando su un link o proseguendo la navigazione in altra maniera, acconsenti all’uso dei cookie. OK Sidebar &times; Info generali ARPACAL Cos'è il Centro Funzionale DIRETTIVA - Sistema di allertamento Regionale CIRCOLARE INTEGRATIVA - Sistema di Allertamento LINEE GUIDA - Pianificazione Comunale Dichiarazione Operatività - C.F.M. Dove siamo Contatti La nostra Sala Operativa Foto gallery Link utili Dati stazioni Stazioni monitoraggio Dati tempo reale Temperature di ieri Dati storici Bacini idrografici Cartografia Modelli Animazioni meteosat Mappa radar Rilevamento fulmini Stazioni di misura Pubblicazioni Pubblicazioni CFM Archivio eventi Bollettino siccità ARPACAL - Centro Funzionale Multirischi Home Dati Stazioni Stazioni monitoraggio Dati tempo reale Temperature di ieri Dati storici Bacini idrografici Cartografia Pubblicazioni Pubblicazioni Archivio report CFM Bollettino siccità Monitoraggi Animazioni meteosat Mappa radar Rilevamento fulmini Stazioni di misura Contattaci Consultazioni banca dati storici Questa opzione non funzionerà correttamente, il tuo browser non supporta gli inline frames. Bootstrap is a front-end framework of Twitter, Inc. Code licensed under MIT License. Font Awesome font licensed under SIL OFL 1.1 . Powered by T3 Framework
```
Link a file:
- https://www.cfd.calabria.it/index.php/dati-stazioni/dati-storici
- /media/com_wrapper/js/iframe-height.min.js?2a4f8c14dca1e1831660622ff161ad9d
- /index.php/dati-storici
- /index.php/archivio-eventi
- /index.php/dati-stazioni/dati-storici
- https://github.com/twbs/bootstrap/blob/master/LICENSE

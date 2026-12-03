# Verifica portali open data regionali

Eseguita il 2026-12-03T10:49:24.422Z da GitHub Actions.


## Open-Meteo

### Storico orario (Verona, 3 giorni)
https://archive-api.open-meteo.com/v1/archive?latitude=45.44&longitude=10.99&start_date=2026-11-01&end_date=2026-11-03&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation,wind_speed_10m,shortwave_radiation,et0_fao_evapotranspiration&timezone=Europe%2FRome&wind_speed_unit=ms

HTTP 200 · application/json; charset=utf-8 · 4197 byte · 582 ms
```
{
 "latitude": 45.448154,
 "longitude": 11.003136,
 "generationtime_ms": 0.16498565673828125,
 "utc_offset_seconds": 3600,
 "timezone": "Europe/Rome",
 "timezone_abbreviation": "GMT+1",
 "elevation": 69,
 "hourly_units": {
  "time": "iso8601",
  "temperature_2m": "°C",
  "relative_humidity_2m": "%",
  "dew_point_2m": "°C",
  "precipitation": "mm",
  "wind_speed_10m": "m/s",
  "shortwave_radiation": "W/m²",
  "et0_fao_evapotranspiration": "mm"
 },
 "hourly": {
  "time": [
   "2026-11-01T00:00",
   "2026-11-01T01:00",
   "2026-11-01T02:00",
   "2026-11-01T03:00",
   "2026-11-01T04:00",
   "2026-11-01T05:00",
   "2026-11-01T06:00",
   "2026-11-01T07:00",
   "2026-11-01T08:00",
   "2026-11-01T09:00",
   "2026-11-01T10:00",
   "2026-11-01T11:00",
   "2026-11-01T12:00",
   "2026-11-01T13:00",
   "2026-11-01T14:00",
   "2026-11-01T15:00",
   "2026-11-01T16:00",
   "2026-11-01T17:00",
   "2026-11-01T18:00",
   "2026-11-01T19:00",
```

### Storico: ultimo giorno disponibile
https://archive-api.open-meteo.com/v1/archive?latitude=45.44&longitude=10.99&start_date=2026-11-20&end_date=2026-12-03&daily=temperature_2m_max&timezone=Europe%2FRome

HTTP 200 · application/json; charset=utf-8 · 530 byte · 101 ms
```
{
 "latitude": 45.448154,
 "longitude": 11.003136,
 "generationtime_ms": 0.06973743438720703,
 "utc_offset_seconds": 3600,
 "timezone": "Europe/Rome",
 "timezone_abbreviation": "GMT+1",
 "elevation": 69,
 "daily_units": {
  "time": "iso8601",
  "temperature_2m_max": "°C"
 },
 "daily": {
  "time": [
   "2026-11-20",
   "2026-11-21",
   "2026-11-22",
   "2026-11-23",
   "2026-11-24",
   "2026-11-25",
   "2026-11-26",
   "2026-11-27",
   "2026-11-28",
   "2026-11-29",
   "2026-11-30",
   "2026-12-01",
   "2026-12-02",
   "2026-12-03"
  ],
  "temperature_2m_max": [
   12.4,
   11.3,
   9.5,
   13.1,
   10.9,
   12.5,
   10.3,
   9.5,
   9.4,
   9.4,
```

### Ricerca comuni
https://geocoding-api.open-meteo.com/v1/search?name=Vignola&count=5&language=it&countryCode=IT

HTTP 200 · application/json; charset=utf-8 · 1823 byte · 408 ms
Elementi: 5
```
[
 {
  "id": 3164342,
  "name": "Vignola",
  "latitude": 44.48383,
  "longitude": 11.01096,
  "elevation": 125,
  "feature_code": "PPLA3",
  "country_code": "IT",
  "admin1_id": 3177401,
  "admin2_id": 3173330,
  "admin3_id": 6539710,
  "timezone": "Europe/Rome",
  "population": 22397,
  "country_id": 3175395,
  "country": "Italia",
  "admin1": "Emilia-Romagna",
  "admin2": "Provincia di Modena",
  "admin3": "Comune di Vignola"
 },
 {
  "id": 8950314,
  "name": "Vignola",
  "latitude": 46.08815,
  "longitude": 9.27456,
  "elevation": 297,
  "feature_code": "PPLA3",
  "country_code": "IT",
  "admin1_id": 3174618,
  "admin2_id": 3178227,
  "admin3_id": 6542533,
  "timezone": "Europe/Rome",
  "population": 521,
  "country_id": 3175395,
  "country": "Italia",
  "admin1": "Lombardia",
  "admin2": "Provincia di Como",
  "admin3": "Comune di Cremia"
 },
 {
  "id": 3164340,
  "name": "Vignola",
  "latitude": 46.04436,
  "longitude": 11.27738,
  "elevation": 984,
  "feature_code": "PPLA3",
  "country_code": "IT",
  "admin1_id": 3165244,
  "admin2_id": 3165241,
  "admin3_id": 6535952,
  "timezone": "Europe/Rome",
  "population": 20,
  "country_id": 3175395,
  "country": "Italia",
  "admin1": "Trentino-Alto Adige",
  "admin2": "Trento",
  "admin3": "Comune di Vignola-Falesina"
 }
]
```

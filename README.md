# Awqaat Card

A Lovelace card for Home Assistant that displays daily prayer times with live countdown, next prayer highlight, current time, and Hijri date. Designed to work with the [Awqaat integration](https://github.com/mullahomes2012/prayer-times-sheet-ha).

## Installation via HACS

1. In HACS → Frontend → Custom repositories
2. Add `https://github.com/mullahomes2012/awqaat-card` → Category: **Lovelace**
3. Install **Awqaat Card**
4. Refresh your browser

## Manual Installation

Copy `dist/awqaat-card.js` to your `config/www/` folder, then add this to your Lovelace resources:

```yaml
url: /local/awqaat-card.js
type: module
```

## Card Configuration

```yaml
type: custom:awqaat-card
title: Awqaat
accent_color: "#2e7d4f"
entities:
  fajr_start: sensor.my_masjid_fajr_start
  fajr_jamaat: sensor.my_masjid_fajr_jamaat
  sunrise: sensor.my_masjid_sunrise
  dhuhr_start: sensor.my_masjid_dhuhr_start
  dhuhr_jamaat: sensor.my_masjid_dhuhr_jamaat
  asr_start: sensor.my_masjid_asr_start
  asr_jamaat: sensor.my_masjid_asr_jamaat
  maghrib_start: sensor.my_masjid_maghrib_start
  maghrib_jamaat: sensor.my_masjid_maghrib_jamaat
  isha_start: sensor.my_masjid_isha_start
  isha_jamaat: sensor.my_masjid_isha_jamaat
```

## Options

| Option | Default | Description |
|--------|---------|-------------|
| `title` | `Awqaat` | Card title |
| `accent_color` | `#2e7d4f` | Theme colour |
| `entities` | required | Map of prayer key → entity ID |
| `labels` | built-in | Override any prayer label |

## Features

- Live clock with seconds
- Gregorian + Hijri date
- Next prayer banner with live countdown
- Passed prayers dimmed
- All prayers listed in chronological order
- Fully themeable accent colour

---

## Awqaat Dual Card

Shows start times and Jama'ah times side by side in a single card, with one clock and a mosque title.

```yaml
type: custom:awqaat-card-dual
title: Green Lane Masjid
accent_color: "#2e7d4f"
left_label: Start
right_label: Jama'ah
date_offset: 0
prayers:
  - key: fajr
    label: Fajr
    start: sensor.green_lane_fajr_start
    jamaat: sensor.green_lane_fajr_jamaat
  - key: sunrise
    label: Sunrise
    start: sensor.green_lane_sunrise
  - key: dhuhr
    label: Dhuhr
    start: sensor.green_lane_dhuhr_start
    jamaat: sensor.green_lane_dhuhr_jamaat
  - key: asr
    label: Asr
    start: sensor.green_lane_asr_start
    jamaat: sensor.green_lane_asr_jamaat
  - key: maghrib
    label: Maghrib
    start: sensor.green_lane_maghrib_start
    jamaat: sensor.green_lane_maghrib_jamaat
  - key: isha
    label: Isha
    start: sensor.green_lane_isha_start
    jamaat: sensor.green_lane_isha_jamaat
```

### Dual card options

| Option | Default | Description |
|--------|---------|-------------|
| `title` | `Awqaat` | Card title — use your mosque name |
| `left_label` | `Start Time` | Header for the start time column |
| `right_label` | `Jama'ah` | Header for the Jama'ah column |
| `date_offset` | `0` | Adjust the Hijri date by ±N days |
| `accent_color` | `#2e7d4f` | Theme colour |
| `prayers` | required | Array of prayer rows (key, label, start entity, jamaat entity) |

You can omit `start` or `jamaat` on any row — it will just show `—` in that column.

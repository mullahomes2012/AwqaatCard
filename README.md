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

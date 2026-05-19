# Relocate Explorer

Interactive 3D globe for exploring and comparing cities worldwide. Built with Next.js 16, MapLibre GL JS, and Tailwind CSS.

## Features

- **Interactive globe** — MapLibre GL JS v5 with globe projection. Click any city or search to load its panel.
- **Quality of life scores** — 7-dimension radar chart (Cost, Safety, Healthcare, Education, Career, Lifestyle, Infrastructure) powered by WhereNext.
- **Climate data** — Monthly temperature and rainfall charts via Open-Meteo historical archive.
- **Cost of living** — Monthly budget breakdown (groceries, rent, utilities, transport) with affordability rating.
- **Salary insights** — Median net salary vs local cost of living coverage.
- **Country info** — Currency, exchange rate, languages, public holidays, sunrise/sunset.
- **City comparison** — Side-by-side table for up to 5 cities across all dimensions.
- **City photos** — Hero images via Pexels API.
- **Dark / light mode** — Fully themed map and UI.
- **English / Spanish** — Full i18n with auto-detection by browser language or timezone.

## Data sources

| Source | Data |
|--------|------|
| [WhereNext](https://getwherenext.com) | Quality of life scores, cost of living, median salaries |
| [Open-Meteo](https://open-meteo.com) | Historical climate + current weather |
| [Nominatim / OSM](https://nominatim.org) | City search and reverse geocoding |
| [REST Countries](https://restcountries.com) | Country info (currency, languages, flag) |
| [Open Exchange Rates](https://open.er-api.com) | Live exchange rates |
| [Nager.Date](https://date.nager.at) | Public holidays |
| [Sunrise-Sunset](https://sunrise-sunset.org) | Daylight hours |
| [Pexels](https://pexels.com) | City photography |
| [OpenFreeMap](https://openfreemap.org) | Map tiles (Positron style) |

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Pexels API key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_PEXELS_API_KEY` | Yes | [Pexels API key](https://www.pexels.com/api/) for city photos |

## Stack

- **Next.js 16.2** — App Router, static export
- **MapLibre GL JS 5.24** — Globe projection map
- **Tailwind CSS 4** — Utility styling
- **TypeScript 5** — Strict types throughout
- **Lucide React** — Icons

## Deploy

Works out of the box on Vercel. Add `NEXT_PUBLIC_PEXELS_API_KEY` to your project's environment variables.

```bash
npm run build   # verify before pushing
```

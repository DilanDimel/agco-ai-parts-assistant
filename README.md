# AGCO Connected AI Parts Assistant: "The Right Part, Before the Farmer Calls"

Student consulting project for INSC 20263 (TCU, Fall 2026) by **Table Two Consulting**: Dilan Desman, Wesley Taylor and Samson Romano.

> Not affiliated with or endorsed by AGCO Corporation. Demo data is simulated unless it is marked LIVE or SOURCE. Product photos are AI-generated.

## What's here

| Page | What it does |
|---|---|
| `index.html` | Overview of the proposal and the approval rule |
| `demo.html` | Working farmer app and dealer desk. State is saved in your browser and syncs across tabs |
| `research.html` | AGCO parts business, competitors and market, with live SEC EDGAR charts |
| `business-case.html` | Interactive pilot model, costs ($1.7–3.2M) and the 12-month roadmap |
| `privacy.html` | Data map, applicable rules, security controls and AI governance |
| `tests.html` | 13 decision rule test cases, run live in the browser |
| `about.html`, `sources.html` | Team and full APA source list |

## Live data

- **SEC EDGAR** (AGCO, CIK 0000880266): `scripts/build_sec_data.py` builds `data/sec.json`. A GitHub Action refreshes it daily, because data.sec.gov does not allow browser (CORS) requests.
- **Open-Meteo** weather is fetched in the browser on the farmer app home screen. It needs no API key.

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node tests/run.js             # decision rule and pilot model tests
```

There is no build step. It is plain HTML, CSS and JS, with Chart.js vendored in `assets/js/`.

## Deploy

- **GitHub Pages:** Settings → Pages → deploy from the `main` branch, root folder.
- **Vercel (free Hobby plan):** import this repo at vercel.com/new. The framework preset is "Other" and there is no build command.

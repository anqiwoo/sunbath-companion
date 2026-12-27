# ☀️ Sunbath Companion

A cute, minimal web app that finds the best times to sunbathe over the next 7 days.

It uses real weather and air-quality data to score every daylight hour, so you can step outside at the perfect moment — without scrolling through long forecasts.

![Sunbath Companion](https://user-images.githubusercontent.com/placeholder.png)

## Features

- 🔍 **Location search** — type any city or use your current location
- 📅 **7-day forecast** — pick any day from the centered day selector
- ⏱️ **Best ~30 min** — the single highest-scoring hour for a quick sun session
- ⏳ **Widest good window** — the longest stretch of consecutive good hours
- 📊 **Expandable hourly chart** — hidden by default to keep the page compact
- 🌡️ **Both °F and °C** shown everywhere
- 🌍 **Local times** — sunrise/sunset and hourly times match the searched location’s timezone, not your browser’s
- 🧴 **Sun Score explainer** — expandable footer explains how the 0–100 score is calculated
- 📱 **One-page, cute UI** — rounded fonts, soft sunny colors, easy to glance at

## What the Sun Score means

A 0–100 rating for how nice an hour is for sunbathing. It combines:

- UV index
- Temperature
- Cloud cover
- Wind speed
- Precipitation probability
- Air quality (AQI, PM2.5, ozone)
- Sun angle / solar elevation

**Score ranges:** 90+ perfect · 75+ great · 60+ good · 35–59 fair · below 35 poor

This is guidance, not medical advice — always wear sunscreen!

## Data sources

All weather and air-quality data comes from [Open-Meteo](https://open-meteo.com), a free, high-quality global forecasting service. No API key is required.

## Getting started

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Open http://localhost:3000
```

> If you see `TypeError: _os.default.availableParallelism is not a function`, your Node.js version is too old. Upgrade to Node 20 LTS or newer.

## Build for production

```bash
npm run build
```

Static files are output to the `dist/` folder.

## Deploy to GitHub Pages (free)

1. Create a public repo on GitHub and push this code.
2. Add `.github/workflows/deploy.yml` with this workflow:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

3. In your repo settings → **Pages** → **Build and deployment**, choose **GitHub Actions**.
4. Your site will be live at `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`.

GitHub Pages is free for public repos with generous limits (~100 GB bandwidth/month). For a hobby project, that’s plenty.

## Customization

### Change the default location

Open `lib/config.ts` and edit:

```ts
export const DEFAULT_LOCATION = {
  name: "San Jose",
  admin1: "California",
  country: "United States",
  latitude: 37.3394,
  longitude: -121.895,
};
```

## License

MIT — use it, fork it, sunbathe with it.

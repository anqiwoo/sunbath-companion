# ☀️ Sunbath Companion

A friendly web app that tells you the best times to sunbathe today and tomorrow.

It combines accurate global weather and air-quality data to score every daylight hour, so you can step outside at the perfect moment.

![Sunbath Companion](https://user-images.githubusercontent.com/placeholder.png)

## Features

- 🔍 **Location search** — type any city or use your current location
- 📅 **Today + Tomorrow** tabs
- 📊 **Interactive hourly chart** — score, UV, temperature, or cloud cover
- 🌤 **Smart scoring** — considers:
  - Solar elevation (sun angle)
  - UV index
  - Cloud cover
  - Temperature
  - Wind speed
  - Precipitation probability
  - Air quality (AQI, PM2.5, ozone)
- 🏆 **Best sunbath window** highlighted at the top
- ☕ **Tip section** with Buy Me a Coffee / Ko-fi links
- 📱 **Responsive, warm, sunny UI**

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

## Build for production

```bash
npm run build
```

Static files are output to the `dist/` folder.

## Customization

### Add your own tip links

Open `lib/config.ts` and replace the placeholder URLs:

```ts
export const TIP_LINKS = {
  buyMeACoffee: "https://www.buymeacoffee.com/YOUR_USERNAME",
  koFi: "https://ko-fi.com/YOUR_USERNAME",
};
```

### Change the default location

Edit the `DEFAULT_LOCATION` object in the same file.

## H-1B / visa note

This app includes a short, general note for H-1B holders about accepting tips or donations for a personal side project. It is **not legal advice**. If you plan to collect tips, consider speaking with an immigration attorney to make sure it fits your status.

## License

MIT — use it, fork it, sunbathe with it.

import { fromZonedTime, formatInTimeZone } from "date-fns-tz";

export interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  admin4?: string;
  country?: string;
  timezone?: string;
  population?: number;
}

export interface HourlyWeather {
  time: Date;
  iso: string;
  displayTime: string;
  displayHour: string;
  hour: number;
  tempC: number;
  tempF: number;
  humidity: number;
  cloudCover: number;
  windSpeedKmh: number;
  windSpeedMph: number;
  precipitationProbability: number;
  uvIndex: number;
  directRadiation: number;
  diffuseRadiation: number;
  sunshineDuration: number;
  solarElevation: number;
  aqi?: number;
  pm25?: number;
  pm10?: number;
  ozone?: number;
  no2?: number;
  score: number;
  label: "perfect" | "great" | "good" | "fair" | "poor";
  reason: string;
}

export interface DayForecast {
  date: Date;
  isoDate: string;
  weekday: string;
  monthDay: string;
  hours: HourlyWeather[];
  bestHour: HourlyWeather | null;
  bestWindow: HourlyWeather[] | null;
  sunrise?: Date;
  sunset?: Date;
  sunriseTime?: string;
  sunsetTime?: string;
  daylightHours: number;
}

export async function searchLocations(query: string): Promise<GeoResult[]> {
  if (!query.trim()) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to search location");
  const data = await res.json();
  return (data.results || []) as GeoResult[];
}

function toF(c: number) {
  return Math.round((c * 9) / 5 + 32);
}

function toMph(kmh: number) {
  return Math.round(kmh * 0.621371);
}

// Solar elevation using a simplified algorithm (good enough for sunbathing recommendations)
function solarElevation(lat: number, lon: number, date: Date): number {
  const dayOfYear =
    Math.floor(
      (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) /
        (1000 * 60 * 60 * 24)
    ) + 1;

  const rad = Math.PI / 180;
  const fracYear = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqtime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(fracYear) -
      0.032077 * Math.sin(fracYear) -
      0.014615 * Math.cos(2 * fracYear) -
      0.040849 * Math.sin(2 * fracYear));

  const decl =
    0.006918 -
    0.399912 * Math.cos(fracYear) +
    0.070257 * Math.sin(fracYear) -
    0.006758 * Math.cos(2 * fracYear) +
    0.000907 * Math.sin(2 * fracYear) -
    0.002697 * Math.cos(3 * fracYear) +
    0.00148 * Math.sin(3 * fracYear);

  const timeOffset = eqtime + 4 * lon;
  const localSolarTime = date.getUTCHours() * 60 + date.getUTCMinutes() + timeOffset;
  const hourAngle = ((localSolarTime / 4) - 180) * rad;
  const latRad = lat * rad;

  const elevation =
    Math.asin(
      Math.sin(latRad) * Math.sin(decl) +
        Math.cos(latRad) * Math.cos(decl) * Math.cos(hourAngle)
    ) / rad;

  return Math.max(-18, elevation);
}

export async function getForecast(
  lat: number,
  lon: number
): Promise<{ days: DayForecast[]; location: GeoResult }> {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const startIso = start.toISOString().split("T")[0];
  const endIso = end.toISOString().split("T")[0];

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?` +
    `latitude=${lat}&longitude=${lon}` +
    `&start_date=${startIso}&end_date=${endIso}` +
    `&hourly=temperature_2m,relative_humidity_2m,cloud_cover,wind_speed_10m,precipitation_probability,uv_index,direct_radiation,diffuse_radiation,sunshine_duration` +
    `&daily=sunrise,sunset,daylight_duration` +
    `&timezone=auto`;

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?` +
    `latitude=${lat}&longitude=${lon}` +
    `&start_date=${startIso}&end_date=${endIso}` +
    `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,european_aqi` +
    `&timezone=auto`;

  const [weatherRes, airRes] = await Promise.all([
    fetch(weatherUrl),
    fetch(airUrl),
  ]);

  if (!weatherRes.ok) throw new Error("Weather data fetch failed");
  if (!airRes.ok) throw new Error("Air quality data fetch failed");

  const weather = await weatherRes.json();
  const air = await airRes.json();

  const w = weather.hourly;
  const a = air.hourly;
  const daily = weather.daily;

  const hours: HourlyWeather[] = [];
  const timeZone = weather.timezone as string;
  for (let i = 0; i < w.time.length; i++) {
    const time = fromZonedTime(w.time[i], timeZone);
    const displayTime = formatInTimeZone(time, timeZone, "h:mm a");
    const displayHour = formatInTimeZone(time, timeZone, "h a");
    const tempC = w.temperature_2m[i];
    const windKmh = w.wind_speed_10m[i];
    const cloud = w.cloud_cover[i];
    const precip = w.precipitation_probability[i];
    const uv = w.uv_index[i];
    const direct = w.direct_radiation[i] ?? 0;
    const diffuse = w.diffuse_radiation[i] ?? 0;
    const elevation = solarElevation(lat, lon, time);

    const scoreInfo = computeScore({
      tempC,
      windKmh,
      cloud,
      precip,
      uv,
      direct,
      diffuse,
      elevation,
      aqi: a.european_aqi?.[i],
      pm25: a.pm2_5?.[i],
      pm10: a.pm10?.[i],
      ozone: a.ozone?.[i],
      no2: a.nitrogen_dioxide?.[i],
    });

    hours.push({
      time,
      iso: w.time[i],
      displayTime,
      displayHour,
      hour: time.getHours(),
      tempC,
      tempF: toF(tempC),
      humidity: w.relative_humidity_2m[i],
      cloudCover: cloud,
      windSpeedKmh: windKmh,
      windSpeedMph: toMph(windKmh),
      precipitationProbability: precip,
      uvIndex: uv,
      directRadiation: direct,
      diffuseRadiation: diffuse,
      sunshineDuration: w.sunshine_duration[i] ?? 0,
      solarElevation: elevation,
      aqi: a.european_aqi?.[i],
      pm25: a.pm2_5?.[i],
      pm10: a.pm10?.[i],
      ozone: a.ozone?.[i],
      no2: a.nitrogen_dioxide?.[i],
      score: scoreInfo.score,
      label: scoreInfo.label,
      reason: scoreInfo.reason,
    });
  }

  const dayIdx = (d: string) => daily.time.findIndex((t: string) => t === d);

  const makeDay = (
    date: Date,
    dayHours: HourlyWeather[],
    idx: number
  ): DayForecast => {
    const sunrise =
      idx >= 0 && daily.sunrise?.[idx]
        ? fromZonedTime(daily.sunrise[idx], timeZone)
        : undefined;
    const sunset =
      idx >= 0 && daily.sunset?.[idx]
        ? fromZonedTime(daily.sunset[idx], timeZone)
        : undefined;
    const daylightSeconds =
      idx >= 0 ? daily.daylight_duration?.[idx] ?? 0 : 0;

    return {
      date,
      isoDate: date.toISOString().split("T")[0],
      weekday: formatInTimeZone(date, timeZone, "EEEE"),
      monthDay: formatInTimeZone(date, timeZone, "MMM d"),
      hours: dayHours,
      bestHour: findBestHour(dayHours),
      bestWindow: findBestWindow(dayHours),
      sunrise,
      sunset,
      sunriseTime: sunrise ? formatInTimeZone(sunrise, timeZone, "h:mm a") : undefined,
      sunsetTime: sunset ? formatInTimeZone(sunset, timeZone, "h:mm a") : undefined,
      daylightHours: daylightSeconds / 3600,
    };
  };

  const location: GeoResult = {
    id: 0,
    name: weather.timezone,
    latitude: lat,
    longitude: lon,
    timezone: weather.timezone,
  };

  const days: DayForecast[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const iso = date.toISOString().split("T")[0];
    const dayHours = hours.filter((h) => h.iso.startsWith(iso));
    const idx = dayIdx(iso);
    days.push(makeDay(date, dayHours, idx));
  }

  return { days, location };
}

interface ScoreInput {
  tempC: number;
  windKmh: number;
  cloud: number;
  precip: number;
  uv: number;
  direct: number;
  diffuse: number;
  elevation: number;
  aqi?: number;
  pm25?: number;
  pm10?: number;
  ozone?: number;
  no2?: number;
}

function computeScore(input: ScoreInput): { score: number; label: HourlyWeather["label"]; reason: string } {
  const { tempC, windKmh, cloud, precip, uv, elevation, aqi, pm25, ozone } = input;

  // Must be daytime with sun above horizon
  if (elevation <= 0) {
    return { score: 0, label: "poor", reason: "Sun is below the horizon" };
  }

  // Too early/late (low sun angle) -> poor
  if (elevation < 10) {
    return { score: 0, label: "poor", reason: "Sun is too low for effective sunbathing" };
  }

  let score = 100;
  const reasons: string[] = [];

  // Temperature: ideal 24-32°C (75-90°F)
  if (tempC < 10) {
    score -= 40;
    reasons.push("too cold");
  } else if (tempC < 18) {
    score -= 25;
    reasons.push("chilly");
  } else if (tempC < 22) {
    score -= 10;
    reasons.push("a bit cool");
  } else if (tempC > 38) {
    score -= 30;
    reasons.push("extreme heat");
  } else if (tempC > 33) {
    score -= 12;
    reasons.push("very hot");
  }

  // Cloud cover: ideal 0-25%
  if (cloud > 80) {
    score -= 35;
    reasons.push("heavy clouds");
  } else if (cloud > 50) {
    score -= 18;
    reasons.push("cloudy");
  } else if (cloud > 25) {
    score -= 6;
    reasons.push("partly cloudy");
  }

  // Wind: ideal < 12 km/h
  if (windKmh > 35) {
    score -= 25;
    reasons.push("very windy");
  } else if (windKmh > 20) {
    score -= 12;
    reasons.push("breezy");
  }

  // Precipitation chance
  if (precip > 60) {
    score -= 30;
    reasons.push("likely rain");
  } else if (precip > 30) {
    score -= 12;
    reasons.push("rain possible");
  }

  // UV index: ideal 3-6 for tanning, 7+ needs caution but still can sunbathe with limits
  if (uv < 1) {
    score -= 15;
    reasons.push("very low UV");
  } else if (uv > 10) {
    score -= 18;
    reasons.push("extreme UV — limit time");
  } else if (uv > 7) {
    score -= 6;
    reasons.push("high UV — use sunscreen");
  }

  // Solar elevation: best > 35°
  if (elevation < 20) {
    score -= 15;
    reasons.push("low sun angle");
  } else if (elevation < 30) {
    score -= 5;
  }

  // Air quality
  const effectiveAqi = aqi ?? 0;
  if (effectiveAqi > 100) {
    score -= 25;
    reasons.push("unhealthy air");
  } else if (effectiveAqi > 75) {
    score -= 12;
    reasons.push("moderate air quality");
  }

  if ((pm25 ?? 0) > 55) {
    score -= 10;
    reasons.push("high PM2.5");
  }
  if ((ozone ?? 0) > 180) {
    score -= 10;
    reasons.push("high ozone");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let label: HourlyWeather["label"];
  if (score >= 90) label = "perfect";
  else if (score >= 75) label = "great";
  else if (score >= 60) label = "good";
  else if (score >= 35) label = "fair";
  else label = "poor";

  let reason: string;
  if (reasons.length === 0) {
    reason = "Great conditions for sunbathing";
  } else if (score >= 75) {
    reason = "Good overall; note: " + reasons.slice(0, 2).join(", ");
  } else {
    reason = reasons.slice(0, 3).join("; ");
    reason = reason.charAt(0).toUpperCase() + reason.slice(1);
  }

  return { score, label, reason };
}

function findBestHour(hours: HourlyWeather[]): HourlyWeather | null {
  const daylight = hours.filter((h) => h.solarElevation > 10);
  if (daylight.length === 0) return null;
  return daylight.reduce((best, h) => (h.score > best.score ? h : best), daylight[0]);
}

function findBestWindow(hours: HourlyWeather[]): HourlyWeather[] | null {
  const goodHours = hours.filter((h) => h.score >= 70 && h.solarElevation > 10);
  if (goodHours.length === 0) return null;

  // Find longest consecutive window
  let best: HourlyWeather[] = [];
  let current: HourlyWeather[] = [];

  for (const h of goodHours) {
    if (
      current.length === 0 ||
      h.time.getTime() - current[current.length - 1].time.getTime() === 3600000
    ) {
      current.push(h);
      if (current.length > best.length) best = current;
    } else {
      current = [h];
    }
  }

  // Prefer higher average score if multiple same-length windows exist
  return best;
}

export function getScoreColor(score: number, dark = false): string {
  if (score >= 90) return dark ? "text-emerald-400" : "text-emerald-600";
  if (score >= 75) return dark ? "text-amber-400" : "text-amber-600";
  if (score >= 60) return dark ? "text-orange-400" : "text-orange-600";
  if (score >= 35) return dark ? "text-rose-400" : "text-rose-500";
  return dark ? "text-slate-400" : "text-slate-500";
}

export function getScoreBg(score: number): string {
  if (score >= 90) return "bg-emerald-500";
  if (score >= 75) return "bg-amber-400";
  if (score >= 60) return "bg-orange-400";
  if (score >= 35) return "bg-rose-400";
  return "bg-slate-300";
}

export function getLabelText(label: HourlyWeather["label"]): string {
  switch (label) {
    case "perfect":
      return "Perfect";
    case "great":
      return "Great";
    case "good":
      return "Good";
    case "fair":
      return "Fair";
    default:
      return "Poor";
  }
}

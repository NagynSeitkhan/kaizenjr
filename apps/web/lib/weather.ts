import { airWords } from "@/lib/air";

// The real weather in Astana, for the sky. From Open-Meteo, which is free and needs no key.
const ASTANA = "latitude=51.13&longitude=71.43";
export const WEATHER_URL = `https://api.open-meteo.com/v1/forecast?${ASTANA}&current=temperature_2m,weather_code,wind_speed_10m,snow_depth&timezone=Asia%2FAlmaty`;

export interface Weather {
  falls: "snow" | "rain" | null;
  much: 1 | 2 | 3;
  fog: boolean;
  clouds: 0 | 1 | 2; // none, some, all of it
  ground: boolean; // snow is lying outside
  wind: number; // km/h
  temp: number;
  air?: number | null; // see lib/air.ts. Missing in an answer kept from before
}

const LITTLE = [51, 56, 61, 66, 71, 77, 80, 85];
const LOTS = [55, 57, 65, 67, 75, 82, 86, 95, 96, 97, 99];
const SNOW = [71, 73, 75, 77, 85, 86];

/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export function readWeather(answer: any): Weather | null {
  const now = answer?.current;
  const code = now?.weather_code; // https://open-meteo.com/en/docs has the list
  if (!Number.isInteger(code) || !Number.isFinite(now.temperature_2m)) return null;
  return {
    falls: SNOW.includes(code) ? "snow" : code >= 51 ? "rain" : null,
    much: LITTLE.includes(code) ? 1 : LOTS.includes(code) ? 3 : 2,
    fog: code === 45 || code === 48,
    clouds: code <= 1 ? 0 : code === 2 ? 1 : 2,
    ground: now.snow_depth >= 0.02,
    wind: Math.max(0, Number(now.wind_speed_10m) || 0),
    temp: Math.round(now.temperature_2m) || 0, // no "-0"
  };
}

export const WINDY = 35; // km/h
export function weatherWords(w: Weather, night: boolean): string {
  const sky = w.falls
    ? { snow: ["light snow", "snowing", "heavy snow"], rain: ["light rain", "raining", "heavy rain"] }[w.falls][w.much - 1]
    : w.fog
      ? "foggy"
      : [night ? "clear" : "sunny", "a few clouds", "cloudy"][w.clouds];
  return `${String(w.temp).replace("-", "−")}°, ${sky}${w.wind >= WINDY ? " and windy" : ""}${airWords(w.air) && `, ${airWords(w.air)}`}`;
}

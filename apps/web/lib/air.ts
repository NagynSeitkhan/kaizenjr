// The air in Astana, from Open-Meteo's model of it (not a sensor on your street), on the US
// scale: up to 50 is good, over 100 isn't good for some people, over 150 for nobody.
export const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=51.13&longitude=71.43&current=us_aqi&timezone=Asia%2FAlmaty";
export const SMOG = 101; // from here on everyone wears a mask
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export const readAir = (x: any): number | null => (Number.isFinite(x?.current?.us_aqi) && x.current.us_aqi >= 0 ? Math.round(x.current.us_aqi) : null);
export const airWords = (air: number | null | undefined) => (air == null || air < SMOG ? "" : air <= 150 ? "bad air" : air <= 200 ? "very bad air" : "dangerous air");

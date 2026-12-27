import { createHash, randomBytes } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "@course-dashboard/db";
import { decrypt, encrypt } from "@course-dashboard/shared";
import type { Artist, Now, Range, Song, Top } from "@/lib/music";

// Your Spotify, only for reading: what plays now and Spotify's own top lists. The login
// is "PKCE", so there's no client secret anywhere. The tokens are encrypted in the
// database and never leave the server. Nothing you listen to is stored.
const ME = "spotify"; // in IntegrationCredential
const CLIENT = "spotifyClient"; // in Setting, not a secret
const TAG = "spotify";
const SCOPES = "user-read-currently-playing user-top-read";
const LOGIN = "https://accounts.spotify.com";
const API = "https://api.spotify.com/v1";
export const LASTS = 180; // days until Spotify wants a new login
const DAY = 24 * 60 * 60 * 1000;

export const isClient = (id: string) => /^[0-9a-z]{20,64}$/i.test(id);
export const callbackOf = (origin: string) => `${origin}/api/spotify/callback`;
const LOST = "Spotify ended the connection. Connect it again.";

// From the cache like lib/live.ts, so an open page doesn't keep the database awake. Still encrypted there.
const stored = unstable_cache(
  async () => {
    const [row, client] = await Promise.all([prisma.integrationCredential.findUnique({ where: { provider: ME } }), prisma.setting.findUnique({ where: { key: CLIENT } })]);
    return { client: client?.value ?? null, access: row?.accessTokenEnc ?? null, refresh: row?.refreshTokenEnc ?? null, until: row?.expiresAt?.getTime() ?? 0, since: row?.sessionCreatedAt?.getTime() ?? null, problem: row?.lastErrorMsg ?? null };
  },
  [TAG],
  { tags: [TAG] }
);
export async function spotifyStatus() {
  const { client, refresh, since, problem } = await stored();
  return { client, connected: !!refresh, problem, ends: refresh && since ? new Date(since + LASTS * DAY) : null };
}
export const hasSpotify = async () => !!(await stored()).refresh;

/* ---------- Connecting ---------- */
export async function startLogin(client: string, origin: string) {
  await prisma.setting.upsert({ where: { key: CLIENT }, create: { key: CLIENT, value: client }, update: { value: client } });
  revalidateTag(TAG);
  const verifier = randomBytes(48).toString("base64url");
  const state = randomBytes(16).toString("base64url");
  const query = new URLSearchParams({ client_id: client, response_type: "code", redirect_uri: callbackOf(origin), state, scope: SCOPES, code_challenge_method: "S256", code_challenge: createHash("sha256").update(verifier).digest("base64url") });
  return { url: `${LOGIN}/authorize?${query}`, cookie: `${state}.${verifier}` };
}
type Tokens = { access_token: string; refresh_token?: string; expires_in: number };
class Refused extends Error {}
async function askTokens(fields: Record<string, string>): Promise<Tokens> {
  const res = await fetch(`${LOGIN}/api/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields), cache: "no-store", signal: AbortSignal.timeout(8000) });
  const body = await res.json().catch(() => ({}));
  if (res.ok && typeof body.access_token === "string") return body;
  // Only its own short word for it, nothing that could have a token inside.
  const why = typeof body.error === "string" ? body.error.slice(0, 40) : String(res.status);
  throw res.status === 400 && why === "invalid_grant" ? new Refused(why) : new Error(`Spotify login: ${why}`);
}
export async function finishLogin(code: string, verifier: string, origin: string) {
  const client = (await prisma.setting.findUnique({ where: { key: CLIENT } }))?.value;
  if (!client) throw new Error("No client ID");
  const t = await askTokens({ grant_type: "authorization_code", code, redirect_uri: callbackOf(origin), client_id: client, code_verifier: verifier });
  if (!t.refresh_token) throw new Error("No refresh token");
  const now = new Date();
  const data = { accessTokenEnc: encrypt(t.access_token), refreshTokenEnc: encrypt(t.refresh_token), expiresAt: new Date(now.getTime() + t.expires_in * 1000), sessionCreatedAt: now, lastSuccessAt: now, lastErrorAt: null, lastErrorMsg: null };
  await prisma.integrationCredential.upsert({ where: { provider: ME }, create: { provider: ME, ...data }, update: data });
  revalidateTag(TAG);
}
export async function disconnect() {
  await prisma.integrationCredential.deleteMany({ where: { provider: ME } });
  tops.clear();
  last = null;
  revalidateTag(TAG);
}

/* ---------- Asking ---------- */
const SOON = 60 * 1000;
let renewing: Promise<string | null> | null = null; // two questions at once share one
const renew = (old: string | null) => (renewing ??= renewNow(old).finally(() => (renewing = null)));
async function renewNow(old: string | null): Promise<string | null> {
  const [row, client] = await Promise.all([prisma.integrationCredential.findUnique({ where: { provider: ME } }), prisma.setting.findUnique({ where: { key: CLIENT } })]);
  if (!row?.refreshTokenEnc || !client) return null;
  // Another request may have just done it.
  if (row.accessTokenEnc && row.accessTokenEnc !== old && row.expiresAt && row.expiresAt.getTime() > Date.now() + SOON) {
    revalidateTag(TAG);
    return decrypt(row.accessTokenEnc);
  }
  try {
    const t = await askTokens({ grant_type: "refresh_token", refresh_token: decrypt(row.refreshTokenEnc), client_id: client.value });
    await prisma.integrationCredential.update({
      where: { provider: ME },
      data: { accessTokenEnc: encrypt(t.access_token), expiresAt: new Date(Date.now() + t.expires_in * 1000), lastSuccessAt: new Date(), ...(t.refresh_token ? { refreshTokenEnc: encrypt(t.refresh_token) } : {}) },
    });
    revalidateTag(TAG);
    return t.access_token;
  } catch (err) {
    if (!(err instanceof Refused)) throw err;
    // Refused. Either two asked at the same moment and the other one has the new token, or it's really over.
    await new Promise((r) => setTimeout(r, 900));
    const later = await prisma.integrationCredential.findUnique({ where: { provider: ME } });
    if (later?.accessTokenEnc && later.refreshTokenEnc !== row.refreshTokenEnc) return decrypt(later.accessTokenEnc);
    await prisma.integrationCredential.updateMany({ where: { provider: ME, refreshTokenEnc: row.refreshTokenEnc }, data: { accessTokenEnc: null, refreshTokenEnc: null, expiresAt: null, lastErrorAt: new Date(), lastErrorMsg: LOST } });
    revalidateTag(TAG);
    return null;
  }
}

export class Pause extends Error {
  constructor(public seconds: number) {
    super("Spotify asked to wait");
  }
}
export class Off extends Error {}
export class No extends Error {}
let quietUntil = 0;
async function ask(path: string): Promise<unknown> {
  if (Date.now() < quietUntil) throw new Pause(Math.ceil((quietUntil - Date.now()) / 1000));
  const s = await stored();
  if (!s.refresh) throw new Off();
  let token = s.access && s.until > Date.now() + SOON ? decrypt(s.access) : await renew(s.access);
  for (let again = false; ; again = true) {
    if (!token) throw new Off();
    const res = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (res.status === 204) return null;
    if (res.ok) return res.json();
    if (res.status === 401 && !again) {
      token = await renew(s.access);
      continue;
    }
    if (res.status === 429) {
      const seconds = Math.min(3600, Math.max(5, Number(res.headers.get("retry-after")) || 30));
      quietUntil = Date.now() + seconds * 1000;
      throw new Pause(seconds);
    }
    if (res.status === 403) throw new No("Spotify said no. Your app there needs your own account with Premium.");
    throw new Error(`Spotify answered ${res.status}`);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const picture = (images: any): string | null => {
  const all: { url: string; width?: number }[] = (Array.isArray(images) ? images : []).filter((i) => typeof i?.url === "string" && /^(https:|data:image\/)/.test(i.url));
  return ([...all].sort((a, b) => (a.width ?? 0) - (b.width ?? 0)).find((i) => (i.width ?? 0) >= 250) ?? all[0])?.url ?? null; // big enough to look sharp
};
const link = (x: any) => (/^https:\/\/open\.spotify\.com\//.test(x?.external_urls?.spotify) ? (x.external_urls.spotify as string) : "https://open.spotify.com/");
const songOf = (x: any): Song => ({
  id: String(x.id ?? x.uri ?? x.name), name: String(x.name ?? ""), by: x.type === "episode" ? [String(x.show?.name ?? "A podcast")] : (x.artists ?? []).map((a: any) => String(a.name)),
  album: String(x.album?.name ?? ""), cover: picture(x.album?.images) ?? picture(x.images) ?? picture(x.show?.images), url: link(x), ms: Number(x.duration_ms) || 0, ...(x.type === "episode" ? { podcast: true as const } : {}),
});
const artistOf = (x: any): Artist => ({ id: String(x.id), name: String(x.name), picture: picture(x.images), url: link(x) });

let last: { at: number; now: Now } | null = null; // for a few tabs at once
export async function getNow(): Promise<Now> {
  if (last && Date.now() - last.at < 4000 && Date.now() >= last.at) return last.now;
  let now: Now;
  try {
    const x = (await ask("/me/player/currently-playing?additional_types=track,episode")) as any;
    now = !x ? { is: "quiet" } : x.currently_playing_type === "ad" ? { is: "ad" } : !x.item ? { is: "quiet" } : { is: x.is_playing ? "playing" : "paused", song: songOf(x.item), at: Number(x.progress_ms) || 0 };
  } catch (err) {
    if (err instanceof Off) return { is: "off" };
    if (err instanceof Pause) return { is: "wait", seconds: err.seconds };
    if (err instanceof No) return { is: "no", why: err.message };
    console.error("[spotify] now:", err instanceof Error ? err.message : "failed");
    return { is: "no", why: "Spotify didn’t answer. It tries again by itself." };
  }
  last = { at: Date.now(), now };
  return now;
}
// The lists change slowly, so they stay in this server's memory for an hour. Nowhere else.
const tops = new Map<Range, { at: number; since: number | null; top: Top }>();
export async function getTop(range: Range): Promise<Top> {
  const { refresh, since } = await stored();
  if (!refresh) throw new Off();
  const old = tops.get(range);
  if (old && old.since === since && Date.now() - old.at < 60 * 60 * 1000) return old.top;
  const [songs, artists] = (await Promise.all([ask(`/me/top/tracks?time_range=${range}&limit=10`), ask(`/me/top/artists?time_range=${range}&limit=5`)])) as any[];
  const top = { songs: (songs?.items ?? []).map(songOf), artists: (artists?.items ?? []).map(artistOf) };
  tops.set(range, { at: Date.now(), since, top });
  return top;
}

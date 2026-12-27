import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@course-dashboard/db";
import { formatUserDateTime as formatDate } from "@course-dashboard/shared";
import { BrutalPanel } from "@/components/Brutal";
import { LookThumb } from "@/components/LookThumb";
import { MoodleRefresh } from "@/components/MoodleRefresh";
import { Notice } from "@/components/Notice";
import { PhonePanel } from "@/components/PhonePanel";
import { Scene } from "@/components/Scene";
import { SpotifyPanel } from "@/components/SpotifyPanel";
import { SoundPanel } from "@/components/Sounds";
import { isLate, lastBackup } from "@/lib/backup";
import { LOOKS, getLook, type Look } from "@/lib/look";
import { moodleStatus } from "@/lib/moodle";
import { getPlan } from "@/lib/pet";
import { APPS, NAMES, readApps } from "@/lib/apps";
import { getPhone } from "@/lib/phone";
import { getSave } from "@/lib/saves";
import { getSleep } from "@/lib/sleep";
import { spotifyStatus } from "@/lib/spotify";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; added?: string; googleConnected?: string; googleError?: string; formError?: string; spotify?: string }>;
}) {
  const params = await searchParams;
  const [{ look, backgroundUrl, skyPicture }, google, courses, moodle, phone, plan, backup, spotify, sleep, apps] = await Promise.all([
    getLook(),
    prisma.integrationCredential.findUnique({ where: { provider: "google" } }),
    prisma.course.findMany({ orderBy: { name: "asc" } }),
    moodleStatus(),
    getPhone(),
    getPlan(),
    lastBackup(),
    spotifyStatus(),
    getSleep(),
    getSave(APPS, readApps),
  ]);
  const lastApp = apps.value.recent.at(-1);
  const googleConnected = Boolean(google?.refreshTokenEnc);
  const googleReady = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const news =
    params.saved === "backup"
    ? "Sent. Check your Telegram."
    : params.saved
    ? "Saved."
    : params.added === "background"
      ? "Picture saved."
      : params.added === "course"
        ? "Course added."
        : params.googleConnected
          ? "Google account connected."
          : null;
  const problem = params.formError ?? (params.googleError && `Google connection failed: ${params.googleError}`);

  return (
    <>
      <Scene title="Settings" sub="Looks, connections and your data." />
      {/* On its own, so React can wait for a part of this long page that comes late. */}
      <Suspense>
      <main className="wrap">
        {news && <Notice text={news} />}
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {moodle.stale && <MoodleRefresh />}

        <section className="panel looks" aria-labelledby="lookH">
          <h2 id="lookH">Look</h2>
          <form method="POST" action="/api/settings/look">
            {(Object.keys(LOOKS) as Look[]).map((name) => (
              <button key={name} name="look" value={name} aria-pressed={name === look}>
                <LookThumb look={name} />
                {LOOKS[name]}
              </button>
            ))}
          </form>
          <p className="sub">
            The sky follows the real sun, moon and weather in Astana (<a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>). You can also <a href="/fun/habit-pet.html#change">change your pet</a>, set <a href="/fun/habit-pet.html#bed">a bedtime</a>, or{" "}
            <a href="/dressing-room">dress everyone up</a>.
          </p>
          <p className="sub">Brutal is for showing off: no squad anywhere, until someone holds the header for 2 seconds.</p>
        </section>

        <BrutalPanel />
        <div className="settings">
          <SoundPanel />

          <section className="panel" aria-labelledby="picH">
            <h2 id="picH">Your picture</h2>
            <p className="sub">
              {!backgroundUrl
                ? "Use your own picture as the sky, instead of the one that comes with the look."
                : skyPicture
                  ? "It’s the sky on every page."
                  : "It’s saved, but not showing. The pages use the sky from the look you picked."}
            </p>
            {backgroundUrl && (
              <div className="row">
                <form method="POST" action="/api/settings/look">
                  <button className="btn" name="skyPicture" value={skyPicture ? "off" : "on"}>
                    {skyPicture ? "Use the normal sky" : "Use it as the sky"}
                  </button>
                </form>
                <form method="POST" action="/api/settings/background/reset">
                  <button className="btn plain">Remove picture</button>
                </form>
              </div>
            )}
            <details className="fold">
              <summary>{backgroundUrl ? "Change picture" : "Choose a picture"}</summary>
              <form method="POST" action="/api/settings/background" encType="multipart/form-data">
                <label>
                  Upload one
                  <input name="image" type="file" accept="image/*" />
                </label>
                <label>
                  Or paste its link
                  <input className="field" name="url" placeholder="https://" autoComplete="off" />
                </label>
                <div className="row">
                  <button className="btn">Save picture</button>
                </div>
              </form>
            </details>
          </section>

          <section className="panel" aria-labelledby="conH">
            <h2 id="conH">Connections</h2>
            <dl>
              <dt>Moodle</dt>
              <dd>
                {!moodle.connected
                  ? "Not connected. Add your Moodle calendar link in Vercel as MOODLE_ICS_URL."
                  : moodle.okAt
                    ? `Connected, ${moodle.count} upcoming, last checked ${formatDate(moodle.okAt)}`
                    : moodle.error
                      ? "Not working yet."
                      : "Checking for the first time..."}
                {moodle.error && <span className="wrong"> {moodle.error}</span>}
              </dd>
              <dt>Google Calendar and Sheets</dt>
              <dd>
                {googleConnected
                  ? `Connected${google?.lastSuccessAt ? `, last synced ${formatDate(google.lastSuccessAt)}` : ""}`
                  : googleReady
                    ? "Not connected. You don’t need it for Moodle."
                    : "Not set up. You don’t need it for Moodle."}
                {google?.lastErrorMsg && <span className="wrong"> Last error: {google.lastErrorMsg}</span>}
              </dd>
            </dl>
            {!googleConnected && googleReady && (
              <div className="row">
                <a className="btn" href="/api/auth/google">
                  Connect Google
                </a>
              </div>
            )}
          </section>

          <PhonePanel phone={phone} bedtime={plan.bedtime} usual={sleep.usual} app={lastApp ? `${formatDate(new Date(lastApp[0]))}. ${NAMES[lastApp[1]]} opened.` : ""} />

          <SpotifyPanel
            client={spotify.client}
            connected={spotify.connected}
            problem={spotify.problem}
            ends={spotify.ends && spotify.ends.toLocaleDateString("en-US", { timeZone: "Asia/Almaty", month: "long", day: "numeric", year: "numeric" })}
            soon={!!spotify.ends && spotify.ends.getTime() - Date.now() < 14 * 24 * 60 * 60 * 1000}
            news={params.spotify}
          />

          <section className="panel" aria-labelledby="courseH">
            <h2 id="courseH">Courses</h2>
            {courses.length > 0 && (
              <ul className="courses">
                {courses.map((c) => (
                  <li key={c.id}>
                    <b className="course" style={{ background: c.color || "currentColor" }} />
                    {c.name}
                  </li>
                ))}
              </ul>
            )}
            <details className="fold">
              <summary>Add a course</summary>
              <form method="POST" action="/api/courses">
                <label>
                  Name
                  <input className="field" name="name" placeholder="Like: CSCI 152" required autoComplete="off" />
                </label>
                <div className="two">
                  <label>
                    Code (optional)
                    <input className="field" name="code" autoComplete="off" />
                  </label>
                  <label>
                    Color
                    <input className="field" name="color" type="color" defaultValue="#7ee2a8" />
                  </label>
                </div>
                <div className="row">
                  <button className="btn">Add course</button>
                </div>
              </form>
            </details>
          </section>

          <section className="panel" aria-labelledby="dataH">
            <h2 id="dataH">Your data</h2>
            <p className="sub">Download everything in one file, or bring back something you deleted.</p>
            <p className="sub">
              {!backup
                ? "Once a week your Telegram bot also sends you a backup, without a sound."
                : isLate(backup)
                  ? `The last backup on Telegram is from ${formatDate(backup)}. There should be a newer one, so try the button.`
                  : `Your Telegram bot sends you a backup once a week, without a sound. Last one: ${formatDate(backup)}.`}
            </p>
            <div className="row">
              <a className="btn plain" href="/api/export">
                Download
              </a>
              <form method="POST" action="/api/backup">
                <button className="btn plain">Send to Telegram</button>
              </form>
              <Link className="btn plain" href="/trash">
                Trash
              </Link>
              <form method="POST" action="/api/auth/logout">
                <button className="btn plain">Log out</button>
              </form>
            </div>
          </section>
        </div>
      </main>
      </Suspense>
    </>
  );
}

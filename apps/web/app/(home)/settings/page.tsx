import Link from "next/link";
import { prisma } from "@course-dashboard/db";
import { formatUserDateTime as formatDate } from "@course-dashboard/shared";
import { MoodleRefresh } from "@/components/MoodleRefresh";
import { Notice } from "@/components/Notice";
import { PetFrame } from "@/components/PetFrame";
import { Scene } from "@/components/Scene";
import { backdrop } from "@/lib/backdrop";
import { LOOKS, getLook, type Look } from "@/lib/look";
import { moodleStatus } from "@/lib/moodle";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; added?: string; googleConnected?: string; googleError?: string; formError?: string }>;
}) {
  const params = await searchParams;
  const [{ look, backgroundUrl, skyPicture }, google, courses, moodle] = await Promise.all([
    getLook(),
    prisma.integrationCredential.findUnique({ where: { provider: "google" } }),
    prisma.course.findMany({ orderBy: { name: "asc" } }),
    moodleStatus(),
  ]);
  const googleConnected = Boolean(google?.refreshTokenEnc);
  const googleReady = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const news = params.saved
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
      <Scene />
      <main className="wrap">
        {news && <Notice text={news} />}
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {moodle.stale && <MoodleRefresh />}
        <PetFrame hidden />

        <section className="panel looks" aria-labelledby="lookH">
          <h2 id="lookH">Look</h2>
          <form method="POST" action="/api/settings/look">
            {(Object.keys(LOOKS) as Look[]).map((name) => (
              <button key={name} name="look" value={name} aria-pressed={name === look}>
                <span className="thumb" data-look={name}>
                  <svg viewBox="150 0 460 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: backdrop(name, false) }} />
                </span>
                {LOOKS[name]}
              </button>
            ))}
          </form>
          <p className="sub">It turns to night by itself from 9 PM to 6 AM.</p>
        </section>

        <div className="settings">
          <section className="panel" aria-labelledby="picH">
            <h2 id="picH">Your picture</h2>
            <p className="sub">
              {!backgroundUrl
                ? "Use your own picture as the sky on the front page. It also goes behind your notes and history."
                : skyPicture
                  ? "It’s the sky on the front page, and it’s behind your notes and history."
                  : "It’s behind your notes and history. The front page shows the look you picked."}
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
            <div className="row">
              <a className="btn plain" href="/api/export">
                Download
              </a>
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
    </>
  );
}

import { Sky } from "@/components/Scene";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; wait?: string }>;
}) {
  const params = await searchParams;
  const wait = Math.min(60, Math.round(Number(params.wait)) || 0);
  const wrong = wait > 0 ? `Too many tries. Wait ${wait} ${wait === 1 ? "minute" : "minutes"}, then try again.` : params.error ? "Wrong password" : "";
  return (
    <main className="login">
      <Sky />
      <form className="panel" method="POST" action="/api/auth/login">
        <h1>Course Dashboard</h1>
        <input className="field" type="password" name="password" aria-label="Password" placeholder="Password" autoComplete="current-password" autoFocus />
        {wrong && (
          <p className="wrong" role="alert">
            {wrong}
          </p>
        )}
        <button className="btn">Log in</button>
      </form>
    </main>
  );
}

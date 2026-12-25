import { Sky } from "@/components/Scene";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="login">
      <Sky />
      <form className="panel" method="POST" action="/api/auth/login">
        <h1>Course Dashboard</h1>
        <input className="field" type="password" name="password" aria-label="Password" placeholder="Password" autoComplete="current-password" autoFocus />
        {params.error && (
          <p className="wrong" role="alert">
            Wrong password
          </p>
        )}
        <button className="btn">Log in</button>
      </form>
    </main>
  );
}

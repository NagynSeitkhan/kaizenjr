// Runs one of the app's own actions, like /api/tasks/<id>/complete, without
// leaving the page. The actions answer by sending you to a page, so ending up
// on the login page means the login has expired.
export async function act(path: string): Promise<void> {
  const r = await fetch(path, { method: "POST" });
  if (new URL(r.url).pathname === "/login") {
    window.location.href = "/login";
    return new Promise(() => undefined); // the page is about to change, so nothing after this should run
  }
  if (!r.ok) throw new Error(String(r.status));
}

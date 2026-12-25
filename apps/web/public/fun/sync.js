/* Keeps a fun page the same on every device. The page still saves in its own
   browser first; this sends that copy to the dashboard and brings changes back.
   When two devices changed things at once, both changes are kept (see merge). */
(() => {
  "use strict";
  const isObj = x => x !== null && typeof x === "object" && !Array.isArray(x);
  /* The same data always gives the same text, whatever order it was built in. */
  const stable = x => Array.isArray(x) ? `[${x.map(stable).join()}]`
    : isObj(x) ? `{${Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + stable(x[k])).join()}}`
    : JSON.stringify(x ?? null);
  const clone = x => JSON.parse(JSON.stringify(x));
  const same = (a, b) => a === b || stable(a) === stable(b);

  /* Three-way merge. "base" is what both devices last agreed on, so anything that
     differs from it is a change someone made. If both changed the same single value,
     rules[key] decides, and without a rule this device wins. */
  function merge(base, mine, theirs, rules = {}, key = "") {
    if (same(mine, theirs) || same(theirs, base)) return mine;
    if (same(mine, base)) return theirs;
    if (mine == null || theirs == null) return mine ?? theirs; // deleted on one device, changed on the other: keep the change
    if (rules[key]) return rules[key](mine, theirs);
    if (Array.isArray(mine) && Array.isArray(theirs)) return mergeLists(Array.isArray(base) ? base : [], mine, theirs, rules);
    if (isObj(mine) && isObj(theirs)) {
      const out = {}, from = isObj(base) ? base : {};
      for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
        const v = merge(from[k], mine[k], theirs[k], rules, k);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    return mine;
  }
  function mergeLists(base, mine, theirs, rules) {
    const id = x => (isObj(x) && x.id ? "#" + x.id : stable(x)), map = l => new Map(l.map(x => [id(x), x]));
    const b = map(base), m = map(mine), t = map(theirs), out = [];
    for (const [k, x] of t) {
      if (m.has(k)) out.push(merge(b.get(k), m.get(k), x, rules));
      else if (!b.has(k) || !same(b.get(k), x)) out.push(x);
    }
    for (const [k, x] of m) if (!t.has(k) && (!b.has(k) || !same(b.get(k), x))) out.push(x);
    return out;
  }
  /* For writing: keep both texts, unless one already contains the other. */
  const bothTexts = gap => (mine, theirs) => mine.includes(theirs) ? mine : theirs.includes(mine) ? theirs : theirs + gap + mine;

  /* page = { key, version, base, blank, rules, read(), adopt(doc), keep(version, base), busy(), say(text, login), live(news) }
     A page without "say" gets a label in its corner. With "live" it also asks every few
     seconds if another device changed something. live() gets the answer and returns the
     version that's saved now. adopt() is told if this is the first look since the page opened. */
  function start(page) {
    let { version = 0, base } = page, running = false, again = false, wantPull = true, waiting = null, timer = 0, lastPull = 0, idle = Promise.resolve(), met = false;
    if (!version) base = page.blank;
    const bar = document.getElementById("toFun"), label = document.createElement("a");
    label.id = "syncState";
    label.style.cssText = "position:absolute;top:0;right:1.25rem;height:68px;display:flex;align-items:center;font-size:.95rem;font-weight:600;color:inherit";
    if (bar) bar.after(label);
    const say = page.say || ((text, login) => { label.textContent = text; if (login) label.href = "/login"; else label.removeAttribute("href"); });

    async function call(method, body) {
      const text = body && JSON.stringify(body);
      const r = await fetch(`/api/fun/${page.key}${body ? "" : `?since=${version}`}`, {
        method, body: text, headers: body ? { "Content-Type": "application/json" } : {}, cache: "no-store", redirect: "manual",
        keepalive: !!text && document.hidden && text.length < 20000
      });
      if (r.type === "opaqueredirect") throw Object.assign(Error("login"), { login: true });
      if (r.status === 413) throw Object.assign(Error("big"), { big: true });
      if (!r.ok && r.status !== 409) throw Error(String(r.status));
      return { conflict: r.status === 409, ...(await r.json()) };
    }
    /* Returns false when the person is in the middle of something, so nothing jumps under their fingers. */
    async function bringIn(remote) {
      if (remote.version === version) return true;
      if (page.busy()) { waiting = remote; say("Syncs when you finish editing"); return false; }
      waiting = null;
      const mine = page.read(), theirs = remote.version ? remote.value : undefined;
      const next = theirs === undefined ? mine : merge(base, mine, theirs, page.rules);
      version = remote.version; base = theirs ?? page.blank;
      if (same(next, mine)) await page.keep(version, base); else await page.adopt(clone(next), version, base, !met); // a copy, so later edits never change "base"
      return true;
    }
    async function round() {
      if (waiting && !(await bringIn(waiting))) return soon(1000);
      if (wantPull) { say("Syncing..."); const r = await call("GET"); wantPull = false; lastPull = Date.now(); if (!(await bringIn(r))) return soon(1000); met = true; }
      for (let i = 0; i < 5; i++) {
        const mine = page.read();
        if (same(mine, base)) return say("Synced");
        const copy = clone(mine);
        say("Syncing...");
        const r = await call("PUT", { base: version, value: copy });
        if (r.conflict) { if (!(await bringIn(r))) return soon(1000); continue; }
        version = r.version; base = copy; await page.keep(version, base);
      }
      soon(1500);
    }
    function go() {
      clearTimeout(timer);
      if (running) { again = true; return idle; }
      running = true; again = false;
      return idle = round().catch(e => {
        if (e.login) say("Log in to sync", true);
        else if (e.big) say("Too big to sync");
        else { say("Offline, saved here"); wantPull = true; if (!document.hidden) soon(30000); }
      }).finally(() => { running = false; if (again) soon(300); });
    }
    function soon(ms) { clearTimeout(timer); timer = setTimeout(go, ms); }
    const pull = () => { wantPull = true; return go(); };
    const back = () => { if (!document.hidden && Date.now() - lastPull > 3000) pull(); };
    document.addEventListener("visibilitychange", () => { if (document.hidden) go(); else back(); });
    addEventListener("focus", back); addEventListener("pageshow", back); addEventListener("online", pull);
    go();

    /* Nobody here for a while: ask less often, and after 3 hours not at all until someone's back. */
    let active = Date.now(), asking = false, next = 0;
    async function ask() {
      clearTimeout(next);
      if (!page.live || document.hidden || asking) return;
      const quiet = Date.now() - active;
      if (quiet > 3 * 36e5) return;
      let wait = quiet < 6e5 ? 4000 : 10000;
      asking = true;
      try {
        const r = await fetch("/api/live", { cache: "no-store", redirect: "manual" });
        if (r.type === "opaqueredirect") { wait = 0; pull(); } // shows "Log in to sync"
        else if (!r.ok) wait = 30000;
        else if (page.live(await r.json()) > version && !running && !waiting) { active = Date.now(); pull(); }
      } catch { wait = 30000; }
      asking = false;
      if (wait) next = setTimeout(ask, wait);
    }
    function awake() { const slept = Date.now() - active > 6e5; active = Date.now(); if (slept) ask(); }
    if (page.live) {
      next = setTimeout(ask, 3000);
      for (const e of ["pointerdown", "pointermove", "keydown"]) addEventListener(e, awake, { passive: true });
      document.addEventListener("visibilitychange", () => { active = Date.now(); ask(); });
    }
    return { changed: () => soon(1200), pull, awake };
  }
  const api = { merge, same, bothTexts, start };
  if (typeof module === "object") module.exports = api; else window.FunSync = api;
})();

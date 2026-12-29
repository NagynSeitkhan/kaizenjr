/* Small 8-bit sounds for the squad, made here instead of being downloaded. Used by the dashboard and the pet page.
   Off until you turn them on, and each device remembers its own choice. Browsers only allow sound after a click or a
   key on the page, so before that everything stays silent instead of piling up. */
window.PetSound ??= (() => {
  "use strict";
  const KEY = "pet-sounds";
  let chosen = false, ctx = null, out = null, unlocked = false, rest = 0, outside = null, playing = null;
  const isOn = () => { try { return localStorage.getItem(KEY) === "on"; } catch { return chosen; } };

  /* ---------- Building blocks. "c" is the audio context, "o" where the sound goes, "t" when it starts. ---------- */
  const hisses = new WeakMap();
  function hissOf(c) {
    if (!hisses.has(c)) { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hisses.set(c, b); }
    const s = c.createBufferSource(); s.buffer = hisses.get(c); s.loop = true; return s;
  }
  const filter = (c, type, f, q = .7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const chain = (...n) => n.reduce((a, b) => (a.connect(b), b));
  function shape(c, t, len, vol, soft = .006) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.setValueAtTime(vol, t + Math.max(soft, len * .35)); g.gain.linearRampToValueAtTime(0, t + len); return g; }
  function tone(c, o, t, f, to, len, vol, type = "square", soft) {
    const x = c.createOscillator(); x.type = type; x.frequency.setValueAtTime(f, t); if (to !== f) x.frequency.exponentialRampToValueAtTime(to, t + len);
    chain(x, filter(c, "lowpass", 3200), shape(c, t, len, vol, soft), o); x.start(t); x.stop(t + len + .02);
  }
  /* A music box: a soft note that rings out. */
  function bell(c, o, t, f, len, vol) {
    [[1, 1], [2, .22]].forEach(([k, v]) => { const x = c.createOscillator(), g = c.createGain(); x.type = k === 1 ? "triangle" : "sine"; x.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + len); g.gain.linearRampToValueAtTime(0, t + len + .05); chain(x, g, o); x.start(t); x.stop(t + len + .06); });
  }
  const note = n => 440 * 2 ** ((n - 69) / 12);

  /* ---------- The sounds, and how long each one takes ---------- */
  const SOUNDS = {
    hello: [.3, (c, o, t) => { tone(c, o, t, 523, 523, .09, .13); tone(c, o, t + .1, 784, 784, .16, .13); }],
    /* Three bites and a happy "mm". "voice" makes each girl a little higher or lower. */
    nom: [.8, (c, o, t, { voice = 0 } = {}) => {
      const k = [1, 1.14, .9, 1.28, .8, 1.42][Math.abs(voice) % 6];
      [0, .16, .32].forEach((d, i) => {
        tone(c, o, t + d, 340 * k * (1 - i * .07), 130 * k, .1, .2);
        const h = hissOf(c); chain(h, filter(c, "bandpass", 1700, 1.2), shape(c, t + d, .05, .16, .002), o); h.start(t + d); h.stop(t + d + .07);
      });
      tone(c, o, t + .52, 300 * k, 420 * k, .2, .2, "triangle", .03);
    }],
    flip: [1, (c, o, t) => {
      const h = hissOf(c), f = filter(c, "bandpass", 350, 1.1), g = c.createGain();
      f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2600, t + .42); f.frequency.exponentialRampToValueAtTime(500, t + .85);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .38); g.gain.linearRampToValueAtTime(0, t + .85);
      chain(h, f, g, o); h.start(t); h.stop(t + .9);
      tone(c, o, t + .03, 240, 760, .4, .06, "triangle", .08);
      tone(c, o, t + .88, 620, 930, .07, .09);
    }],
    party: [1.9, (c, o, t) => {
      [[0, 72, .11], [.12, 76, .11], [.24, 79, .11], [.36, 84, .28], [.68, 81, .11], [.8, 84, .12]].forEach(([d, n, l]) => tone(c, o, t + d, note(n), note(n), l, .13));
      [72, 76, 79, 88].forEach(n => tone(c, o, t + .94, note(n), note(n), .85, .055));
      [[0, 48], [.36, 52], [.68, 53], [.94, 48]].forEach(([d, n]) => tone(c, o, t + d, note(n), note(n), d === .94 ? .8 : .26, .2, "triangle"));
      [96, 100, 103, 108].forEach((n, i) => bell(c, o, t + 1 + i * .09, note(n), .5, .035));
    }],
    lullaby: [13.5, (c, o, t) => {
      const beat = .5, tune = [[0, 2, 76], [2, 1, 79], [3, 3, 74], [6, 1, 72], [7, 1, 74], [8, 1, 76], [9, 3, 67], [12, 2, 69], [14, 1, 72], [15, 2, 67], [17, 1, 64], [18, 1, 65], [19, 1, 69], [20, 1, 71], [21, 3, 72]];
      const slow = b => t + b * beat + Math.max(0, b - 17) ** 2 * .02; // gets sleepier at the end
      tune.forEach(([b, l, n]) => bell(c, o, slow(b), note(n), l * beat + .9, .17));
      [[48, 55, 64], [43, 55, 59], [45, 52, 60], [40, 52, 55], [41, 53, 57], [48, 52, 55], [43, 53, 59], [48, 55, 64]].forEach((bar, i) => bar.forEach((n, j) => bell(c, o, slow(i * 3 + j), note(n), 1.2, j ? .045 : .08)));
    }],
    /* To try them in Settings. */
    rain: [7, (c, o, t) => sky(c, o, { rain: 2 })(t + 5.5)], wind: [7, (c, o, t) => sky(c, o, { wind: true })(t + 5.5)]
  };
  /* ---------- Voice messages ---------- */
  /* Somebody talks, but only the melody of it: one small sound for every letter. High and how fast, for each of the six. */
  const VOICES = [[196, .068], [370, .05], [262, .062], [311, .06], [233, .054], [494, .046]];
  const VOWELS = { a: 850, e: 1900, i: 2500, o: 620, u: 480, y: 2200 };
  function mumble(c, o, t, { text, voice = 0 }) {
    const [base, step] = VOICES[Math.abs(voice) % 6], letters = [...text.slice(0, 160)], quick = letters.length > 90 ? .7 : 1, start = t; let color = 850;
    letters.forEach((l, i) => {
      const low = l.toLowerCase(), k = low.codePointAt(0);
      if (/[.!?…]/.test(l)) { t += .15; return; } if (!/[\p{L}\p{N}]/u.test(l)) { t += l === "," ? .1 : .035; return; }
      color = VOWELS[low] ?? color * .6 + (500 + k % 9 * 190) * .4;
      const loud = l !== low, asks = /\?/.test(text.slice(i, i + 7)), f = base * 2 ** ((k * 7 % 9 - 4) / 24) * (asks ? 1.3 : 1) * (loud ? 1.12 : 1), len = step * quick * (VOWELS[low] ? 1.35 : .95);
      const x = c.createOscillator(); x.type = "sawtooth"; x.frequency.setValueAtTime(f, t); x.frequency.linearRampToValueAtTime(f * (asks ? 1.12 : .96), t + len);
      const g = shape(c, t, len * 1.15, loud ? .5 : .36, .008); chain(x, filter(c, "bandpass", color, 2.2), g, o); chain(x, filter(c, "lowpass", base * 2.2), g); x.start(t); x.stop(t + len * 1.15 + .02);
      t += len;
    });
    return t - start;
  }
  let talking = null;
  function hushVoice() { if (!talking) return; const g = talking.gain, n = ctx.currentTime, gone = talking; talking = null; g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + .05); setTimeout(() => gone.disconnect(), 200); until = 0; later(1); }
  /* From a click, so it doesn't need the switch for the squad's sounds. */
  async function say(text, voice) {
    hushVoice(); if (!(await wake())) return 0;
    hushVoice(); const g = ctx.createGain(); g.gain.value = .8; g.connect(speakers(ctx)); talking = g;
    const len = mumble(ctx, g, ctx.currentTime + .05, { text, voice }) + .15; until = Math.max(until, ctx.currentTime + len); later(len + 1); return len;
  }
  /* What's going on outside: rain 0 to 3, and wind. Snow makes no sound. */
  function sky(c, o, { rain, wind }) {
    const all = c.createGain(), t = c.currentTime, parts = []; all.gain.setValueAtTime(0, t); all.gain.linearRampToValueAtTime(1, t + 2.5); all.connect(o);
    const go = x => { x.start(t); parts.push(x); return x; }, sway = (param, speed, by) => { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = speed; g.gain.value = by; chain(l, g); g.connect(param); go(l); };
    if (rain) { const g = c.createGain(); g.gain.value = .022 + rain * .016; chain(go(hissOf(c)), filter(c, "highpass", 700), filter(c, "lowpass", 3500 + rain * 900), g, all); sway(g.gain, .13, .006); }
    if (wind) { const f = filter(c, "bandpass", 420, 1.6), g = c.createGain(); g.gain.value = .13; chain(go(hissOf(c)), f, g, all); sway(f.frequency, .09, 170); sway(g.gain, .15, .07); }
    return at => { const n = at ?? c.currentTime; if (!at) { all.gain.cancelScheduledValues(n); all.gain.setValueAtTime(all.gain.value, n); } else all.gain.setValueAtTime(1, n); all.gain.linearRampToValueAtTime(0, n + 1.2); parts.forEach(x => x.stop(n + 1.3)); };
  }
  /* ---------- The radio in the pixel room ---------- */
  /* Four chords per song, one a bar: the bass, then the notes above it. The tune is made up while it plays, so it
     doesn't get stuck in your head after ten minutes. */
  const SONGS = [
    { name: "Homework club", bpm: 76, drums: 1, chords: [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 52, 55, 60, 64]] },
    { name: "Night bus", bpm: 64, drums: 0, chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 64], [38, 53, 57, 60, 64], [36, 52, 55, 59, 64]] },
    { name: "Candy shop", bpm: 104, drums: 2, chords: [[41, 57, 60, 64, 69], [43, 55, 59, 62, 65], [40, 55, 59, 62, 67], [45, 57, 60, 64, 67]] }
  ];
  const TUNE = [67, 69, 72, 74, 76, 79, 81, 84], dice = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
  const drum = (c, o, t, vol) => { const x = c.createOscillator(); x.frequency.setValueAtTime(130, t); x.frequency.exponentialRampToValueAtTime(45, t + .1); chain(x, shape(c, t, .16, vol, .003), o); x.start(t); x.stop(t + .2); };
  const tick = (c, o, t, len, f, vol) => { const h = hissOf(c); chain(h, filter(c, "highpass", f), shape(c, t, len, vol, .002), o); h.start(t, Math.random() * 2); h.stop(t + len + .02); };
  /* One bar of four beats. "seed" is the same for 16 bars, and then there's a new tune. */
  function bar(c, o, song, t, n, seed) {
    const beat = 60 / song.bpm, at = b => t + (Math.floor(b) + (b % 1 ? b % 1 + .08 : 0)) * beat, [low, ...up] = song.chords[n % 4], part = Math.floor(n % 16 / 4);
    tone(c, o, at(0), note(low), note(low), beat * 1.7, .16, "triangle", .02); tone(c, o, at(2.5), note(low + (n % 2 ? 7 : 12)), note(low + (n % 2 ? 7 : 12)), beat * 1.1, .11, "triangle", .02);
    [0, 1, 2, 3, 2, 1, 3, 2].forEach((k, i) => tone(c, o, at(i / 2), note(up[k]), note(up[k]), beat * .46, .022, "square", .015));
    if (song.drums && (n || part)) { drum(c, o, at(0), .24); drum(c, o, at(song.drums > 1 ? 2 : 2.5), .2); tick(c, o, at(1), .09, 1800, .05); tick(c, o, at(3), .09, 1800, .05); }
    for (let i = 0; i < (song.drums ? 8 : 0); i++) tick(c, o, at(i / 2), .03, 7000, i % 2 ? .03 : .016);
    melody(n, seed).forEach(([b, len, k]) => bell(c, o, at(b), note(TUNE[k]), Math.min(len, 4 - b) * beat + .5, .1));
  }
  /* The tune of one bar: when, how long and how high. The first four bars of a tune have none. */
  function melody(n, seed) {
    const part = Math.floor(n % 16 / 4), notes = []; if (!part) return notes;
    /* The first two bars are a question and the next two answer it, so they start the same. */
    const r = dice(seed * 7 + n % 2 + (part === 3 ? 50 : 0)), end = dice(seed * 13 + n); let where = 2 + Math.floor(r() * 4);
    for (let b = 0; b < 4;) {
      const len = [.5, 1, 1, 1.5][Math.floor(r() * 4)], q = n % 4 > 1 && b >= 2 ? end : r; where = Math.max(0, Math.min(7, where + Math.round(q() * 4 - 2)));
      if (r() > (part === 3 ? .45 : .22)) notes.push([b, len, where]);
      b += len;
    }
    return notes;
  }
  /* For the lightstick game: when every note of a song comes, in seconds from the start. */
  function score(i, seed, bars) {
    const beat = 60 / SONGS[i].bpm, notes = [];
    for (let n = 1; n < bars; n++) {
      const tune = n % 16 < 4 ? [0, 1, 2, 3].map(b => [b, 1, (n * 3 + b * 2) % 8]) : melody(n, seed + (n >> 4));
      tune.forEach(([b, , high]) => notes.push({ at: (n * 4 + Math.floor(b) + (b % 1 ? b % 1 + .08 : 0)) * beat, on: b % 1 === 0, bar: n, beat: b, high }));
    }
    return { beat, notes };
  }
  const studio = (c, end) => { const g = c.createGain(); g.gain.value = .7; chain(g, filter(c, "lowpass", 2600), end); return g; };
  let radio = null;
  const LAST = "pet-radio";
  function hush() { if (!radio) return; clearInterval(radio.timer); const { end, bus } = radio, n = ctx.currentTime; end.gain.setValueAtTime(end.gain.value, n); end.gain.linearRampToValueAtTime(0, n + .25); setTimeout(() => bus.disconnect(), 400); radio = null; }
  /* From a click: "on", "off", "next", or a game's own song by its number and seed. It has nothing to do with the switch
     for the squad's sounds. */
  async function tune(what, seed = Math.random() * 1e6 | 0) {
    const game = typeof what === "number";
    let i = radio?.i ?? 0; if (!radio) try { i = (+localStorage.getItem(LAST) || 0) % SONGS.length; } catch {}
    if (game) i = what; else if (what === "next") i = (i + 1) % SONGS.length; else if (what === "on" && radio) return;
    hush();
    if (what !== "off" && (await wake()) && !radio) {
      if (!game) try { localStorage.setItem(LAST, i); } catch {}
      const song = SONGS[i], end = speakers(ctx), bus = studio(ctx, end), first = ctx.currentTime + .12, long = 240 / song.bpm, now = { i, game, song, end, bus, first, seed, next: 0, start: performance.now() + 120 };
      const ahead = () => {
        if (ctx.state !== "running") { void ctx.resume().catch(() => {}); return; }
        now.next = Math.max(now.next, Math.ceil((ctx.currentTime - first) / long)); // after a long pause
        for (; first + now.next * long < ctx.currentTime + 7; now.next++) bar(ctx, bus, song, first + now.next * long, now.next, now.seed + (now.next >> 4));
      };
      radio = now; clearTimeout(rest); ahead(); now.timer = setInterval(ahead, 1000);
    } else if (what === "off" && ctx) later(1);
    window.dispatchEvent(new Event("pet-radio"));
  }
  const onAir = () => radio && { name: radio.song.name, game: radio.game, beat: 60 / radio.song.bpm, start: radio.start };

  const speakers = c => { const g = c.createGain(); g.gain.value = .55; chain(g, c.createDynamicsCompressor(), c.destination); return g; };

  /* ---------- Playing ---------- */
  /* A running context can keep the computer from going to sleep, so it stops when there's nothing to play. */
  function later(seconds) { clearTimeout(rest); rest = setTimeout(() => { if (playing || radio) return; ctx?.suspend(); }, seconds * 1000); }
  async function wake() {
    if (!unlocked && navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ctx = new C(); out = speakers(ctx); }
    if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]);
    return ctx.state === "running" && (unlocked = true);
  }
  let until = 0;
  async function play(name, how) {
    if (!isOn() || !(await wake()) || !isOn()) return false;
    const [len, make] = SOUNDS[name]; make(ctx, out, ctx.currentTime + .02, how);
    until = Math.max(until, ctx.currentTime + len); later(until - ctx.currentTime + 1); return true;
  }
  async function listen() {
    const want = isOn() && outside && !document.hidden ? outside : null, key = want && want.rain + "|" + want.wind;
    if ((playing?.key ?? null) === key) return;
    playing?.stop(); playing = null;
    if (want && (await wake())) { if (!playing && outside === want && isOn() && !document.hidden) playing = { key, stop: sky(ctx, out, want) }; }
    else if (ctx) later(Math.max(1.5, until - ctx.currentTime + 1));
  }
  function weather(next) { const w = next && (next.rain || next.wind) ? { rain: next.rain || 0, wind: !!next.wind } : null; if (w?.rain === outside?.rain && w?.wind === outside?.wind) return; outside = w; void listen(); }
  const tell = () => window.dispatchEvent(new Event("pet-sound"));
  /* Call this from a click. */
  function set(on) {
    chosen = on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
    if (on) void play("hello"); else { playing?.stop(); playing = null; if (out) { const g = out.gain, n = ctx.currentTime; g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + .1); out = speakers(ctx); } until = 0; later(.3); }
    void listen(); tell();
  }
  const touched = () => { if (isOn() && (!unlocked || (outside && !playing && !document.hidden))) void wake().then(ok => { if (ok) { later(1); void listen(); } }); };
  ["pointerup", "touchend", "keydown", "click"].forEach(e => window.addEventListener(e, touched, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", () => void listen());
  window.addEventListener("storage", e => { if (e.key === KEY) { void listen(); tell(); } });

  return {
    isOn, set, play, weather, tune, onAir, score, say, hushVoice, songs: SONGS.map(s => s.name),
    /* For tests: the finished sound as numbers, without playing it. */
    async render(name, how) {
      const len = name === "radio" ? 16 * 240 / SONGS[how].bpm : name === "voice" ? 14 : SOUNDS[name]?.[0] ?? 8, c = new OfflineAudioContext(1, Math.ceil((len + .6) * 44100), 44100), o = speakers(c);
      if (name === "radio") { const bus = studio(c, o); for (let n = 0; n < 16; n++) bar(c, bus, SONGS[how], .02 + n * 240 / SONGS[how].bpm, n, 5); }
      else if (name === "voice") mumble(c, o, .02, how); else if (SOUNDS[name]) SOUNDS[name][1](c, o, .02, how); else sky(c, o, how);
      return (await c.startRendering()).getChannelData(0);
    },
    state: () => ({ ctx: ctx?.state ?? "none", outside: playing?.key ?? null, radio: radio ? radio.next : 0 })
  };
})();

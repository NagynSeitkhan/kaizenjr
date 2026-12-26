"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useDash } from "@/components/Dash";
import { useBias, useFace, useMembers, type Member } from "@/components/Face";
import { COLORS } from "@/lib/chat";
import { chart, MOST_POINTS, PLAY, rankOf, readPlay, waved, type Level, type Note, type PlaySave } from "@/lib/play";
import { loadSounds, startSong, stopSong } from "@/lib/sound";
import { useSave, type Saved } from "@/lib/useSave";

// The songs of the room radio. Always the same tune in the game, so you can learn it.
const SONGS = [
  { name: "Night bus", song: 1, bars: 16, seed: 21, feel: "slow and dreamy" },
  { name: "Homework club", song: 0, bars: 19, seed: 8, feel: "easy going" },
  { name: "Candy shop", song: 2, bars: 26, seed: 33, feel: "fast and sweet" },
];
const LEVELS: { level: Level; name: string }[] = [
  { level: "chill", name: "Chill" },
  { level: "full", name: "Full song" },
];
const KEYS = ["d", "f", "j", "k"];
const LANES = ["#7fe3ff", "#ff8fd0", "#ffe08a", "#c9a7ff"];
const PERFECT = 0.055;
const GOOD = 0.12;
const TIMING = "lightstick-timing"; // this device only: how late the sound comes, in ms

interface Result {
  score: number;
  perfect: number;
  good: number;
  miss: number;
  most: number;
  late: number; // your average, in ms
}
const readTiming = () => {
  try {
    return Math.max(-250, Math.min(400, Number(localStorage.getItem(TIMING)) || 0));
  } catch {
    return 0;
  }
};

export function Lightsticks({ first }: { first: Saved<PlaySave> }) {
  const { value, change, problem } = useSave(PLAY, readPlay, first);
  const { day } = useDash();
  const [pick, setPick] = useState(0);
  const [level, setLevel] = useState<Level>("chill");
  const [game, setGame] = useState<{ start: number; notes: Note[]; length: number; beat: number } | null>(null);
  const [result, setResult] = useState<(Result & { best: number }) | null>(null);
  const [timing, setTiming] = useState(0);
  const { song, bars, seed, name } = SONGS[pick];
  const best = value.sticks[`${song}-${level}`]?.score ?? 0;

  useEffect(() => {
    setTiming(readTiming());
    void loadSounds();
    return stopSong;
  }, []);
  const time = (ms: number) => {
    const next = Math.max(-250, Math.min(400, Math.round(ms)));
    setTiming(next);
    try {
      localStorage.setItem(TIMING, String(next));
    } catch {}
  };

  const begin = async (music: boolean) => {
    const sounds = await loadSounds();
    if (!sounds) return;
    const score = sounds.score(song, seed, bars);
    const { start, heard } = await startSong(song, music, seed);
    setResult(null);
    setGame({ start: start + (heard ? timing : 0), notes: chart(score, level), beat: score.beat, length: bars * 4 * score.beat });
  };
  const end = useCallback(
    (r: Result | null) => {
      stopSong();
      setGame(null);
      if (!r) return;
      setResult({ ...r, best });
      if (r.score) void change(waved(song, level, r.score, day));
    },
    [best, change, song, level, day]
  );

  return (
    <>
      {problem && (
        <p className="problem" role="alert">
          That didn’t save. Check your internet and try again.
        </p>
      )}
      <div className="sticks">
        <Board game={game} end={end} />
        <div className="sticks-side">
          {result && !game && (
            <section className="panel" aria-labelledby="resultH">
              <h2 id="resultH">{result.miss === 0 ? "Not a single miss!" : result.score > 85_000 ? "The crowd is screaming" : "Thank you, Astana!"}</h2>
              <p className="big-score">
                {result.score.toLocaleString("en-US")} <span className="rank">{rankOf(result.score)}</span>
              </p>
              <p>{result.score > result.best ? "That’s a new best for this song!" : `Your best is ${result.best.toLocaleString("en-US")}.`}</p>
              <p className="sub">{`${result.perfect} perfect, ${result.good} good, ${result.miss} missed. ${result.most} in a row.`}</p>
              {Math.abs(result.late) >= 20 && result.perfect + result.good > 10 && (
                <p className="timing-tip">
                  {`You were ${Math.abs(result.late)} ms ${result.late > 0 ? "late" : "early"} on average. It could be the sound, like with Bluetooth. `}
                  <button className="link" onClick={() => (time(timing + result.late), setResult({ ...result, late: 0 }))}>
                    Fix the timing
                  </button>
                </p>
              )}
            </section>
          )}
          <section className="panel" aria-labelledby="songH">
            <h2 id="songH">{game ? name : "Pick a song"}</h2>
            {game ? (
              <>
                <p>Hit the notes when they reach the line: D, F, J and K, or tap the four columns.</p>
                <div className="row">
                  <button className="btn plain" onClick={() => end(null)}>
                    Stop
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="songs" role="group" aria-label="Song">
                  {SONGS.map((s, i) => (
                    <button key={s.song} aria-pressed={i === pick} onClick={() => setPick(i)}>
                      <b>{s.name}</b>
                      <span>{s.feel}</span>
                    </button>
                  ))}
                </div>
                <div className="views" role="group" aria-label="Level">
                  {LEVELS.map((l) => (
                    <button key={l.level} aria-pressed={l.level === level} onClick={() => setLevel(l.level)}>
                      {l.name}
                    </button>
                  ))}
                </div>
                <p className="sub">{best ? `Your best here: ${best.toLocaleString("en-US")}, rank ${rankOf(best)}.` : "One minute. Nobody has a score here yet."}</p>
                <div className="row">
                  <button className="btn" onClick={() => void begin(true)}>
                    Start with music
                  </button>
                  <button className="btn plain" onClick={() => void begin(false)}>
                    Start quietly
                  </button>
                </div>
                <details>
                  <summary>Timing for this device</summary>
                  <p className="sub">If you hear the music later than you see it, move this up. Bluetooth headphones often need 100 to 200.</p>
                  <div className="timing">
                    <button className="btn plain" aria-label="10 less" onClick={() => time(timing - 10)}>
                      −
                    </button>
                    <output>{`${timing} ms`}</output>
                    <button className="btn plain" aria-label="10 more" onClick={() => time(timing + 10)}>
                      +
                    </button>
                  </div>
                </details>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Fan({ member, star }: { member: Member; star: boolean }) {
  return (
    <span className={star ? "star" : undefined} style={{ "--her": COLORS[member.n % COLORS.length] } as CSSProperties}>
      {useFace(member.who)}
    </span>
  );
}

const W = 400;
const H = 480;
const LINE = 408;
const LANE = W / 4;
const FALL = 1.7; // seconds from the top to the line

function Board({ game, end }: { game: { start: number; notes: Note[]; length: number; beat: number } | null; end: (r: Result | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const members = useMembers();
  const bias = useBias();
  const hit = useRef<(lane: number) => void>(() => {});
  const over = useRef(end);
  over.current = end;

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fit = () => {
      const k = Math.min(2, devicePixelRatio || 1) * Math.max(1, c.clientWidth / W);
      c.width = Math.round(W * k);
      c.height = Math.round(H * k);
      g.setTransform(k, 0, 0, k, 0, 0);
      if (!game) draw(0);
    };
    const notes = (game?.notes ?? []).map((n) => ({ ...n, was: "" as "" | "perfect" | "good" | "miss" }));
    const flash = [0, 0, 0, 0]; // when a lane was pressed
    const sparks: { x: number; at: number; color: string }[] = [];
    const count = { perfect: 0, good: 0, miss: 0, combo: 0, most: 0 };
    const off: number[] = [];
    let word = { text: "", at: -9, color: "#fff" };
    const seconds = () => (game ? (performance.now() - game.start) / 1000 : 0);
    const points = () => {
      if (!notes.length) return 0;
      return Math.round(((count.perfect + count.good * 0.6) / notes.length) * MOST_POINTS * 0.9 + (count.most / notes.length) * MOST_POINTS * 0.1);
    };

    function stick(x: number, y: number, r: number, color: string, glow: number) {
      g.save();
      g.shadowColor = color;
      g.shadowBlur = glow;
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = "#fff";
      // A small heart in the middle.
      const s = r * 0.62;
      g.beginPath();
      g.moveTo(x, y + s * 0.8);
      g.bezierCurveTo(x - s * 1.5, y - s * 0.3, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
      g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.3, x, y + s * 0.8);
      g.fill();
      g.restore();
    }
    function draw(t: number) {
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#0b1040");
      sky.addColorStop(1, "#4a2f8f");
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      const beat = game?.beat ?? 1;
      const into = (((t / beat) % 1) + 1) % 1;
      for (let i = 0; i < 4; i++) {
        const lit = Math.max(0, 1 - (t - flash[i]) * 5) * (flash[i] ? 1 : 0);
        g.globalAlpha = 0.07 + lit * 0.3;
        g.fillStyle = LANES[i];
        g.fillRect(i * LANE + 2, 0, LANE - 4, H);
        g.globalAlpha = 1;
      }
      // One line for every beat, so it's playable without sound too.
      if (game)
        for (let b = Math.ceil(t / beat); b * beat < t + FALL; b++) {
          g.fillStyle = b % 4 ? "rgba(255,255,255,.1)" : "rgba(255,255,255,.28)";
          g.fillRect(0, LINE - ((b * beat - t) / FALL) * LINE, W, 2);
        }
      g.fillStyle = `rgba(255,255,255,${game && !calm ? 0.95 - into * 0.4 : 0.8})`;
      g.fillRect(0, LINE - 2, W, 4);
      for (let i = 0; i < 4; i++) {
        const x = i * LANE + LANE / 2;
        const down = flash[i] && t - flash[i] < 0.12;
        g.fillStyle = "#fff";
        g.fillRect(x - 6, LINE + 22, 12, 40);
        g.fillStyle = "#0b1040";
        g.lineWidth = 5;
        g.strokeStyle = LANES[i];
        g.beginPath();
        g.arc(x, LINE, down ? 25 : 28, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = LANES[i];
        g.font = "800 20px Nunito, 'Segoe UI', sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(KEYS[i].toUpperCase(), x, LINE + 1);
      }
      for (const n of notes) {
        const y = LINE - ((n.at - t) / FALL) * LINE;
        if (n.was === "perfect" || n.was === "good" || y < -30 || y > H + 30) continue;
        g.globalAlpha = n.was === "miss" ? 0.3 : 1;
        stick(n.lane * LANE + LANE / 2, y, 23, LANES[n.lane], 16);
        g.globalAlpha = 1;
      }
      for (const s of sparks) {
        const p = (t - s.at) / 0.4;
        if (p > 1) continue;
        g.globalAlpha = 1 - p;
        g.fillStyle = s.color;
        if (calm) g.fillRect(s.x - 30, LINE - 3, 60, 6);
        else for (let k = 0; k < 8; k++) g.fillRect(s.x + Math.cos((k * Math.PI) / 4) * (28 + p * 34) - 4, LINE + Math.sin((k * Math.PI) / 4) * (28 + p * 34) - 4, 8, 8);
        g.globalAlpha = 1;
      }
      if (!game) return;
      g.fillStyle = "#fff";
      g.textAlign = "right";
      g.font = "800 22px Nunito, 'Segoe UI', sans-serif";
      g.fillText(points().toLocaleString("en-US"), W - 14, 24);
      g.textAlign = "left";
      g.fillText(count.combo > 2 ? `${count.combo} in a row` : "", 14, 24);
      g.fillStyle = "rgba(255,255,255,.25)";
      g.fillRect(0, 0, W, 5);
      g.fillStyle = "#ff8fd0";
      g.fillRect(0, 0, W * Math.min(1, Math.max(0, t / game.length)), 5);
      g.textAlign = "center";
      if (t < 4 * beat) {
        g.fillStyle = "#fff";
        g.font = "900 84px Nunito, 'Segoe UI', sans-serif";
        g.fillText(String(Math.min(4, Math.max(1, Math.floor(t / beat) + 1))), W / 2, 190);
      } else if (t - word.at < 0.5) {
        g.fillStyle = word.color;
        g.font = "900 34px Nunito, 'Segoe UI', sans-serif";
        g.fillText(word.text, W / 2, 200);
      }
    }
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(c);
    if (!game) return () => watch.disconnect();

    const says = (text: string, color: string) => (word = { text, at: seconds(), color });
    hit.current = (lane) => {
      const t = seconds();
      flash[lane] = t;
      const n = notes.filter((x) => x.lane === lane && !x.was && Math.abs(x.at - t) <= GOOD).sort((a, b) => a.at - b.at)[0];
      if (!n) return;
      const late = t - n.at;
      off.push(late);
      n.was = Math.abs(late) <= PERFECT ? "perfect" : "good";
      count[n.was]++;
      count.most = Math.max(count.most, ++count.combo);
      sparks.push({ x: lane * LANE + LANE / 2, at: t, color: LANES[lane] });
      if (sparks.length > 12) sparks.shift();
      if (n.was === "perfect") says("Perfect", "#ffe08a");
      else says("Good", "#8fe8ff");
    };
    const key = (e: KeyboardEvent) => {
      const lane = KEYS.indexOf(e.key.toLowerCase());
      if (e.key === "Escape") over.current(null);
      if (lane < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      hit.current(lane);
    };
    const away = () => document.hidden && over.current(null);
    addEventListener("keydown", key);
    document.addEventListener("visibilitychange", away);

    let frame = requestAnimationFrame(function loop() {
      const t = seconds();
      for (const n of notes)
        if (!n.was && t - n.at > GOOD) {
          n.was = "miss";
          count.miss++;
          count.combo = 0;
          says("Miss", "#ff9aa8");
        }
      draw(t);
      if (t > game.length + 0.6) {
        const late = off.length ? Math.round((off.reduce((a, b) => a + b, 0) / off.length) * 1000) : 0;
        over.current({ score: points(), perfect: count.perfect, good: count.good, miss: count.miss, most: count.most, late });
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    c.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      hit.current = () => {};
      removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", away);
    };
  }, [game]);

  return (
    <div className="board" data-on={game ? "" : undefined} style={game ? ({ "--beat": `${game.beat}s` } as CSSProperties) : undefined}>
      <div className="fans" aria-hidden="true">
        {members.map((m) => (
          <Fan key={m.who} member={m} star={m.who === bias?.who} />
        ))}
      </div>
      <canvas
        ref={canvas}
        role="img"
        aria-label="Four columns with falling lightsticks"
        onPointerDown={(e) => {
          if (!game) return;
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          hit.current(Math.min(3, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 4))));
        }}
      />
    </div>
  );
}

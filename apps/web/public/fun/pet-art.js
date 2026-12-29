/* Your own pictures as the pet. Two jobs:
   PetArt.cut(file)     finds the characters in a picture and cuts each one out
   PetArt.stage(canvas) draws them and brings them to life
   PetArt.wearSvg(...)  the same outfits as SVG, for the pets that are drawings
   Used by habit-pet.html and by the pet on every dashboard page (components/ArtPet.tsx).
   The pictures themselves are saved with the person's data, never in this project. */
(() => {
  "use strict";
  const MAX_CHARACTERS = 8, WORK = 1400, SAVE = 420;

  /* ---------- Cutting ---------- */
  async function cut(file) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, WORK / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const cv = canvasOf(w, h), cx = cv.getContext("2d", { willReadFrequently: true });
    cx.imageSmoothingQuality = "high"; cx.drawImage(img, 0, 0, w, h);
    const data = cx.getImageData(0, 0, w, h), px = data.data, n = w * h;

    /* The background: see-through, or the one color that's nearly everywhere along the edges. */
    const edge = [];
    for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
    const clear = edge.filter(i => px[i * 4 + 3] < 20).length > edge.length * .5;
    const mid = c => { const v = edge.map(i => px[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const bg = [mid(0), mid(1), mid(2)];
    const far = i => px[i * 4 + 3] < 20 ? 0 : clear ? 255 : Math.hypot(px[i * 4] - bg[0], px[i * 4 + 1] - bg[1], px[i * 4 + 2] - bg[2]);
    const plain = clear || edge.filter(i => far(i) < 22).length > edge.length * .85;
    if (!plain) return { plain: false, parts: [save(cv, 0, 0, w, h)] };

    /* Pour in from the edges. The black outlines stop it, so white fur on a white page stays. */
    const out = new Uint8Array(n), stack = [];
    const pour = i => { if (!out[i] && far(i) < 9) { out[i] = 1; stack.push(i); } };
    const spread = () => { while (stack.length) { const i = stack.pop(), x = i % w; if (x) pour(i - 1); if (x < w - 1) pour(i + 1); if (i >= w) pour(i - w); if (i < n - w) pour(i + w); } };
    edge.forEach(pour); spread();
    /* Then peel off the pale shadow or glow around a sticker, but only a few pixels deep. */
    let rim = []; for (let i = 0; i < n; i++) if (!out[i] && near(i, w, n).some(j => out[j])) rim.push(i);
    for (let deep = 0; deep < Math.max(3, w * .006) && rim.length; deep++) {
      const next = [];
      for (const i of rim) {
        if (out[i]) continue;
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
        if (far(i) < 110 && Math.max(r, g, b) - Math.min(r, g, b) < 26) { out[i] = 1; next.push(...near(i, w, n).filter(j => !out[j])); }
      }
      rim = next;
    }

    /* Everything that's left, grouped into connected shapes. */
    const id = new Int32Array(n), shapes = [];
    for (let s = 0; s < n; s++) {
      if (out[s] || id[s]) continue;
      const list = [s], no = shapes.length + 1; id[s] = no;
      let x0 = w, x1 = 0, y0 = h, y1 = 0;
      for (let q = 0; q < list.length; q++) {
        const i = list[q], x = i % w, y = (i / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const j of near(i, w, n)) if (!out[j] && !id[j]) { id[j] = no; list.push(j); }
      }
      shapes.push({ no, list, x0, x1, y0, y1 });
    }
    const biggest = Math.max(0, ...shapes.map(s => s.list.length));
    const main = shapes.filter(s => s.list.length > Math.max(biggest * .12, n * .0008)).sort((a, b) => b.list.length - a.list.length).slice(0, MAX_CHARACTERS);
    if (!main.length) return { plain: true, parts: [] };
    /* Loose bits, like a butterfly or a star, stay with the character they're next to. */
    const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
    for (const s of shapes) {
      if (main.includes(s) || s.list.length < 6) continue;
      const to = main.reduce((a, b) => (gap(s, b) < gap(s, a) ? b : a));
      if (gap(s, to) < Math.max(w, h) * .03) { to.extra = [...(to.extra || []), s]; }
    }
    /* Reading order: rows first, then left to right. */
    const tall = Math.max(...main.map(s => s.y1 - s.y0));
    main.sort((a, b) => (Math.abs(a.y0 + a.y1 - b.y0 - b.y1) > tall ? a.y0 - b.y0 : a.x0 - b.x0));
    const parts = main.map(s => {
      const all = [s, ...(s.extra || [])], x0 = Math.max(0, Math.min(...all.map(a => a.x0)) - 1), y0 = Math.max(0, Math.min(...all.map(a => a.y0)) - 1);
      const pw = Math.min(w - 1, Math.max(...all.map(a => a.x1)) + 1) - x0 + 1, ph = Math.min(h - 1, Math.max(...all.map(a => a.y1)) + 1) - y0 + 1;
      const one = canvasOf(pw, ph), ox = one.getContext("2d", { willReadFrequently: true }), od = ox.createImageData(pw, ph), o = od.data;
      for (const a of all) for (const i of a.list) {
        const j = ((((i / w) | 0) - y0) * pw + (i % w) - x0) * 4;
        o[j] = px[i * 4]; o[j + 1] = px[i * 4 + 1]; o[j + 2] = px[i * 4 + 2]; o[j + 3] = px[i * 4 + 3];
        /* The rim is a mix of outline and background, so take the background back out of it. */
        if (!clear && [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1].some(q => q >= 0 && q < n && out[q])) {
          const alpha = Math.min(1, far(i) / 210);
          for (let c = 0; c < 3; c++) o[j + c] = Math.max(0, Math.min(255, (px[i * 4 + c] - bg[c] * (1 - alpha)) / Math.max(alpha, .05)));
          o[j + 3] = Math.round(alpha * 255);
        }
      }
      ox.putImageData(od, 0, 0);
      return save(one, 0, 0, pw, ph);
    });
    return { plain: true, parts };
  }
  const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  function near(i, w, n) { const x = i % w, r = []; if (x) r.push(i - 1); if (x < w - 1) r.push(i + 1); if (i >= w) r.push(i - w); if (i < n - w) r.push(i + w); return r; }

  function save(cv, x, y, w, h) {
    const k = Math.min(1, SAVE / Math.max(w, h)), one = canvasOf(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), cx = one.getContext("2d", { willReadFrequently: true });
    cx.imageSmoothingQuality = "high"; cx.drawImage(cv, x, y, w, h, 0, 0, one.width, one.height);
    const d = cx.getImageData(0, 0, one.width, one.height);
    let src = one.toDataURL("image/webp", .92);
    if (!src.startsWith("data:image/webp")) src = one.toDataURL("image/png"); // Safari can't write webp
    return { id: "a" + Math.random().toString(36).slice(2, 9), src, w: one.width, h: one.height, c: mainColor(d.data), ...findEyes(d) };
  }
  /* The strongest color, for the trail behind it when it flies. */
  function mainColor(p, none = "#f2a7c8") {
    const bins = new Map();
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 200) continue;
      const hi = Math.max(p[i], p[i + 1], p[i + 2]), lo = Math.min(p[i], p[i + 1], p[i + 2]);
      if (hi < 90 || (hi - lo) / hi < .35) continue;
      const key = (p[i] >> 5) * 64 + (p[i + 1] >> 5) * 8 + (p[i + 2] >> 5), b = bins.get(key) || [0, 0, 0, 0];
      b[0] += p[i]; b[1] += p[i + 1]; b[2] += p[i + 2]; b[3]++; bins.set(key, b);
    }
    const b = [...bins.values()].sort((a, z) => z[3] - a[3])[0];
    return b && b[3] > p.length / 4 * .004 ? "#" + [0, 1, 2].map(c => Math.round(b[c] / b[3]).toString(16).padStart(2, "0")).join("") : none;
  }

  /* Cartoon eyes have a shiny spot inside a dark pupil. So look for small light spots with dark all
     around, take the best pair, and feel outwards in every direction for where the eye ends.
     If there's no clear pair, it just doesn't blink. */
  const RAYS = 28;
  function findEyes({ data: p, width: w, height: h }) {
    const n = w * h, sum = i => p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2], dark = i => p[i * 4 + 3] > 200 && sum(i) < 210, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (y | 0) * w + (x | 0));
    const seen = new Uint8Array(n), spots = [], limit = n * .012;
    for (let s = 0; s < n; s++) {
      if (seen[s] || p[s * 4 + 3] < 200 || sum(s) < 600 || (s / w | 0) > h * .66) continue;
      const list = [s]; seen[s] = 1; let sx = 0, sy = 0;
      for (let q = 0; q < list.length; q++) { const i = list[q]; sx += i % w; sy += (i / w) | 0; for (const j of near(i, w, n)) if (!seen[j] && p[j * 4 + 3] > 200 && sum(j) >= 600) { seen[j] = 1; list.push(j); } }
      if (list.length < Math.max(5, n * .0003) || list.length > limit) continue;
      const x = sx / list.length, y = sy / list.length, r = Math.sqrt(list.length / Math.PI);
      let hit = 0; const thick = []; // how much pupil there is around the spot
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2; let run = 0;
        for (let d = r * .6; d < w * .3; d++) { const i = at(x + Math.cos(a) * d, y + Math.sin(a) * d); if (i >= 0 && dark(i)) { if (!run) hit++; run++; } else if (run || d > r * 1.7 + 4) break; }
        thick.push(run);
      }
      thick.sort((a, b) => a - b);
      if (hit >= 21 && thick[12] > w * .025) spots.push({ x, y, r, size: thick[12] ** 2 + list.length });
    }
    /* Skin: the most common light color in the face, below and between the spots. */
    const bins = new Map();
    const skinAt = (x0, x1, y0, y1) => { bins.clear(); for (let y = Math.max(0, y0 | 0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(w, x1); x++) { const i = y * w + x; if (p[i * 4 + 3] < 250 || sum(i) < 480) continue; const k = (p[i * 4] >> 3) * 1024 + (p[i * 4 + 1] >> 3) * 32 + (p[i * 4 + 2] >> 3), b = bins.get(k) || [0, 0, 0, 0]; b[0] += p[i * 4]; b[1] += p[i * 4 + 1]; b[2] += p[i * 4 + 2]; b[3]++; bins.set(k, b); } const all = [...bins.values()].sort((a, z) => z[3] - a[3]), white = b => Math.min(b[0], b[1], b[2]) / b[3] > 238 && (Math.max(b[0], b[1], b[2]) - Math.min(b[0], b[1], b[2])) / b[3] < 9, b = all[0] && white(all[0]) ? all.find(c => !white(c) && c[3] > all[0][3] * .12) || all[0] : all[0]; return b && b.slice(0, 3).map(v => v / b[3]); };
    let best = null;
    for (const a of spots) for (const b of spots) {
      const dx = b.x - a.x, even = Math.min(a.size, b.size) / Math.max(a.size, b.size);
      if (dx < w * .14 || dx > w * .62 || Math.abs(b.y - a.y) > dx * .45 || even < .3) continue;
      const score = (a.size + b.size) * even; if (!best || score > best.score) best = { score, a, b };
    }
    if (!best) return { eyes: [] };
    const { a, b } = best, wide = b.x - a.x, my = (a.y + b.y) / 2, mx = (a.x + b.x) / 2, skin = skinAt(mx - wide * .16, mx + wide * .16, my + wide * .3, my + wide * .95);
    if (!skin) return { eyes: [] };
    const isSkin = i => Math.hypot(p[i * 4] - skin[0], p[i * 4 + 1] - skin[1], p[i * 4 + 2] - skin[2]) < 22;
    const eye = (e, twin) => { // twin: the other eye, once it's found for sure
      const rays = [], rims = []; // a rim is where the character itself ends
      for (let k = 0; k < RAYS; k++) {
        const an = k / RAYS * Math.PI * 2; let was = 0, d = e.r, lastSkin = 0, end = 0, maybe = 0, from = 0, tinted = false;
        for (; d < wide * .85; d += .5) {
          const i = at(e.x + Math.cos(an) * d, e.y + Math.sin(an) * d);
          if (i < 0 || p[i * 4 + 3] < 200) break;
          const k = dark(i);
          if (!was) { if (k) was = 1; continue; }           // through the shiny spot
          if (was === 1) { if (!k) { was = 2; from = d; tinted = false; } else continue; } // through the pupil
          if (!k && Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) - Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 70) tinted = true;
          if (k && d - from < w * .06 && !tinted) { maybe = d; was = 1; lastSkin = 0; continue; } // that was a second shiny spot
          if (k) { end = d; break; }                        // the outline, or hair
          if (isSkin(i)) { if (++lastSkin > 3) { end = d - 1.5; break; } } else lastSkin = 0;
        }
        end = end || maybe; rays.push(end);
        let rim = false; for (let q = end; end && q < end + w * .05; q++) { const i = at(e.x + Math.cos(an) * q, e.y + Math.sin(an) * q); if (i < 0 || p[i * 4 + 3] < 128) rim = true; }
        rims.push(rim);
      }
      /* Eyes are round, so find the circle that most of those ends agree on. Hair, brows and
         gaps in the outline give a few wrong ends, and this ignores them. */
      const ends = rays.map((r, k) => r && [e.x + Math.cos(k / RAYS * Math.PI * 2) * r, e.y + Math.sin(k / RAYS * Math.PI * 2) * r]), pts = ends.filter(Boolean);
      if (pts.length < 8 && !twin) return null;
      let c = null;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[j], [x3, y3] = pts[k], D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)); if (Math.abs(D) < 1) continue;
        const q1 = x1 * x1 + y1 * y1, q2 = x2 * x2 + y2 * y2, q3 = x3 * x3 + y3 * y3, X = (q1 * (y2 - y3) + q2 * (y3 - y1) + q3 * (y1 - y2)) / D, Y = (q1 * (x3 - x2) + q2 * (x1 - x3) + q3 * (x2 - x1)) / D, R = Math.hypot(X - x1, Y - y1);
        if (R < (twin ? twin.R * .88 : wide * .2) || R > (twin ? twin.R * 1.25 : wide * .62) || Math.hypot(X - e.x, Y - e.y) > R * .6 || Y < e.y - R * .3 || (twin && Math.abs(Y - e.y - twin.dy) > R * .3)) continue;
        let fit = 0; for (const [x, y] of pts) { const o = Math.abs(Math.hypot(x - X, y - Y) - R) / R; if (o < .09) fit += 1 - o * 6; }
        if (!c || fit > c.fit) c = { X, Y, R, fit };
      }
      /* Half hidden by hair or the edge of a turned head: put it where the other eye suggests, a bit narrower. */
      if (twin && (!c || c.fit < 6)) {
        const rx = twin.R * .68, ry = twin.R * 1.04, low = twin.dy + twin.R * .22, oval = rays.map((_, k) => { const a = k / RAYS * Math.PI * 2, X = Math.cos(a) / rx, Y = Math.sin(a) / ry, px = -twin.dx / rx, py = -low / ry, A = X * X + Y * Y, B = X * px + Y * py, C = px * px + py * py - 1; return C < 0 ? (-B + Math.sqrt(B * B - A * C)) / A : 0; });
        return { x: e.x / w, y: e.y / h, r: oval.map((r, k) => +((rims[k] ? Math.min(r, rays[k]) : r) / w).toFixed(4)) };
      }
      if (!c) return null;
      const way = rays.map((_, k) => { const a = k / RAYS * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), b = dx * (e.x - c.X) + dy * (e.y - c.Y); return { dy, full: -b + Math.sqrt(Math.max(0, b * b - (e.x - c.X) ** 2 - (e.y - c.Y) ** 2 + c.R ** 2)) }; });
      /* Where hair or a brow cuts off the top of the eye. A black pupil can run straight into black hair, so use the ends next to it. */
      const cuts = rays.map((r, k) => (way[k].dy < -.45 && r > way[k].full * .35 && r < way[k].full * .97 ? e.y + way[k].dy * r : null)).filter(y => y !== null).sort((a, b) => a - b), top = cuts.length > 1 ? cuts[cuts.length >> 1] : -1;
      const smooth = rays.map((r, k) => {
        const { dy, full } = way[k];
        if (rims[k]) return Math.min(r, full);
        if (dy > -.3) return full;
        return r > full * .35 ? Math.min(r, full) : cuts.length > 2 && dy < -.45 ? Math.min(full, Math.max(e.r, (e.y - top) / -dy)) : full;
      });
      return { x: +(e.x / w).toFixed(4), y: +(e.y / h).toFixed(4), r: smooth.map(r => +(r / w).toFixed(4)), fit: c.fit, R: c.R, dx: c.X - e.x, dy: c.Y - e.y };
    };
    let eyes = [eye(a), eye(b)];
    const sure = !eyes[1] || (eyes[0] && eyes[0].fit >= eyes[1].fit) ? 0 : 1, twin = eyes[sure];
    if (!twin || twin.fit < 5) return { eyes: [] };
    eyes = sure ? [eye(a, twin), twin] : [twin, eye(b, twin)];
    eyes = eyes.map(({ x, y, r }) => ({ x, y, r }));
    return eyes[0] && eyes[1] ? { eyes, skin: "#" + skin.map(v => Math.round(v).toString(16).padStart(2, "0")).join("") } : { eyes: [] };
  }
  /* Star glasses and the trail match the eyes when those are clearly another color, like violet eyes and red hair. */
  const hue = c => { const [r, g, b] = [1, 3, 5].map(q => parseInt(c.slice(q, q + 2), 16)), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); return d ? 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0; };
  function glowOf(cv, part) {
    const c = part.c || "#f2619c"; if (part.eyes?.length !== 2) return c;
    const { w, h } = part, p = cv.getContext("2d").getImageData(0, 0, w, h).data, iris = new Uint8ClampedArray(w * h * 4); let n = 0;
    for (const e of part.eyes) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - e.x * w, dy = y - e.y * h, r = e.r[Math.round((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * e.r.length) % e.r.length] * w * .85;
      if (dx * dx + dy * dy < r * r) { const i = (y * w + x) * 4; iris.set(p.subarray(i, i + 4), n); n += 4; }
    }
    const eye = n ? mainColor(iris.subarray(0, n), "") : ""; if (!eye) return c;
    const far = Math.abs(hue(eye) - hue(c)); return Math.min(far, 360 - far) > 50 ? eye : c;
  }
  /* Bangs often hang over an eye. This is a copy of just that hair, to put back over the closed lid. */
  function hairOver(cx, pts, part) {
    const w = part.w, h = part.h, img = cx.getImageData(0, 0, w, h), p = img.data, xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const x0 = Math.max(0, Math.min(...xs) - 3 | 0), x1 = Math.min(w - 1, Math.max(...xs) + 3 | 0), y0 = Math.max(0, Math.min(...ys) - 3 | 0), y1 = Math.min(h - 1, Math.max(...ys) + 3 | 0), tall = y1 - y0, bins = new Map();
    for (let y = Math.max(0, y0 - tall * .3 | 0); y < y0; y++) for (let x = x0 + (x1 - x0) * .2 | 0; x < x1 - (x1 - x0) * .2; x++) {
      const i = (y * w + x) * 4, hi = Math.max(p[i], p[i + 1], p[i + 2]), lo = Math.min(p[i], p[i + 1], p[i + 2]); if (p[i + 3] < 250) continue;
      const k = (p[i] >> 5) * 64 + (p[i + 1] >> 5) * 8 + (p[i + 2] >> 5), b = bins.get(k) || [0, 0, 0, 0, hi > 80 && (hi - lo) / hi > .3]; b[0] += p[i]; b[1] += p[i + 1]; b[2] += p[i + 2]; b[3]++; bins.set(k, b);
    }
    const top = [...bins.values()].filter(b => b[4]).sort((a, z) => z[3] - a[3])[0]; // black or skin above the eye means there's no colored hair to save
    if (!top || top[3] < 12) return null;
    const c = top.slice(0, 3).map(v => v / top[3]), like = i => p[i * 4 + 3] > 200 && Math.hypot(p[i * 4] - c[0], p[i * 4 + 1] - c[1], p[i * 4 + 2] - c[2]) < 75;
    const keep = new Uint8Array(w * h), list = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x === x0 || x === x1 || y === y0) && like(y * w + x)) { keep[y * w + x] = 1; list.push(y * w + x); }
    for (let q = 0; q < list.length; q++) for (const j of near(list[q], w, w * h)) { const x = j % w, y = (j / w) | 0; if (!keep[j] && x >= x0 && x <= x1 && y >= y0 && y <= y1 && like(j)) { keep[j] = 1; list.push(j); } }
    for (let deep = 0, from = list; deep < 3; deep++) { const next = []; for (const i of from) for (const j of near(i, w, w * h)) if (!keep[j]) { keep[j] = 1; next.push(j); } from = next; } // and its outline
    for (let i = 0; i < w * h; i++) if (!keep[i]) p[i * 4 + 3] = 0;
    const cv = canvasOf(w, h); cv.getContext("2d").putImageData(img, 0, 0); return cv;
  }
  /* The same picture with its eyes shut: skin over each eye and a curved line where the lid ends. */
  function shutEyes(img, part) {
    const cv = canvasOf(part.w, part.h), cx = cv.getContext("2d"); cx.drawImage(img, 0, 0, part.w, part.h);
    const wide = (part.eyes[1].x - part.eyes[0].x) * part.w;
    part.eyes.forEach((e, no) => {
      const pts = e.r.map((r, k) => { const a = k / e.r.length * Math.PI * 2; return [e.x * part.w + Math.cos(a) * (r * part.w), e.y * part.h + Math.sin(a) * (r * part.w)]; });
      const hair = hairOver(cx, pts, part);
      cx.beginPath(); pts.forEach(([x, y], k) => (k ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.closePath();
      cx.fillStyle = cx.strokeStyle = part.skin; cx.lineJoin = cx.lineCap = "round"; cx.lineWidth = 2; cx.globalCompositeOperation = "source-atop"; cx.fill(); cx.stroke();
      cx.globalCompositeOperation = "source-over";
      const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * .62, in_ = (x1 - x0) * .16, dip = (x1 - x0) * .17, side = no ? 1 : -1, tip = no ? x1 - in_ : x0 + in_;
      cx.strokeStyle = "#120c12"; cx.lineWidth = Math.max(2, wide * .055); cx.beginPath(); cx.moveTo(x0 + in_, y); cx.quadraticCurveTo((x0 + x1) / 2, y + dip * 2, x1 - in_, y); cx.stroke();
      cx.lineWidth *= .7; cx.beginPath(); cx.moveTo(tip, y); cx.lineTo(tip + side * in_ * .7, y + dip * .35); cx.stroke();
      if (hair) cx.drawImage(hair, 0, 0);
    });
    return cv;
  }
  /* How far down each eye goes, for the lid to slide over. */
  const lidBox = (e, part) => { const ys = e.r.map((r, k) => Math.sin(k / e.r.length * Math.PI * 2) * r * part.w / part.h), top = Math.min(...ys), low = Math.max(...ys); return [e.x, e.y + (top + low) / 2, Math.max(...e.r) + .02, (low - top) / 2 + .02]; };

  /* ---------- Outfits ----------
     Simple shapes around 0,0, about 100 wide. "c" is the character's own color, unless you
     picked another one, and "gem" is what's on a crown. Everyone wears the same, except for
     what's in wear.who: { bow: true, crown: false, c: { bow: "#ff4f9e" } } for each of them. */
  const wearOf = (wear, id) => ({ ...wear, ...wear.who?.[id], who: undefined }), GOLD = "#ffd45c";
  const STAR = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 56 : 104; return (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1); }).join("") + "Z";
  const WEAR = {
    bow: [["M-4 6L-26 46L-12 41L-5 50L4 8ZM4 6L26 46L12 41L5 50L-4 8Z", "c", 5], ["M-4 0C-20-36-58-36-56 0C-58 36-20 36-4 0ZM4 0C20-36 58-36 56 0C58 36 20 36 4 0Z", "c", 5], ["M-42-12Q-30-18-18-8M42-12Q30-18 18-8", "", 5, "#fff"], ["M-12 0a12 14 0 1 0 24 0a12 14 0 1 0-24 0Z", "c", 5]],
    crown: [["M-48 4L-58-44L-28-20L0-60L28-20L58-44L48 4Q0 16-48 4Z", "c", 5], ["M-7-10a7 8 0 1 0 14 0a7 8 0 1 0-14 0ZM-36-8a5 6 0 1 0 10 0a5 6 0 1 0-10 0ZM26-8a5 6 0 1 0 10 0a5 6 0 1 0-10 0Z", "gem", 0]],
    stick: [["M-36-52a36 36 0 1 0 72 0a36 36 0 1 0-72 0Z", "c", 0, "", .35], ["M-7 42V-26H7V42Z", "#fff", 4], ["M-25-52a25 25 0 1 0 50 0a25 25 0 1 0-50 0Z", "c", 4], ["M0-39C-17-50-14-63-6-64Q-1-64 0-59Q1-64 6-64C14-63 17-50 0-39Z", "#fff", 0]],
    star: [[STAR, "c", 13, "", .9], ["M-44-14L-14-44", "", 11, "#fff"]],
    /* For the weather outside. The umbrella's handle starts at 0,0 and goes up behind her. */
    scarf: [["M10 14L34 10L40 52L16 57Z", "#fff", 5], ["M14 34L37 30L38.500 41L15.500 45Z", "c", 0], ["M-50-12Q0 16 50-12L53 8Q0 36-53 8Z", "#fff", 5], ["M-31-3L-27 18L-14 22L-17 2ZM17 2L14 22L27 18L31-3Z", "c", 0]],
    party: [["M-36 4L0-84L36 4Q0 16-36 4Z", "c", 5], ["M-25-22Q2-12 25-24L18-40Q0-30-17-42ZM-10-60Q0-54 10-61L0-84Z", "#fff", 0], ["M-36 4L0-84L36 4Q0 16-36 4Z", "", 5], ["M-13-86a13 13 0 1 0 26 0a13 13 0 1 0-26 0Z", "#ffd45c", 5]],
    hat: [["M-56 6C-58-48 58-48 56 6Z", "c", 5], ["M-24-24V0M0-30V0M24-24V0", "", 4, "rgba(43, 20, 32, .3)"], ["M-60-4Q0-16 60-4L62 16Q0 4-62 16Z", "#fff", 5], ["M-15-42a15 14 0 1 0 30 0a15 14 0 1 0-30 0Z", "#fff", 5]],
    umbrella: [["M0 0V-236", "", 13], ["M0 0V-236", "", 6, "#fff2f5"], ["M0-6V12Q0 26-13 26Q-24 26-24 14", "", 13], ["M0-6V12Q0 26-13 26Q-24 26-24 14", "", 6, "#ffd45c"], ["M-112-206C-106-296 106-296 112-206Q93-224 75-206Q56-224 37-206Q19-224 0-206Q-19-224-37-206Q-56-224-75-206Q-93-224-112-206Z", "c", 5], ["M-37-206C-36-250-20-268 0-273C20-268 36-250 37-206Q19-224 0-206Q-19-224-37-206Z", "#fff", 5], ["M0-274V-286", "", 9]],
    /* For days with bad air: the loops go around the cheeks. */
    mask: [["M-34-10L-55-27M34-10L55-27M-33 12Q-50 4-55-22M33 12Q50 4 55-22", "", 3.4, "#8fa9c4"], ["M-36-14Q0-26 36-14L33 16Q0 36-33 16Z", "#eef7ff", 5], ["M-26-4Q0-13 26-4M-26 7Q0 0 26 7", "", 3, "#9fc3e0"]],
    /* For Nauryz: a saukele with its veil (behind the head), a takiya for the bunny, and a collar with ram's horns. */
    veil: [["M-6-96C-46-70-62-10-74 74Q-52 90-34 76L0-60L34 76Q52 90 74 74C62-10 46-70 6-96Z", "#fff", 4, "rgba(150, 130, 190, .8)", .82]],
    saukele: [["M-5-86C-20-96-40-104-46-124C-32-128-20-120-15-112C-20-126-14-140 0-148C14-140 20-126 15-112C20-120 32-128 46-124C40-104 20-96 5-86Z", "#fff", 4], ["M0-92V-134M-7-94C-16-102-28-110-36-117M7-94C16-102 28-110 36-117", "", 2.5, "rgba(120, 100, 160, .55)"], ["M-38 2L-13-88Q0-98 13-88L38 2Q0 16-38 2Z", "c", 5], ["M-31-24Q0-13 31-24L26-41Q0-31-26-41ZM-19-68Q0-60 19-68L16-79Q0-71-16-79Z", "#ffd45c", 3], ["M-5 -27a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM-20.5 -30a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM13.5 -30a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM-5 -53a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", "#e5404f", 0], ["M-49 0Q0-15 49 0L51 19Q0 5-51 19Z", "#fff", 5], ["M-58 29a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM46 29a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM-60 57a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM48 57a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z", "#ffd45c", 3], ["M-59 43a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM47 43a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z", "#e5404f", 3]],
    takiya: [["M-35 5C-38-24-24-35 0-35C24-35 38-24 35 5Q0 17-35 5Z", "c", 5], ["M-35 4Q0 16 35 4L35-9Q0 3-35-9Z", "#ffd45c", 3], ["M-24-3l5-5 5 6-5 5ZM-5 1l5-5 5 5-5 5ZM14-2l5-6 5 5-5 6Z", "#e5404f", 0], ["M-5 -36a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", "#ffd45c", 3]],
    ornament: [["M-48-16Q0 8 48-16L56 2Q34 28 0 32Q-34 28-56 2Z", "c", 5], ["M0 25V12M0 12C-2 2-16 2-16 10C-16 17-8 17-9 11M0 12C2 2 16 2 16 10C16 17 8 17 9 11M-45-2C-40-8-28-3-31 5C-33 10-39 9-38 4M45-2C40-8 28-3 31 5C33 10 39 9 38 4", "", 3.5, "#ffd45c"]],
    /* For collecting debts: a white shirt, a red tie and a jacket. 0,0 is the neck. */
    suit: [["M-24-4L-38 8L-40 58Q0 72 40 58L38 8L24-4Q0 8-24-4Z", "#2b2a4c", 5], ["M-17-4Q0 6 17-4L6 34L0 42L-6 34Z", "#fff", 3], ["M-6 4H6L4 12L8 32L0 42L-8 32L-4 12Z", "#e5404f", 3], ["M-24-4L-30 14L-20 16L-4 44L-17-4ZM24-4L30 14L20 16L4 44L17-4Z", "#403e6e", 3.5], ["M-3 52a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM18 26L32 22L30 30Z", "#ffd45c", 2.5]],
    wing: [["M0 16C-24-6-20-58-74-74C-102-82-122-62-116-40C-106-44-100-42-98-36C-100-22-92-14-82-14C-80-2-70 6-58 4C-46 20-20 28 0 16Z", "c", 4, "#8fa3d8"], ["M-84-46C-60-44-40-26-30-6M-68-26C-54-24-42-14-34-2", "", 3, "rgba(120, 140, 210, .45)"]]
  };
  const INK = "#2b1420";
  function paint(cx, item, x, y, k, turn, color, flip, gem) {
    cx.save(); cx.translate(x, y); cx.rotate(turn); cx.scale(flip ? -k : k, k); cx.lineJoin = cx.lineCap = "round";
    for (const [d, fill, line, ink, see] of WEAR[item]) {
      const p = new Path2D(d); cx.globalAlpha = see || 1;
      if (fill) { cx.fillStyle = fill === "c" ? color : fill === "gem" ? gem : fill; cx.fill(p); }
      cx.globalAlpha = 1; if (line) { cx.strokeStyle = ink || INK; cx.lineWidth = line; cx.stroke(p); }
    }
    cx.restore();
  }
  const wearSvg = (item, x, y, k, turn, color, flip, gem) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip ? -k : k} ${k})" stroke-linejoin="round" stroke-linecap="round">${WEAR[item].map(([d, fill, line, ink, see]) => `<path d="${d}" fill="${fill === "c" ? color : fill === "gem" ? gem : fill || "none"}"${see ? ` fill-opacity="${see}"` : ""}${line ? ` stroke="${ink || INK}" stroke-width="${line}"` : ""}/>`).join("")}</g>`;

  /* Finds the top of someone's head, using the eyes when there are any. */
  function headOf(cv, part) {
    const { w, h } = part, px = cv.getContext("2d").getImageData(0, 0, w, h).data, two = part.eyes?.length === 2, [a, b] = part.eyes || [];
    let mid = w / 2, gap = w * .34, low = h * .5;
    if (two) { mid = (a.x + b.x) / 2 * w; gap = Math.hypot((b.x - a.x) * w, (b.y - a.y) * h); low = (a.y + b.y) / 2 * h; }
    else { let sum = 0, n = 0; for (let y = 0; y < h * .35; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 128) { sum += x; n++; } if (n) mid = sum / n; }
    const x0 = Math.max(0, mid - gap * .8 | 0), x1 = Math.min(w, mid + gap * .8 | 0); let top = 0;
    for (; top < low; top++) { let n = 0; for (let x = x0; x < x1; x++) n += px[(top * w + x) * 4 + 3] > 128; if (n > (x1 - x0) * .6) break; } // thin hairs and ears don't count
    /* The chin: straight down from between the eyes for as long as it's skin. A mouth on the way is fine. */
    const skin = /^#[0-9a-f]{6}$/i.test(part.skin) && [1, 3, 5].map(q => parseInt(part.skin.slice(q, q + 2), 16)); let chin = low + gap * .8;
    if (two && skin) for (let y = low | 0, last = y; y < Math.min(h, low + gap * 1.4); y++) {
      const p = (y * w + (mid | 0)) * 4, near = px[p + 3] > 128 && Math.abs(px[p] - skin[0]) + Math.abs(px[p + 1] - skin[1]) + Math.abs(px[p + 2] - skin[2]) < 70;
      if (near) chin = last = y; else if (y - last > gap * .3) break;
    }
    return { mid, gap, top, low, chin: Math.max(chin, low + gap * .5) };
  }
  /* The character with its outfit on, on a bigger canvas so a crown or wings have room. */
  const SIDE = .32, OVER = .3, roomy = wear => (wear.umbrella ? .62 : wear.saukele ? .52 : OVER);
  function dressUp(cv, part, wear, head) {
    const { w, h } = part, over = roomy(wear), big = canvasOf(Math.round(w * (1 + SIDE * 2)), Math.round(h * (1 + over))), cx = big.getContext("2d"), c = part.c || "#f2619c", pick = (item, auto) => wear.c?.[item] || auto, warm = pick("warm", c), { mid, gap, top, low, chin } = head;
    cx.translate(w * SIDE, h * over);
    if (wear.umbrella) { const x = mid + gap * .5, y = Math.min(h * .82, chin + gap * .8), k = Math.min((y - top + gap * .35) / 236, (y + h * over) / 292); paint(cx, "umbrella", x, y, k * .92, 0, warm); }
    if (wear.wings) for (const flip of [false, true]) paint(cx, "wing", mid, h * .74, Math.max(w * .62, gap * 1.5) / 116, 0, pick("wings", "#fff"), flip);
    if (wear.saukele) paint(cx, "veil", mid, top + gap * .1, gap * .0108, 0, "#fff");
    cx.drawImage(cv, 0, 0, w, h);
    if (wear.ornament) paint(cx, "ornament", mid, chin - gap * .03, gap * .0102, 0, "#c9284a");
    if (wear.stars && part.eyes?.length === 2) {
      const [a, b] = part.eyes, r = e => Math.max(gap * .36, e.r.reduce((p, q) => p + q, 0) / e.r.length * w * 1.05);
      cx.strokeStyle = INK; cx.lineWidth = gap * .06; cx.beginPath(); cx.moveTo(a.x * w, a.y * h); cx.lineTo(b.x * w, b.y * h); cx.stroke();
      for (const e of [a, b]) paint(cx, "star", e.x * w, e.y * h, Math.min(r(e), gap * .56) / 88, 0, pick("stars", part.glow || c));
    }
    if (wear.suit) paint(cx, "suit", mid, Math.min(low + gap * 1.13, h * .84), gap * .0112, 0, c);
    if (wear.scarf) paint(cx, "scarf", mid, chin + gap * .06, gap * .0125, 0, warm);
    if (wear.mask) paint(cx, "mask", mid, Math.min(chin - gap * .12, low + gap * .46), gap * .0112, 0, c); // the bunny's chin is as white as its body, so not too far below the eyes
    if (wear.hat) paint(cx, "hat", mid, top + gap * .19, gap * .0165, 0, warm);
    if (wear.saukele) paint(cx, "saukele", mid, top + gap * .1, gap * .0108, 0, c);
    if (wear.takiya) paint(cx, "takiya", mid, top + gap * .12, gap * .0125, 0, "#2f6fd0");
    if (wear.party) paint(cx, "party", mid, top + gap * .1, gap * .0125, .08, c);
    if (wear.crown) paint(cx, "crown", mid, top + gap * .06, gap * .0105, 0, pick("crown", GOLD), false, c);
    if (wear.bow) paint(cx, "bow", mid + gap * .82, top + gap * .3, gap * .0085, .45, pick("bow", part.glow || c));
    if (wear.stick) paint(cx, "stick", w * .94, h * .74, Math.min(h, w * 1.6) * .0036, .3, pick("stick", part.glow || c));
    return big;
  }

  /* ---------- Moving ---------- */
  const VERT = `
    attribute vec2 p; // 0..1 across the picture, y down
    uniform vec2 view, size, at; uniform vec4 pose; // turn, stretch x, stretch y, lean
    uniform vec3 sway; // time, strength, kick
    uniform vec4 fit; // where the character is inside its picture, which is bigger when it wears something
    varying vec2 uv, tuv;
    void main() {
      tuv = p; uv = (p - fit.xy) / fit.zw;
      float up = 1. - uv.y, side = clamp((uv.x - .5) * 2., -1.2, 1.2);
      vec2 q = vec2((uv.x - .5) * size.x, -up * size.y);
      float loose = up * up * .55 + abs(side) * abs(side) * .6; // hair, ears and hands move the most
      q.x += size.x * sway.y * (sin(sway.x * 1.7 - up * 1.6) * .022 * up + sin(sway.x * 2.6 + side * 1.4) * .016 * loose);
      q.y += size.y * sway.y * sin(sway.x * 2.1 + side * 2.4) * .014 * abs(side) * (.3 + up);
      float leg = max(0., .3 - up) / .3;
      q.x += size.x * sway.z * leg * leg * sin(sway.x * 3.4) * .06;
      q.x += pose.w * up * size.x;
      q *= pose.yz;
      vec2 c = vec2(0., -size.y * .5); q -= c;
      q = mat2(cos(pose.x), sin(pose.x), -sin(pose.x), cos(pose.x)) * q + c + at;
      gl_Position = vec4(q.x / view.x * 2. - 1., 1. - q.y / view.y * 2., 0., 1.);
    }`;
  const FRAG = `
    precision mediump float;
    varying vec2 uv, tuv; uniform sampler2D pic, shutPic; uniform vec4 eyeA, eyeB; uniform float open, trail; uniform vec4 tint;
    // A lid comes down over each eye. Below it you still see the open eye.
    float lid(vec4 e) { if (e.z <= 0. || abs(uv.x - e.x) > e.z) return 0.; float d = (uv.y - e.y) / e.w; return d < -1. || d > 1. ? 0. : 1. - smoothstep(-.04, .04, d - (1. - open * 2.2) * 1.1); }
    void main() {
      if (trail > .5) { float a = pow(sin(uv.x * 3.1416), 1.4) * pow(1. - uv.y, 1.3) * smoothstep(0., .3, uv.y) * tint.a; gl_FragColor = vec4(tint.rgb * a, a); return; }
      vec4 c = texture2D(pic, tuv); float shut = max(lid(eyeA), lid(eyeB)); if (shut > 0.) c = mix(c, texture2D(shutPic, tuv), shut);
      float grey = dot(c.rgb, vec3(.3, .59, .11)); gl_FragColor = vec4(mix(vec3(grey), c.rgb, tint.a), c.a);
    }`;
  const GRID = 14, WIDE = 430, TALL = 370; // the box everyone lives in, with room on top for jumping

  /* Where everyone stands. Up to 3 in a row, the rest float behind. */
  /* How far a lightstick or wings stick out, plus some room for swaying. */
  const EDGE = 20, reach = (s, wear) => wears(s, wearOf(wear, s.p.id)), wears = (s, wear) => [Math.max(s.w / 2, wear.wings ? s.w * .68 : 0), Math.max(s.w / 2, wear.wings ? s.w * .68 : 0, wear.stick ? s.w * .44 + Math.min(s.h, s.w * 1.6) * .19 : 0)];
  function places(parts, wear) {
    const n = parts.length, front = n <= 3 ? n : Math.ceil(n / 2), rows = [[parts.slice(0, n - front), n > 3 ? 212 : 0, .92], [parts.slice(n - front), 362, 1]];
    const spots = [];
    for (const [row, y, k] of rows) {
      if (!row.length) continue;
      const tall = n === 1 ? 280 : n <= 3 ? 210 : 158, slot = 396 / row.length;
      row.forEach((p, i) => {
        const s = Math.min(tall / p.h, slot * 1.02 / p.w) * k;
        spots.push({ p, x: 215 + (i - (row.length - 1) / 2) * slot * (row.length < 3 ? .88 : 1), y: y - (row.length === 3 && i === 1 ? 7 : 0), w: p.w * s, h: p.h * s });
      });
    }
    const has = item => spots.some(s => wearOf(wear, s.p.id)[item]);
    if (!has("stick") && !has("wings")) return spots;
    /* Everyone moves over, or gets a bit smaller, so nothing is cut off at the sides. */
    const left = Math.min(...spots.map(s => s.x - reach(s, wear)[0])), right = Math.max(...spots.map(s => s.x + reach(s, wear)[1])), k = Math.min(1, (WIDE - EDGE * 2) / (right - left)), from = Math.min(Math.max(left, EDGE), WIDE - EDGE - (right - left) * k);
    for (const s of spots) { s.x = from + (s.x - left) * k; s.w *= k; s.h *= k; }
    return has("stick") ? spots.sort((a, b) => (Math.abs(a.y - b.y) > 20 ? a.y - b.y : b.x - a.x)) : spots; // each lightstick in front of whoever is next to it
  }

  function stage(canvas) {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let actors = [], mood = "okay", moods = {}, asleep = false, sleepy = false, flying = false, cheering = false, frame = 0, seen = true, last = 0, dead = false, U = {}, quad = null;
    const two = gl ? null : canvas.getContext("2d");

    function setup() {
      const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error("Pet drawing failed:", gl.getProgramInfoLog(prog)); return; }
      gl.useProgram(prog);
      const v = []; for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const a = x / GRID, b = y / GRID, c = (x + 1) / GRID, d = (y + 1) / GRID; v.push(a, b, c, b, a, d, a, d, c, b, c, d); }
      quad = v.length / 2;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      for (const u of ["view", "size", "at", "pose", "sway", "pic", "shutPic", "eyeA", "eyeB", "open", "trail", "tint", "fit"]) U[u] = gl.getUniformLocation(prog, u);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    function texture(img) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    }
    if (gl) setup();
    const lost = e => { e.preventDefault(); }, back = () => { setup(); actors.forEach(dress); };
    function dress(a) { a.tex = texture(a.pic); a.shut = a.shutPic ? texture(a.shutPic) : null; }
    canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back);

    let load = 0;
    const BARE = [0, 0, 1, 1], worn = o => [SIDE / (1 + SIDE * 2), o / (1 + o), 1 / (1 + SIDE * 2), 1 / (1 + o)];
    async function show(parts, all = {}) {
      const turn = ++load, on = parts.filter(p => !p.off).slice(0, MAX_CHARACTERS);
      const ready = await Promise.all(places(on, all).map(async (s, i) => {
        const wear = wearOf(all, s.p.id);
        const img = new Image(); img.src = s.p.src; await img.decode();
        const plain = canvasOf(s.p.w, s.p.h); plain.getContext("2d").drawImage(img, 0, 0, s.p.w, s.p.h);
        s.p = { ...s.p, glow: glowOf(plain, s.p) };
        const shut = s.p.eyes?.length === 2 ? shutEyes(plain, s.p) : null, on = ["bow", "crown", "stick", "stars", "wings", "scarf", "mask", "hat", "umbrella", "party", "saukele", "takiya", "ornament"].some(k => wear[k]), head = on && headOf(plain, s.p);
        return { ...s, i, pic: on ? dressUp(plain, s.p, wear, head) : plain, shutPic: shut && on ? dressUp(shut, s.p, wear, head) : shut, fit: on ? worn(roomy(wear)) : BARE, smoke: wear.c?.smoke || s.p.glow, clock: 0, sad: null, lift: 0, phase: i * 1.7 + 1, blink: 1500 + Math.random() * 3500, act: 0, kind: "" };
      }));
      if (turn !== load || dead) return;
      if (gl) { actors.forEach(a => { gl.deleteTexture(a.tex); gl.deleteTexture(a.shut); }); ready.forEach(dress); }
      for (const a of ready) { const old = actors.find(b => b.p.id === a.p.id); if (old) ({ clock: a.clock, sad: a.sad, lift: a.lift } = old); }
      actors = ready; wake();
    }

    /* Something a character does once: a hop when you poke it, a flip when its job is done, a yawn before bed. */
    const ACTS = { hop: 650, spin: 900, wiggle: 900, chomp: 420, flip: 1000, yawn: 1900 };
    const moodOf = a => moods[a.p.id] || mood;
    const act = (a, kind) => { if (a && !still.matches) { a.kind = kind; a.act = performance.now(); } };
    let nextFun = performance.now() + 4000;
    const hush = () => { nextFun = Math.max(nextFun, performance.now() + 4000); }; // someone has her moment, so the others don't start anything

    function draw(now) {
      frame = 0;
      if (dead || !seen) return;
      const box = canvas.clientWidth, ratio = Math.min(3, devicePixelRatio || 1), W = Math.round(box * ratio), H = Math.round(W * TALL / WIDE);
      if (W && (canvas.width !== W || canvas.height !== H)) { canvas.width = W; canvas.height = H; }
      const calm = still.matches, dt = Math.min(.1, (now - last) / 1000); last = now;
      if (!calm && !asleep && now > nextFun && actors.length) {
        nextFun = now + (cheering ? 500 : sleepy ? 1800 : 3500) + Math.random() * (cheering ? 700 : sleepy ? 2200 : 4500);
        const a = actors[(Math.random() * actors.length) | 0], m = moodOf(a);
        if (!a.act) act(a, cheering ? ["hop", "hop", "flip", "spin"][(Math.random() * 4) | 0] : sleepy ? "yawn" : m === "thriving" || (flying && m === "okay") ? ["hop", "spin", "wiggle"][(Math.random() * 3) | 0] : m === "okay" ? "wiggle" : "");
      }
      if (gl) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!quad) return; gl.uniform2f(U.view, WIDE, TALL); gl.uniform1i(U.pic, 0); gl.uniform1i(U.shutPic, 1); }
      else { two.setTransform(canvas.width / WIDE, 0, 0, canvas.width / WIDE, 0, 0); two.clearRect(0, 0, WIDE, TALL); }
      for (const a of actors) {
        const m = moodOf(a), wantSad = m === "wilted" ? 1 : m === "droopy" ? .55 : 0, wantLift = flying && !asleep && !wantSad ? 1 : 0;
        a.sad = calm || a.sad === null ? wantSad : a.sad + (wantSad - a.sad) * .06; a.lift = calm ? wantLift : a.lift + (wantLift - a.lift) * .05;
        const { sad, lift } = a; a.clock += dt * (asleep ? .45 : sleepy ? .6 : 1 - sad * .5);
        const s = (calm ? 0 : a.clock) + a.phase;
        let x = a.x + Math.sin(s * .9) * 2 + lift * Math.sin(s * 1.3) * 9, y = a.y - 4 + Math.sin(s * 1.9) * (asleep ? 2 : 4) * (1 - sad * .7) - lift * (12 + Math.sin(s * 1.7) * 7);
        let turn = Math.sin(s * 1.1) * .035 * (1 - sad) + lift * Math.sin(s * 1.3 + 1.2) * .1 + (asleep ? .07 * (a.i % 2 ? 1 : -1) : 0), sx = 1, sy = 1 + Math.sin(s * 1.9) * .012, shut = 0;
        const p = a.act ? (now - a.act) / (ACTS[a.kind] || 1) : 1;
        if (p < 1) {
          const arc = Math.sin(Math.PI * p);
          if (a.kind === "hop") { y -= arc * 30; sx = 1 - Math.sin(Math.PI * 2 * p) * .07; sy *= 1 + Math.sin(Math.PI * 2 * p) * .09; shut = arc; }
          if (a.kind === "spin") { y -= arc * 24; sx = Math.cos(Math.PI * 2 * p * p * (3 - 2 * p)); }
          if (a.kind === "wiggle") turn += Math.sin(p * Math.PI * 6) * .13 * (1 - p);
          if (a.kind === "flip") { const e = p * p * (3 - 2 * p); y -= arc * 36; turn += Math.PI * 2 * e; sy *= 1 - Math.sin(Math.PI * 2 * p) * .06; shut = arc; }
          if (a.kind === "yawn") { sy *= 1 + arc * .09; sx = 1 - arc * .05; turn += arc * .07 * (a.i % 2 ? 1 : -1); shut = arc; }
          if (a.kind === "chomp") { sx = 1 + arc * .09; sy *= 1 - arc * .12; shut = arc; }
        } else a.act = 0;
        if (now > a.blink + 170) a.blink = now + 1800 + Math.random() * 4200;
        const b = now > a.blink ? Math.sin(Math.PI * Math.min(1, (now - a.blink) / 170)) : 0;
        const open = asleep || m === "wilted" ? 0 : Math.max(0, (sleepy ? .55 : 1 - sad * .55) * (1 - (calm ? 0 : Math.max(b, shut > .55 ? 1 : 0))));
        if (!gl) { two.save(); two.translate(x, y - a.h / 2); two.rotate(turn); two.scale(sx, sy); const W = a.w / a.fit[2], H = a.h / a.fit[3]; two.drawImage(open < .3 && a.shutPic || a.pic, -a.w / 2 - a.fit[0] * W, -a.h / 2 - a.fit[1] * H, W, H); two.restore(); continue; }
        if (lift > .02) {
          const c = a.smoke, rgb = [1, 3, 5].map(q => parseInt(c.slice(q, q + 2), 16) / 255);
          gl.uniform4f(U.fit, ...BARE); gl.uniform1f(U.trail, 1); gl.uniform4f(U.tint, ...rgb, .8 * lift); const long = a.h * .75 * lift; gl.uniform2f(U.size, a.w * .5, long); gl.uniform2f(U.at, x, y - a.h * .3 + long);
          gl.uniform4f(U.pose, 0, 1, 1, -Math.sin(s * 1.3) * .12); gl.uniform3f(U.sway, s, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, quad);
        }
        const [ea, eb] = a.shut ? a.p.eyes : [], eye = (u, e) => gl.uniform4f(u, ...(e ? lidBox(e, a.p) : [0, 0, 0, 0]));
        gl.uniform4f(U.fit, ...a.fit); gl.uniform1f(U.trail, 0); gl.uniform1f(U.open, open); eye(U.eyeA, ea); eye(U.eyeB, eb); gl.uniform4f(U.tint, 0, 0, 0, asleep ? 1 : 1 - sad * .55);
        gl.uniform2f(U.size, a.w, a.h); gl.uniform2f(U.at, x, y); gl.uniform4f(U.pose, turn, sx, sy, sad * .05 * (a.i % 2 ? 1 : -1));
        gl.uniform3f(U.sway, s, calm ? 0 : 1 + lift * .8, calm ? 0 : asleep ? .15 : .45 + lift); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a.shut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.drawArrays(gl.TRIANGLES, 0, quad);
      }
      if (!calm) wake();
    }
    function wake() { if (!frame && !dead && seen) frame = requestAnimationFrame(draw); }
    const eyesOn = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); eyesOn.observe(canvas);
    const sized = new ResizeObserver(wake); sized.observe(canvas);
    still.addEventListener("change", wake);

    return {
      show,
      set(next) { ({ mood = mood, moods = moods, asleep = asleep, sleepy = sleepy, flying = flying, cheering = cheering } = next); wake(); },
      act(id, kind) { hush(); act(actors.find(a => a.p.id === id), kind); wake(); },
      /* Where on the screen her face is, for food that's about to fly there. */
      mouth(id) {
        const a = actors.find(q => q.p.id === id), r = canvas.getBoundingClientRect(); if (!a || !r.width) return null;
        hush(); return { x: r.left + a.x * r.width / WIDE, y: r.top + (a.y - a.h * .6) * r.width / WIDE };
      },
      poke(clientX, clientY) {
        const r = canvas.getBoundingClientRect(), x = (clientX - r.left) / r.width * WIDE, y = (clientY - r.top) / r.width * WIDE;
        const a = actors.length && clientX ? actors.reduce((m, q) => (Math.hypot(q.x - x, q.y - q.h / 2 - y) < Math.hypot(m.x - x, m.y - m.h / 2 - y) ? q : m)) : actors[0];
        act(a, Math.random() < .3 ? "spin" : "hop"); wake();
      },
      cheer() { actors.forEach((a, i) => setTimeout(() => act(a, "hop"), i * 90)); wake(); },
      chomp(id) { hush(); (actors.some(a => a.p.id === id) ? actors.filter(a => a.p.id === id) : actors).forEach(a => act(a, "chomp")); wake(); },
      stop() {
        dead = true; cancelAnimationFrame(frame); eyesOn.disconnect(); sized.disconnect(); still.removeEventListener("change", wake);
        canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back); gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }
  /* A whole picture of someone with an outfit on, for the pixel room. */
  const dress = (img, part, wear) => { const cv = canvasOf(img.naturalWidth, img.naturalHeight); cv.getContext("2d").drawImage(img, 0, 0); const p = { ...part, w: cv.width, h: cv.height }; p.glow = glowOf(cv, p); return dressUp(cv, p, wearOf(wear, part.id), headOf(cv, p)); };
  window.PetArt = { cut, stage, wearSvg, wearOf, dress, glowOf, MAX_CHARACTERS };
})();

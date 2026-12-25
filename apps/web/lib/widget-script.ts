// A script for the free Scriptable app, which can show it as a widget on an
// iPhone. Settings puts your own private link in and copies it for you.
export const widgetScript = (link: string, home: string) => `// Course Dashboard widget. The link below is private, so don't share this script.
const LINK = ${JSON.stringify(link)};
const HOME = ${JSON.stringify(home)};

const files = FileManager.local();
const saved = files.joinPath(files.documentsDirectory(), "course-dashboard.json");
let d = null, old = false;
try {
  const ask = new Request(LINK);
  ask.timeoutInterval = 15;
  d = await ask.loadJSON();
  if (ask.response.statusCode !== 200) throw new Error("no");
  files.writeString(saved, JSON.stringify(d));
} catch (e) {
  old = true;
  d = files.fileExists(saved) ? JSON.parse(files.readString(saved)) : null;
}

const size = config.widgetFamily || "medium";
const w = new ListWidget();
w.url = HOME;
w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000);

function text(box, words, font, color, lines = 1) {
  const t = box.addText(words);
  t.font = font;
  if (color) t.textColor = new Color(color);
  t.lineLimit = lines;
  t.minimumScaleFactor = 0.7;
  return t;
}

if (!d) {
  text(w, "Can't reach the dashboard. Open it once, then check the link in Settings.", Font.mediumSystemFont(13), null, 5);
} else {
  const c = d.colors;
  const done = d.tasks.filter((t) => t.done).length;
  const left = d.tasks.filter((t) => !t.done);
  const fed = !d.tasks.length ? "Nothing for today" : left.length ? done + " of " + d.tasks.length + " done" : "All done today";
  if (size.startsWith("accessory")) {
    if (d.days && size === "accessoryCircular") {
      const n = text(w, String(d.days.number), Font.boldRoundedSystemFont(24));
      n.centerAlignText();
      text(w, "days", Font.mediumSystemFont(10)).centerAlignText();
    } else {
      if (d.days) text(w, d.days.number ? d.days.number + " " + d.days.words : d.days.words, Font.boldSystemFont(14));
      if (size !== "accessoryInline" || !d.days) text(w, fed, Font.systemFont(13));
      if (size !== "accessoryInline" && left[0]) text(w, left[0].name, Font.systemFont(13));
    }
  } else {
    w.backgroundColor = new Color(c.back);
    const row = w.addStack();
    const a = row.addStack();
    a.layoutVertically();
    if (d.days) {
      if (d.days.number) text(a, String(d.days.number), Font.heavyRoundedSystemFont(46), c.accent);
      text(a, d.days.words, Font.semiboldSystemFont(14), c.ink, 2);
      a.addSpacer(6);
    }
    text(a, fed, Font.semiboldSystemFont(13), c.ink);
    if (d.slept) text(a, "Slept " + d.slept, Font.systemFont(12), c.mute);
    if (old) text(a, "Offline", Font.systemFont(11), c.mute);
    if (size !== "small") {
      row.addSpacer(18);
      const b = row.addStack();
      b.layoutVertically();
      for (const t of left.slice(0, size === "large" ? 8 : 4)) {
        text(b, t.name, Font.mediumSystemFont(13), c.ink);
        b.addSpacer(4);
      }
      if (!left.length) text(b, "Everyone is full. Go rest!", Font.mediumSystemFont(13), c.ink, 2);
      if (d.next) {
        b.addSpacer(4);
        text(b, d.next.when, Font.semiboldSystemFont(12), c.accent);
        text(b, d.next.title, Font.systemFont(12), c.mute);
      }
      row.addSpacer();
    }
  }
}

if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
`;

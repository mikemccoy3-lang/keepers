"use strict";
/* ---------- Storage: everything lives in one saved object on this phone ---------- */
const KEY = "keepers";
const COLORS = { Quotes: "#343B45", Lessons: "#0F5C66", Notes: "#2B6470", Stories: "#343B45", Dilemmas: "#343B45", Cases: "#343B45", Fitness: "#C8371F", Habits: "#1F5FBF", Money: "#1E6B45", AI: "#5A3FB0", Leadership: "#8A4B08", Marriage: "#A52A5B" };
const EXTRA = ["#2B6470", "#7A3B2E", "#3D4F8F", "#5B5F1E", "#6B3A78"];
const fresh = () => ({ v: 1, cards: [], edits: {}, hidden: {}, kept: {}, stashes: [], seen: {}, day: null, perDay: 10, off: [], lastBackup: null, mix: 0, action: null, log: [], weeks: {}, remind: "07:00", nudged: "", stories: {}, dilemmas: {}, cases: {} }); // kept = your favorites, stashes = folders inside them;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const obj = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const strs = x => (Array.isArray(x) ? x.filter(s => typeof s === "string" && s.trim()) : []);

function cleanCard(c) {
  const t = k => (typeof c?.[k] === "string" ? c[k].trim() : "");
  return { title: t("title"), idea: t("idea"), topic: t("topic") || "General", source: t("source"), link: safeLink(t("link")) };
}
function safeLink(s) {
  if (!s) return "";
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); return /^https?:$/.test(u.protocol) ? u.href : ""; } catch { return ""; }
}
const folders = x => [...new Set(strs(x))].filter(s => s !== "Favorites"); // everything saved is a favorite now, so the old folder of that name isn't needed
function normalize(raw) { // makes saved or restored data safe to use
  const r = obj(raw), s = fresh();
  s.cards = (Array.isArray(r.cards) ? r.cards : []).filter(c => typeof c?.id === "string" && c.title && c.idea).map(c => ({ id: c.id, ...cleanCard(c) }));
  for (const [k, v] of Object.entries(obj(r.edits))) s.edits[k] = cleanCard(v);
  s.hidden = obj(r.hidden); s.seen = obj(r.seen);
  s.stashes = Array.isArray(r.stashes) ? folders(r.stashes) : [];
  for (const [k, v] of Object.entries(obj(r.kept))) if (v && typeof v === "object") s.kept[k] = { at: typeof v.at === "string" ? v.at : dayKey(), stashes: folders(v.stashes), note: typeof v.note === "string" ? v.note : "" };
  if (r.day && Array.isArray(r.day.ids)) {
    const old = strs(r.day.review), ids = strs(r.day.ids), at = r.day.at | 0; // older versions brought saved cards back for review, so drop any still in today's set
    s.day = { date: r.day.date, ids: ids.filter(id => !old.includes(id)), at: at - ids.slice(0, at).filter(id => old.includes(id)).length, done: !!r.day.done };
  }
  s.perDay = [5, 10, 15, 20].includes(r.perDay) ? r.perDay : 10;
  s.off = strs(r.off); s.lastBackup = typeof r.lastBackup === "string" ? r.lastBackup : null;
  s.mix = r.mix | 0;
  if (typeof r.action?.text === "string" && typeof r.action.date === "string") s.action = { id: String(r.action.id), text: r.action.text, date: r.action.date }; // the one thing you said you'd try
  s.log = (Array.isArray(r.log) ? r.log : []).filter(x => typeof x?.text === "string" && typeof x.date === "string").map(x => ({ date: x.date, text: x.text, did: !!x.did })).slice(-400);
  for (const [k, v] of Object.entries(obj(r.weeks))) if (typeof v === "string") s.weeks[k] = v; // answers to the weekly question
  if (/^\d\d:\d\d$/.test(r.remind)) s.remind = r.remind;
  if (typeof r.nudged === "string") s.nudged = r.nudged;
  for (const [k, v] of Object.entries(obj(r.cases))) if ([0, 1, 2].includes(v)) s.cases[k] = v; // which option you chose
  for (const [k, v] of Object.entries(obj(r.stories))) if ([0, 1, 2, 3].includes(v)) s.stories[k] = v; // best quiz score
  for (const [k, v] of Object.entries(obj(r.dilemmas))) if (Array.isArray(v) && [0, 1, 2].includes(v[0]) && [0, 1].includes(v[1])) s.dilemmas[k] = [v[0], v[1]]; // your choice, and whether you stuck with it
  return s;
}
let S, damaged = false;
try { S = normalize(JSON.parse(localStorage.getItem(KEY))); }
catch { damaged = true; S = fresh(); try { localStorage.setItem(KEY + "-damaged", localStorage.getItem(KEY)); } catch {} }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast("Couldn't save. Your phone may be out of space. Make a backup now."); return false; }
}

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const view = $("#view"), sheet = $("#sheet");
const longDate = k => new Date(k + "T12:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const daysAgo = n => { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)); };
const newId = () => "u-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function h(tag, props = {}, ...kids) { // builds elements as text, so card content can never run as code
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || (v === false && !k.startsWith("aria-"))) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "color") e.style.setProperty("--c", v);
    else if (k in e && k !== "list") e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}
const ICONS = {
  today: "M4 7h12v13H4zM8 7V4h12v13h-4", add: "M12 5v14M5 12h14", more: "M4 7h16M4 12h16M4 17h16",
  explore: "M12 21v-8M12 13L5 6M12 13l7-7M5 11V6h5M14 6h5v5", share: "M12 15V4M8 8l4-4 4 4M5 12v8h14v-8", heart: "M12 20.5C5 15.5 3 12 3 8.8 3 6 5.2 4 7.7 4 9.5 4 11 4.9 12 6.5 13 4.9 14.5 4 16.3 4 18.8 4 21 6 21 8.8 21 12 19 15.5 12 20.5z", listen: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12", stop: "M6 6h12v12H6z"
};
function icon(name, cls = "") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", cls); p.setAttribute("d", ICONS[name]); s.append(p); return s;
}
let toastTimer;
function toast(msg) { const t = $("#toast"); (sheet.open ? sheet : document.body).append(t); t.textContent = msg; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3200); }

const CASES = window.CASES || [];
const KINDS = {
  stories: { label: "Stories", one: "story", topic: "Stories", items: window.STORIES || [], intro: "Meet the people behind the quotes. About three minutes each, with a quick check you can skip.", card: s => [s.by, s.lesson] },
  dilemmas: { label: "Dilemmas", one: "dilemma", topic: "Dilemmas", items: window.DILEMMAS || [], intro: "Everyday choices with no clean answer. Pick one, hear the other side, then see if you'd stick with it.", card: d => [d.title, d.question] },
  cases: { label: "Cases", one: "case", topic: "Cases", items: CASES, intro: "Step into a real business decision. Make your call, then see what happened.", card: c => [c.title, c.lesson] }
};
// What you learn in Explore becomes a card only once you save it, so nothing is given away early.
const EXPLORE_CARDS = Object.entries(KINDS).flatMap(([kind, K]) => K.items.map(x => ({ id: `${kind}-${x.id}`, topic: K.topic, title: K.card(x)[0], idea: K.card(x)[1], source: x.source || "", link: "" })));
const exploreKind = id => Object.keys(KINDS).find(k => id.startsWith(k + "-"));
const allCards = () => [...[...window.STARTER_CARDS, ...EXPLORE_CARDS.filter(c => S.kept[c.id])].map(c => (S.edits[c.id] ? { id: c.id, ...S.edits[c.id] } : c)), ...S.cards].filter(c => !S.hidden[c.id]);
const topics = () => [...new Set([...Object.keys(COLORS), ...allCards().map(c => c.topic)])].filter(t => allCards().some(c => c.topic === t));
const colorOf = t => COLORS[t] || EXTRA[[...t].reduce((n, ch) => n + ch.codePointAt(0), 0) % EXTRA.length];
const isQuote = c => c.topic === "Quotes";
const isNote = c => c.topic === "Notes";
const isLesson = c => c.topic === "Lessons";
const kindOf = c => (isLesson(c) ? "Lesson" : exploreKind(c.id) ? `From a ${KINDS[exploreKind(c.id)].one}` : c.topic);
const hash = t => [...t].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) >>> 0, 7);
const QUOTE_COLORS = ["#343B45", "#1F4E79", "#6B2D2A", "#1E5A48", "#4A3A78", "#6A4510"];
const cardColor = c => (isQuote(c) ? QUOTE_COLORS[hash(c.title) % QUOTE_COLORS.length] : colorOf(c.topic)); // each person keeps one color
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Choosing the day's cards ---------- */
function spread(list, n) { // at most 2 from one person, never back to back when avoidable
  const count = {}, first = [], extra = [];
  for (const c of list) ((count[c.title] = (count[c.title] || 0) + 1) <= 2 ? first : extra).push(c);
  const pool = [...first, ...extra].slice(0, n), out = [];
  while (pool.length) { const i = pool.findIndex(c => c.title !== out.at(-1)?.title); out.push(pool.splice(Math.max(0, i), 1)[0]); }
  return out;
}
function pick(n, skip) { // favorites are never dealt again. They wait in Favorites.
  const pool = allCards().filter(c => !skip.has(c.id) && !S.off.includes(c.topic));
  const mine = pool.filter(c => c.id.startsWith("u-") && !S.seen[c.id] && !S.kept[c.id]); // your imports come first
  const groups = {};
  for (const c of shuffle(pool.filter(c => !c.id.startsWith("u-") && !S.seen[c.id] && !S.kept[c.id]))) (groups[c.topic] ||= []).push(c);
  if (groups.Quotes) { // lean a little toward the people you save most
    const saved = {}; for (const c of allCards()) if (isQuote(c) && S.kept[c.id]) saved[c.title] = (saved[c.title] || 0) + 1;
    groups.Quotes = groups.Quotes.map(c => [Math.random() ** (1 / (1 + Math.min(3, saved[c.title] || 0))), c]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const mixed = [], order = shuffle(Object.keys(groups));
  while (order.some(t => groups[t].length)) for (const t of order) if (groups[t].length) mixed.push(groups[t].shift()); // one per topic, round and round
  const old = pool.filter(c => S.seen[c.id] && !S.kept[c.id]).sort((a, b) => (S.seen[a.id] < S.seen[b.id] ? -1 : 1)); // nothing new left: oldest first
  const ready = [...mine, ...mixed, ...old];
  const isBuiltInLesson = c => isLesson(c) && !c.id.startsWith("u-");
  const lessons = ready.filter(isBuiltInLesson), ideas = ready.filter(c => !isQuote(c) && !isBuiltInLesson(c));
  // Quotes lead. In 10 cards, 1 is a lesson and 1 is a life tip, plus up to 4 in 10 when you've imported some of your own.
  const imported = mine.filter(c => !isQuote(c)).length;
  const quotes = spread(ready.filter(isQuote), n);
  let nl = n > 12 ? 2 : 1, nt = Math.max(1, Math.round(n / 10));
  if (n <= 5 && nt && lessons.length && ideas.length) Math.random() < 0.5 ? (nl = 0) : (nt = 0); // short days get one or the other
  nl = Math.min(lessons.length, Math.max(nl, n - quotes.length - ideas.length)); // fill in when other topics are off
  const ni = Math.max(n - nl - quotes.length, Math.min(ideas.length, Math.max(nt, Math.min(imported, Math.round(n * 0.4)))));
  const out = quotes.slice(0, Math.max(0, n - ni - nl)), extras = shuffle([...ideas.slice(0, ni), ...lessons.slice(0, nl)]), gap = (out.length + extras.length) / (extras.length || 1);
  extras.forEach((c, i) => out.splice(Math.floor(gap < 2 ? gap * i + gap / 2 : gap * i + 1 + Math.random() * (gap - 1)), 0, c)); // spread through the set, in a different spot each day
  return out.map(c => c.id);
}
const MIX = 4; // raise this when the daily mix changes, and today's cards get re-dealt
function ensureDay() {
  const today = dayKey();
  if (S.day?.date === today && S.mix === MIX) return;
  S.day = { date: today, ids: pick(S.perDay, new Set()), at: 0, done: false };
  S.mix = MIX;
  save();
}
function keep(id, on = true) {
  if (on) { S.kept[id] ||= { at: dayKey(), stashes: [], note: "" }; if (exploreKind(id)) delete S.hidden[id]; }
  else delete S.kept[id];
  save();
}
function toggle(id) { // the Save button. Returns false if you change your mind.
  const on = !S.kept[id];
  if (!on && S.kept[id].note && !confirm("Remove this from Favorites? Your note on it will be deleted too.")) return false;
  keep(id, on); toast(on ? "Saved to Favorites." : "Removed from Favorites."); return true;
}

/* ---------- Read aloud ---------- */
let speaking = null, utter;
function stopSpeech() { speaking = null; window.speechSynthesis?.cancel(); }
function speak(card, onend) {
  if (!window.speechSynthesis) return toast("This browser can't read aloud.");
  speechSynthesis.cancel();
  const token = speaking = {};
  utter = new SpeechSynthesisUtterance(isQuote(card) ? `${card.idea} ${card.title}.${opened.has(card.id) && meaning(card) ? ` In plain English: ${meaning(card)}` : ""}` : `${card.title}. ${card.idea}`);
  utter.lang = "en-US";
  utter.onend = utter.onerror = () => { if (speaking === token) { speaking = null; onend(); } };
  speechSynthesis.speak(utter);
}

/* ---------- What a card says ---------- */
const words = c => (isQuote(c) ? h("blockquote", { className: c.idea.length > 110 ? "quote long" : "quote" }, `\u201C${c.idea}\u201D`) : h("p", { className: isLesson(c) ? "idea lesson" : "idea" }, c.idea));
const face = c => (isQuote(c) ? [words(c), h("h2", { className: "by" }, c.title), simplify(c)] : [h("h2", { className: isLesson(c) ? "headline" : "" }, c.title), words(c)]);
const wording = new Map(window.STARTER_CARDS.map(c => [c.id, c.idea]));
const meaning = c => (isQuote(c) && wording.get(c.id) === c.idea ? window.SIMPLE?.[c.id] : null); // none if you've reworded the quote
const opened = new Set(); // which meanings are showing
function simplify(c) {
  const text = meaning(c); if (!text) return "";
  const box = h("div", { className: "plain", role: "status" }), btn = h("button", { className: "simplify", onclick: () => {
    opened.has(c.id) ? opened.delete(c.id) : opened.add(c.id); draw();
    const card = btn.closest(".card"); if (opened.has(c.id)) card.scrollTop = card.scrollHeight; // long quotes: bring the meaning into view
  } });
  const draw = () => { const on = opened.has(c.id); btn.textContent = on ? "Hide meaning" : "Simplify"; btn.setAttribute("aria-expanded", on); box.replaceChildren(...(on ? [h("b", {}, "In plain English"), h("p", {}, text)] : [])); };
  draw();
  return h("div", { className: "simple" }, box, btn);
}

/* ---------- One small action ---------- */
const actionFor = id => window.ACTIONS?.[id] || (allCards().find(c => c.id === id && isLesson(c))?.idea.split("Try it: ")[1] || "").trim();
function actionBox(c) { // shown on life tips and lessons in Today
  if (c.id.startsWith("u-") || S.edits[c.id] || !actionFor(c.id)) return "";
  const btn = h("button", { className: "simplify", onclick: () => {
    const on = S.action?.id === c.id;
    S.action = on ? null : { id: c.id, text: actionFor(c.id), date: dayKey() }; save();
    document.querySelectorAll(".doit button").forEach(b => b.sync()); toast(on ? "Okay, never mind." : "Good. I'll ask how it went tomorrow.");
  } });
  btn.sync = () => { const on = S.action?.id === c.id; btn.textContent = on ? "You're on it" : "I'll do this"; btn.setAttribute("aria-pressed", on); }; btn.sync();
  return h("div", { className: "doit" }, isLesson(c) ? "" : h("p", {}, h("b", {}, "Try this today: "), actionFor(c.id)), btn);
}
function renderCheck() { // the day after you take one on
  view.className = "play";
  const a = S.action, finish = (did, msg) => () => { S.log.push({ date: a.date, text: a.text, did }); S.action = null; save(); show("today"); toast(msg); };
  view.replaceChildren(h("header", { className: "top" }, h("h1", {}, "How did it go?")),
    h("article", { className: "card check", color: "#1E5A48" }, h("p", { className: "kind" }, "You said you'd do this"), h("p", { className: "takeaway" }, a.text),
      h("div", { className: "choices" }, h("button", { onclick: finish(true, "Nice work.") }, h("b", {}, "I did it")),
        h("button", { onclick: () => { a.date = dayKey(); save(); show("today"); toast("Okay. I'll ask again tomorrow."); } }, h("b", {}, "Not yet, I'll try today")),
        h("button", { onclick: finish(false, "No problem. On to the next one.") }, h("b", {}, "Let it go")))));
}

/* ---------- Share a card as a picture ---------- */
function makePicture(c) {
  const W = 1080, H = 1350, pad = 96, cv = h("canvas", { width: W, height: H }), g = cv.getContext("2d"), sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const quote = isQuote(c), body = quote ? `\u201C${c.idea}\u201D` : c.idea;
  const wrap = (text, font) => { g.font = font; const out = [];
    for (const line of text.split("\n")) { let cur = ""; for (const word of line.split(" ")) { const next = cur ? cur + " " + word : word; if (cur && g.measureText(next).width > W - pad * 2) { out.push(cur); cur = word; } else cur = next; } out.push(cur); }
    return out; };
  let size = quote ? 92 : 50, lines, head, tall;
  const headSize = () => (quote ? Math.max(34, size * 0.52) : Math.max(44, size * 1.4)), headFont = () => `700 ${headSize()}px ${sans}`, bodyFont = () => `${quote ? 750 : 400} ${size}px ${sans}`;
  do { size -= 2; lines = wrap(body, bodyFont()); head = c.topic === "Notes" ? [] : wrap(c.title, headFont()); tall = lines.length * size * 1.3 + head.length * headSize() * 1.25 + 50; }
  while (size > 20 && (tall > H - pad * 2 - 60 || lines.some(l => g.measureText(l).width > W - pad * 2 && size > 40)));
  g.fillStyle = cardColor(c); g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textBaseline = "top";
  let y = Math.max(pad, (H - tall) / 2);
  const put = (rows, font, step) => { g.font = font; for (const r of rows) { g.fillText(r, pad, y); y += step; } };
  if (quote) { put(lines, bodyFont(), size * 1.3); y += 50; put(head, headFont(), headSize() * 1.25); }
  else { put(head, headFont(), headSize() * 1.25); y += head.length ? 50 : 0; put(lines, bodyFont(), size * 1.3); }
  return cv;
}
async function shareCard(c) { // made in one go, because iPhones only allow sharing straight after a tap
  const data = atob(makePicture(c).toDataURL("image/png").split(",")[1]), file = new File([Uint8Array.from(data, ch => ch.charCodeAt(0))], "keepers-card.png", { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { download(file); toast("Picture saved to your downloads."); }
  } catch (e) { if (e.name !== "AbortError") toast("Couldn't share that. Try again."); }
}
function download(file) { const a = h("a", { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const shareBtn = get => h("button", { className: "btn square", "aria-label": "Share as a picture", onclick: () => { const c = get(); if (c) shareCard(c); } }, icon("share"));

/* ---------- Weekly look back ---------- */
const weekKey = (back = 0) => daysAgo(new Date().getDay() + back * 7); // the Sunday that started the week
function renderWeek() {
  view.className = "week";
  const since = daysAgo(6), key = weekKey(), n = Math.round(new Date(key + "T12:00").getTime() / 6048e5), Q = window.QUESTIONS || [];
  const saved = allCards().filter(c => S.kept[c.id]?.at >= since).sort((a, b) => S.kept[b.id].at.localeCompare(S.kept[a.id].at)), tried = S.log.filter(x => x.date >= since), before = S.weeks[weekKey(1)];
  const back = () => show("week"), answer = h("textarea", { value: S.weeks[key] || "", maxLength: 2000, placeholder: "A sentence is plenty.", oninput: e => { if (e.target.value.trim()) S.weeks[key] = e.target.value; else delete S.weeks[key]; save(); } });
  view.replaceChildren(h("button", { className: "back", onclick: () => show("favorites") }, "Favorites"), h("h1", {}, "Your week"),
    h("label", { className: "field big" }, Q.length ? Q[n % Q.length] : "How was your week?", answer),
    before ? h("div", { className: "note" }, h("b", {}, "Last week you wrote"), h("p", { className: "pre" }, before)) : "",
    h("h2", {}, `Saved in the last 7 days, ${saved.length}`),
    saved.length ? h("button", { className: "btn main wide", onclick: () => reflect("Your week", saved.map(c => c.id), back) }, icon("heart", "fillable"), saved.length === 1 ? "Reflect on this card" : `Reflect on these ${saved.length}`) : h("p", { className: "soft" }, "Nothing saved this week. That's fine."),
    saved.length ? h("ul", { className: "list" }, saved.map(c => cardRow(c, back))) : "",
    h("h2", {}, "What you tried"),
    tried.length ? h("div", { className: "note" }, h("b", {}, `You did ${tried.filter(x => x.did).length} of ${tried.length}`), h("ul", { className: "tried" }, tried.map(x => h("li", {}, `${x.text} ${x.did ? "Done." : "Let go."}`))))
      : h("p", { className: "soft" }, "Tap I'll do this on a tip or lesson in Today, and it'll show up here."),
    h("h2", {}, "Before you go"), h("p", { className: "soft" }, S.lastBackup ? `Last backup: ${longDate(S.lastBackup)}.` : "You haven't made a backup yet."), h("button", { className: "btn wide", onclick: backup }, "Back up now"));
}

/* ---------- Quick add ---------- */
function parseQuick(text) { // "Quote" - Name becomes a quote, anything else becomes a note. Leave a blank line between them.
  const blocks = [];
  for (const b of text.replace(/\r/g, "").trim().split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)) /^[\u2014\u2013-]{1,2}\s*[^\s\u2014\u2013-][^\n]{0,80}$/.test(b) && blocks.length ? (blocks[blocks.length - 1] += "\n" + b) : blocks.push(b);
  return blocks.map(all => {
    const bare = s => s.trim().replace(/^["\u201C]\s*|\s*["\u201D]$/g, "").trim(), note = { title: "My note", idea: all, topic: "Notes", source: "" };
    const name = s => { const [, who, rest] = s.trim().match(/^([^,(]+(?:, (?:Jr|Sr|PhD|MD)\.?)?)[,(]?\s*(.*)$/s) || [, s, ""]; return { title: who.trim(), source: rest.replace(/\)$/, "").trim() }; };
    let m = all.match(/^(.+)\n\s*[\u2014\u2013-]{1,2}\s*([^\n]{2,80})$/s) || all.match(/^(["\u201C].+["\u201D])\s*(?:[\u2014\u2013-]{1,2}|by )?\s*([^\n]{2,80})$/s) || all.match(/^(.+[^\s])\s+(?:[\u2014\u2013]|--?)\s*((?:[A-Z][\w.'\u2019]*|of|the|de|von|van)(?: (?:[A-Z][\w.'\u2019]*|of|the|de|von|van)){1,4}(?:, (?:Jr|Sr)\.?)?)$/s);
    if (m) return { quote: { idea: bare(m[1]), topic: "Quotes", ...name(m[2]) }, note, isNote: false };
    const quoted = /^["\u201C][^"\u201C\u201D]+["\u201D]$/.test(all);
    return { quote: { title: "Unknown", idea: bare(all), topic: "Quotes", source: "" }, note, isNote: !quoted };
  });
}
function quickAdd() {
  const flips = {}, list = h("div", { className: "found", role: "status" }), btn = h("button", { className: "btn main wide", disabled: true }, "Save");
  const box = h("textarea", { "aria-label": "Paste or type a quote or a thought", placeholder: "Paste a quote with who said it, or type a thought", maxLength: 8000, oninput: () => draw() });
  const rows = () => parseQuick(box.value).map(r => ({ ...r, isNote: r.isNote !== !!flips[r.note.idea] }));
  function draw() {
    const all = rows(); btn.disabled = !all.length; btn.textContent = all.length > 1 ? `Save all ${all.length}` : "Save";
    list.replaceChildren(...all.map(r => h("div", { className: "setting" }, h("span", {}, r.isNote ? "Note" : `Quote by ${r.quote.title}`, all.length > 1 ? h("small", {}, r.note.idea.slice(0, 50)) : ""),
      h("button", { className: "chip", onclick: () => { flips[r.note.idea] = !flips[r.note.idea]; draw(); } }, r.isNote ? "It's a quote" : "It's a note"))));
  }
  btn.onclick = () => {
    const have = new Set(allCards().map(c => c.idea.toLowerCase())), out = []; let dupes = 0;
    for (const r of rows()) { const c = cleanCard(r.isNote ? r.note : r.quote); if (have.has(c.idea.toLowerCase())) dupes++; else if (c.idea) { have.add(c.idea.toLowerCase()); out.push({ id: newId(), ...c }); } }
    if (!out.length) return toast("You already have that one.");
    S.cards.push(...out); for (const c of out) S.kept[c.id] = { at: dayKey(), stashes: [], note: "" };
    if (!save()) { S.cards = S.cards.filter(c => !out.includes(c)); for (const c of out) delete S.kept[c.id]; return; }
    box.value = ""; draw(); toast((out.length === 1 ? "Saved to Favorites." : `Saved ${out.length} to Favorites.`) + (dupes ? ` Skipped ${dupes} you already have.` : ""));
  };
  return h("section", { className: "note" }, h("b", {}, "Quick add"), h("p", { className: "soft" }, "For more than one, leave a blank line between them."), h("div", { className: "field" }, box), list, btn);
}

/* ---------- Today ---------- */
let tab = "today";
function sourceLine(c) {
  if (!c.source && !c.link) return null;
  if (c.source === "Starter card" && !c.link) return h("p", { className: "src" }, c.source);
  return h("p", { className: "src" }, "Source: ", c.link ? h("a", { href: c.link, target: "_blank", rel: "noopener noreferrer" }, c.source || new URL(c.link).hostname) : c.source);
}
function renderToday() {
  if (S.action && S.action.date < dayKey()) return renderCheck();
  ensureDay();
  const byId = new Map(allCards().map(c => [c.id, c]));
  const D = S.day, cards = D.ids.map(id => byId.get(id)).filter(Boolean);
  let at = Math.min(D.at, cards.length);
  const count = h("span", { className: "count" }), fill = h("i"), deck = h("div", { className: "deck", tabIndex: 0, role: "group", "aria-label": "Today's cards. Swipe, or use the arrow keys." });
  const listenBtn = h("button", { className: "btn", onclick: () => { if (speaking) { stopSpeech(); acts(); } else readFrom(at); } });
  const keepBtn = h("button", { className: "btn main", onclick: () => {
    toggle(cards[at].id); acts();
  } });
  const shareToday = shareBtn(() => cards[at]);
  const row = h("div", { className: "acts" }, shareToday, listenBtn, keepBtn);
  function readFrom(i) { const c = cards[i]; if (!c) return acts(); speak(c, () => { if (tab !== "today" || !deck.isConnected) return; if (i + 1 < cards.length) { go(i + 1); readFrom(i + 1); } else acts(); }); acts(); }
  function acts() {
    const c = cards[at], kept = c && S.kept[c.id];
    listenBtn.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen");
    keepBtn.replaceChildren(icon("heart", "fillable"), kept ? "Saved" : "Save");
    keepBtn.setAttribute("aria-pressed", !!kept);
    shareToday.disabled = listenBtn.disabled = keepBtn.disabled = !c;
  }
  function moved() {
    count.textContent = at < cards.length ? `${at + 1} of ${cards.length}` : "Done";
    fill.style.transform = `scaleX(${cards.length ? Math.min(at + 1, cards.length) / cards.length : 0})`;
    if (cards[at]) S.seen[cards[at].id] = dayKey();
    D.at = at; if (at >= cards.length) { D.done = true; drawEnd(); }
    save(); acts();
  }
  const pos = i => deck.children[i].offsetLeft - deck.children[0].offsetLeft;
  const go = i => deck.scrollTo({ left: pos(i), behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  const end = h("article", { className: "card end" });
  function drawEnd() {
    const kept = cards.filter(c => S.kept[c.id]).length, more = pick(S.perDay, new Set([...D.ids, ...Object.keys(S.kept)]));
    const left = Object.keys(KINDS).filter(nextUp), next = left[new Date().getDate() % (left.length || 1)]; // a different kind each day
    end.replaceChildren(h("h2", {}, cards.length ? "That's it for today." : "No cards to show."),
      h("p", { className: "soft" }, cards.length ? `You read ${cards.length} and saved ${kept}. Fresh cards tomorrow.` : "Turn on a topic in More, or add some cards."),
      new Date().getDay() === 0 ? h("button", { className: "btn main", onclick: () => show("week") }, "Look back at your week") : "",
      more.length ? h("button", { className: "btn", onclick: () => { D.ids.push(...more); D.done = false; D.at = at; save(); renderToday(); } }, `Show ${more.length} more`) : "",
      next ? h("button", { className: "btn", onclick: () => show("explore", `${next}/${nextUp(next).id}`) }, icon("explore"), `Try a ${KINDS[next].one}`) : "");
  }
  const faces = cards.map((c, i) => {
    const a = h("article", { className: "card", color: cardColor(c), "aria-label": `Card ${i + 1}` }, h("p", { className: "kind" }, kindOf(c)), ...face(c), actionBox(c), sourceLine(c) || "");
    return a;
  });
  deck.append(...faces, end); drawEnd();
  let raf;
  deck.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    if (!deck.isConnected) return;
    const step = deck.children[1] ? pos(1) : 1, i = Math.max(0, Math.min(cards.length, Math.round(deck.scrollLeft / step)));
    if (i !== at) { at = i; moved(); }
  }); }, { passive: true });
  deck.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(Math.max(0, Math.min(cards.length, at + d))); } });
  view.replaceChildren(h("header", { className: "top" }, h("h1", {}, new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })), count), h("div", { className: "bar" }, fill), deck, row);
  deck.scrollLeft = pos(at); moved();
}

/* ---------- Explore: stories, dilemmas and cases ---------- */
const nextUp = kind => KINDS[kind].items.find(x => !(x.id in S[kind]));
const SCALES = {
  cases: [["b", "Bold", "c", "Careful"], ["l", "Long game", "q", "Quick results"], ["p", "People first", "n", "Numbers first"]],
  dilemmas: [["t", "Truth", "k", "Kindness"], ["l", "Loyalty", "f", "Fairness"], ["m", "Mercy", "r", "Rules"]]
};
function leanings(kind) { // counts how many of your choices leaned each way
  const picked = KINDS[kind].items.filter(x => x.id in S[kind]).map(x => x.options[kind === "cases" ? S.cases[x.id] : S.dilemmas[x.id][0]][2]);
  return SCALES[kind].map(([a, A, b, B]) => ({ A, B, a: picked.filter(t => t.includes(a)).length, b: picked.filter(t => t.includes(b)).length }));
}
let section = "stories";
function renderExplore(arg = section) { // "cases" opens a section, "cases/ford" opens one item
  const [kind, id] = arg.split("/"), K = KINDS[kind], item = id && K.items.find(x => x.id === id);
  section = kind;
  if (item) return PLAY[kind](item);
  const done = K.items.filter(x => x.id in S[kind]), next = nextUp(kind), start = x => show("explore", `${kind}/${x.id}`);
  const about = x => (kind === "stories" ? `${x.by}. ${x.place}` : kind === "dilemmas" ? x.area : `${x.kind}, ${x.place}`);
  view.replaceChildren(h("h1", {}, "Explore"),
    h("div", { className: "chips", role: "group", "aria-label": "Sections" }, Object.entries(KINDS).map(([k, v]) => h("button", { className: "chip", "aria-pressed": k === kind, onclick: () => show("explore", k) }, v.label))),
    h("p", { className: "soft intro" }, K.intro),
    next ? h("article", { className: "card next", color: next.color }, h("p", { className: "kind" }, done.length ? "Up next" : "Start here"), h("h2", { className: "headline" }, next.title), h("p", {}, about(next)), h("button", { className: "go", onclick: () => start(next) }, `Start this ${K.one}`))
      : h("p", { className: "note" }, `You've finished all ${K.items.length}. Open any of them to read it again.`),
    ...(SCALES[kind] ? [h("h2", {}, kind === "cases" ? "How you decide" : "What you lean on"),
      done.length < 3 ? h("p", { className: "soft" }, `Finish 3 ${kind} to see your patterns. ${done.length} done so far.`)
        : h("div", { className: "note" }, ...leanings(kind).map(s => h("div", { className: "lean" }, h("p", {}, h("b", {}, s.A), h("span", {}, `${s.a} to ${s.b}`), h("b", {}, s.B)), h("div", { className: "split", "aria-hidden": "true" }, h("i", { style: `flex:${s.a}` }), h("i", { style: `flex:${s.b}` })))),
          h("p", { className: "soft" }, `From ${done.length} ${kind}. ${kind === "cases" ? `You made the same call as the real person in ${done.filter(x => S.cases[x.id] === x.real).length}.` : `You changed your mind in ${done.filter(x => !S.dilemmas[x.id][1]).length} when the facts changed.`} These are patterns, not grades.`))] : []),
    h("h2", {}, `All ${kind}, ${done.length} of ${K.items.length} done`),
    h("ul", { className: "list" }, K.items.map(x => h("li", {}, h("button", { className: "row", color: x.color, onclick: () => start(x) }, h("i"), h("b", {}, x.title), h("span", {}, `${about(x)}${x.id in S[kind] ? ". Done" : ""}`))))));
}
// Walks through an item one screen at a time. Each step: { kind, title, body, main } where main is the blue button's label ("" for none).
function play(kind, item, steps, step) {
  view.className = "play";
  const last = steps.length - 1, cardId = `${kind}-${item.id}`;
  function draw(focus) {
    stopSpeech();
    const now = steps[step](), head = h("h2", { className: "headline", tabIndex: -1 }, now.title), body = now.body.filter(Boolean), following = nextUp(kind);
    if (step === last) body.push(following ? h("button", { className: "go", onclick: () => show("explore", `${kind}/${following.id}`) }, `Next ${KINDS[kind].one}`) : "", item.source ? h("p", { className: "src" }, `Source: ${item.source}`) : "");
    const card = h("article", { className: "card", color: item.color }, h("p", { className: "kind" }, now.kind), head, ...body);
    const text = () => body.filter(e => e && !e.matches(".go")).flatMap(e => (e.matches(".facts, .choices") ? [...e.children] : [e])).map(e => (e.children.length > 1 ? [...e.children].map(x => x.textContent).join(". ") : e.textContent)).join(" ");
    const listen = h("button", { className: "btn", onclick: () => { if (speaking) stopSpeech(); else speak({ id: "", topic: "", title: now.title, idea: text() }, label); label(); } });
    const label = () => listen.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen"); label();
    const main = step === last ? h("button", { className: "btn main", "aria-pressed": !!S.kept[cardId], onclick: () => { if (toggle(cardId)) draw(); } }, icon("heart", "fillable"), S.kept[cardId] ? "Saved" : "Save")
      : now.main ? h("button", { className: "btn main", onclick: () => go(1) }, now.main) : "";
    view.replaceChildren(h("header", { className: "top" }, h("button", { className: "back", onclick: () => show("explore", kind) }, `All ${kind}`), h("span", { className: "count" }, `${step + 1} of ${steps.length}`)),
      h("div", { className: "bar" }, h("i", { style: `transform:scaleX(${(step + 1) / steps.length})` })), card,
      h("div", { className: "acts" }, step ? h("button", { className: "btn", onclick: () => go(-1) }, "Back") : "", listen, main));
    if (focus) head.focus({ preventScroll: true });
  }
  const go = d => { step += d; draw(true); };
  play.go = go; play.draw = draw; play.toEnd = () => { step = last; draw(true); };
  if (step < 0) step = last;
  draw();
}
const para = (text, lead) => h("p", { className: "idea lesson" }, lead ? h("b", {}, lead + " ") : "", text);
const choices = (options, chosen, pickOne) => h("div", { className: "choices" }, options.map(([label, why, i]) => h("button", { "aria-pressed": chosen === i, onclick: () => pickOne(i) }, h("b", {}, label), why ? h("span", {}, why) : "")));
const inOrder = options => options.map((o, i) => [o[0], o[1], i]);
const PLAY = {
  cases(c) {
    const mine = () => c.options[S.cases[c.id]], shift = c.real + 3 - [1, 0, 2][CASES.indexOf(c) % 3]; // mixes the order, so the real choice isn't always last
    play("cases", c, [
      () => ({ kind: `The situation: ${c.place}`, title: c.title, body: [para(c.situation)], main: "Next" }),
      () => ({ kind: "The idea", title: c.idea[0], body: [para(c.idea[1])], main: "Next" }),
      () => ({ kind: "The numbers", title: "What you know", body: [h("dl", { className: "facts" }, c.facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))))], main: "Your call" }),
      () => ({ kind: "Your call", title: c.ask, body: [choices([0, 1, 2].map(n => (n + shift) % 3).map(i => inOrder(c.options)[i]), S.cases[c.id], i => { S.cases[c.id] = i; save(); play.go(1); })] }),
      () => ({ kind: "What happened", title: S.cases[c.id] === c.real ? "You made the same call" : "They went another way", body: [para(mine()[3], `You chose: ${mine()[0]}.`), para(c.happened, "What happened:")], main: "Next" }),
      () => ({ kind: "The lesson", title: "What to take with you", body: [h("p", { className: "takeaway" }, c.lesson)] })
    ], c.id in S.cases ? -1 : 0);
  },
  stories(s) {
    let guess; const answers = [], quotes = allCards().filter(c => isQuote(c) && c.title === s.by).map(c => c.id);
    const quizStep = (q, n) => () => {
      const a = answers[n], done = a !== undefined;
      return { kind: `Quick check, ${n + 1} of ${s.quiz.length}`, title: q[0], main: done ? "Next" : "Skip", body: [
        h("div", { className: "choices" }, q[1].map((label, i) => h("button", { className: done && i === q[2] ? "right" : "", disabled: done, "aria-pressed": a === i, onclick: () => { answers[n] = i; play.draw(true); } }, h("b", {}, label), done && i === q[2] ? h("span", {}, "Correct answer") : done && a === i ? h("span", {}, "Your answer") : ""))),
        done ? h("p", { className: "idea lesson after", role: "status" }, h("b", {}, a === q[2] ? "That's right. " : "Not quite. "), q[3]) : ""] };
    };
    play("stories", s, [
      () => ({ kind: `${s.by}: ${s.place}`, title: s.open[0], body: [para(s.open[1])], main: "Next" }),
      () => ({ kind: "Step into it", title: s.ask, body: [choices(inOrder(s.options), guess, i => { guess = i; play.go(1); })], main: "Skip" }),
      () => ({ kind: guess === undefined ? "What happened" : guess === s.real ? "You'd have done the same" : "It went another way", title: s.did[0], body: [para(s.did[1])], main: "Next" }),
      () => ({ kind: "What came next", title: s.close[0], body: [para(s.close[1])], main: "Next" }),
      ...s.quiz.map(quizStep),
      () => {
        const right = s.quiz.filter((q, n) => answers[n] === q[2]).length, tried = answers.filter(a => a !== undefined).length;
        S.stories[s.id] = Math.max(S.stories[s.id] || 0, right); save();
        return { kind: tried ? `The lesson. You got ${right} of ${tried}.` : "The lesson", title: `What ${s.by} leaves you`, body: [h("p", { className: "takeaway" }, s.lesson),
          quotes.length ? h("button", { className: "go", onclick: () => reflect(s.by, quotes, () => show("explore", `stories/${s.id}`)) }, `Read ${quotes.length} quotes`) : ""] };
      }
    ], s.id in S.stories ? -1 : 0);
  },
  dilemmas(d) {
    let pickd = S.dilemmas[d.id]?.[0], stayed = S.dilemmas[d.id]?.[1];
    const settle = v => { stayed = v; S.dilemmas[d.id] = [pickd, v]; save(); play.go(1); };
    play("dilemmas", d, [
      () => ({ kind: d.area, title: d.title, body: [para(d.situation)], main: "Your call" }),
      () => ({ kind: "No perfect answer", title: d.ask, body: [choices(inOrder(d.options), pickd, i => { pickd = i; play.go(1); })] }),
      () => ({ kind: "The other side", title: "The best case against it", body: [para(d.options[pickd][0].replace(/[."]*$/, m => (m.includes('"') ? '"' : "")), "You chose:"), para(d.options[pickd][3])], main: "Next" }),
      () => ({ kind: "One more fact", title: "Would you still do it?", body: [para(d.twist), choices([["Yes, same choice", "", 1], ["No, I'd change it", "", 0]], stayed, settle)] }),
      () => ({ kind: "Think it over", title: stayed ? "You held your ground" : "You changed your mind", body: [h("p", { className: "soften" }, stayed ? "The new fact didn't move you. That tells you what mattered most here." : "One fact was enough to move you. That tells you what mattered most here."), h("p", { className: "takeaway" }, d.question)] })
    ], d.id in S.dilemmas ? -1 : 0);
  }
};

/* ---------- Favorites ---------- */
const cardRow = (c, changed) => h("li", {}, h("button", { className: "row", color: cardColor(c), onclick: () => openCard(c.id, changed) }, h("i"), h("b", {}, isQuote(c) || isNote(c) ? c.idea : c.title), h("span", {}, [isQuote(c) ? c.title : c.topic, ...(S.kept[c.id]?.stashes || []), S.kept[c.id]?.note && "Has a note"].filter(Boolean).join(", "))));
const lib = { q: "", scope: "kept", topic: "" };
function renderFavorites() {
  const list = h("ul", { className: "list" }), info = h("p", { className: "soft", role: "status" }), go = h("button", { className: "btn main wide" });
  const folders = h("div", { className: "chips", role: "group", "aria-label": "Folders" }), tops = h("div", { className: "chips", role: "group", "aria-label": "Types" });
  const every = h("button", { className: "btn wide", onclick: () => { lib.scope = lib.scope === "all" ? "kept" : "all"; lib.topic = ""; draw(); view.scrollTop = 0; } });
  const week = h("button", { className: "btn wide", onclick: () => show("week") }, "Look back at your week"), title = h("h1", {}), chip = (label, on, fn) => h("button", { className: "chip", "aria-pressed": on, onclick: fn }, label);
  function draw() {
    if (lib.scope[0] === "#" && !S.stashes.includes(lib.scope.slice(1))) lib.scope = "kept";
    const all = lib.scope === "all", cards = allCards(), inScope = cards.filter(c => all || (S.kept[c.id] && (lib.scope === "kept" || S.kept[c.id].stashes.includes(lib.scope.slice(1)))));
    title.textContent = all ? "Every card" : "Favorites"; every.textContent = all ? "Back to Favorites" : "Browse every card";
    folders.hidden = all || !S.stashes.length;
    folders.replaceChildren(...[["kept", "All folders"], ...S.stashes.map(s => ["#" + s, s])].map(([v, l]) => chip(l, lib.scope === v, () => { lib.scope = v; draw(); })));
    const types = topics().filter(t => inScope.some(c => c.topic === t));
    if (lib.topic && !types.includes(lib.topic)) lib.topic = "";
    tops.hidden = types.length < 2;
    tops.replaceChildren(chip("All", !lib.topic, () => { lib.topic = ""; draw(); }), ...types.map(t => chip(t, lib.topic === t, () => { lib.topic = t; draw(); })));
    const words = lib.q.toLowerCase().split(/\s+/).filter(Boolean);
    const found = inScope.filter(c => {
      if (lib.topic && c.topic !== lib.topic) return false;
      const text = `${c.title} ${c.idea} ${c.source} ${c.topic} ${S.kept[c.id]?.note || ""}`.toLowerCase();
      return words.every(w => text.includes(w));
    }).sort((a, b) => (S.kept[b.id]?.at || "").localeCompare(S.kept[a.id]?.at || "") || isQuote(b) - isQuote(a) || isLesson(b) - isLesson(a));
    info.textContent = found.length ? `${found.length} ${found.length === 1 ? "card" : "cards"}`
      : words.length ? "No matches. Try fewer words, or browse every card."
      : lib.scope === "kept" ? "Nothing saved yet. Tap Save on any card and it'll wait for you here."
      : "This folder is empty. Open a favorite to add it here.";
    week.hidden = all; go.hidden = all || !found.length; go.replaceChildren(icon("heart", "fillable"), found.length === 1 ? "Reflect on this card" : `Reflect on these ${found.length}`);
    go.onclick = () => reflect(lib.scope[0] === "#" ? lib.scope.slice(1) : "Favorites", found.map(c => c.id), () => show("favorites"));
    list.replaceChildren(...found.map(c => cardRow(c, draw)));
  }
  const search = h("input", { className: "search", type: "search", placeholder: "Search", "aria-label": "Search your cards", value: lib.q, oninput: e => { lib.q = e.target.value; draw(); } });
  view.replaceChildren(title, go, week, search, tops, folders, h("div", { className: "wide" }, info), list, every); draw();
}
// Reads a set of cards one at a time, at your own pace.
function reflect(name, ids, leave) {
  view.className = "play"; let at = 0;
  function draw(focus) {
    stopSpeech();
    const byId = new Map(allCards().map(c => [c.id, c])), cards = ids.map(id => byId.get(id)).filter(Boolean);
    if (!cards.length) return leave();
    at = Math.max(0, Math.min(at, cards.length - 1));
    const c = cards[at], k = S.kept[c.id], step = d => () => { at += d; draw(true); };
    const listen = h("button", { className: "btn", onclick: () => { if (speaking) stopSpeech(); else speak(c, label); label(); } });
    const label = () => listen.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen"); label();
    const card = h("article", { className: "card", color: cardColor(c), tabIndex: -1, "aria-label": `Card ${at + 1} of ${cards.length}` }, h("p", { className: "kind" }, kindOf(c)), ...face(c),
      k?.note ? h("div", { className: "mine" }, h("b", {}, "Your note"), h("p", {}, k.note)) : "",
      h("div", { className: "mini" }, k ? h("button", { className: "simplify", onclick: () => openCard(c.id, draw, true) }, k.note ? "Edit note" : "Add a note")
        : h("button", { className: "simplify", onclick: () => { toggle(c.id); draw(); } }, "Save to Favorites"), h("button", { className: "simplify", onclick: () => shareCard(c) }, "Share")),
      sourceLine(c) || "");
    view.replaceChildren(h("header", { className: "top" }, h("button", { className: "back", onclick: leave }, "Done"), h("b", {}, name), h("span", { className: "count" }, `${at + 1} of ${cards.length}`)),
      h("div", { className: "bar" }, h("i", { style: `transform:scaleX(${(at + 1) / cards.length})` })), card,
      h("div", { className: "acts" }, at ? h("button", { className: "btn", onclick: step(-1) }, "Back") : "", listen, at < cards.length - 1 ? h("button", { className: "btn main", onclick: step(1) }, "Next") : h("button", { className: "btn main", onclick: leave }, "Done")));
    if (focus === true) card.focus({ preventScroll: true });
  }
  draw(); view.scrollTop = 0;
}
function openSheet(...kids) { sheet.replaceChildren(h("div", { className: "in" }, ...kids)); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const closeBtn = () => h("button", { className: "btn", onclick: () => sheet.close() }, "Close");
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener("close", () => { stopSpeech(); document.body.append($("#toast")); });

function openCard(id, changed, writing) {
  const c = allCards().find(x => x.id === id); if (!c) return sheet.close();
  const again = () => { changed(); openCard(id, changed); };
  const note = h("textarea", { value: S.kept[id]?.note || "", maxLength: 2000, placeholder: "What does this mean to you?", oninput: e => { if (!S.kept[id]) return; S.kept[id].note = e.target.value.trim() ? e.target.value : ""; save(); }, onchange: () => changed() });
  const k = S.kept[id];
  const listen = h("button", { className: "btn", onclick: () => { if (speaking) stopSpeech(); else speak(c, label); label(); } });
  const label = () => listen.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen"); label();
  openSheet(h("div", { className: "head" }, h("b", {}, k ? "In your Favorites" : "Not saved"), closeBtn()),
    h("article", { className: "card", color: cardColor(c) }, h("p", { className: "kind" }, kindOf(c)), ...face(c), sourceLine(c)),
    h("div", { className: "acts" }, shareBtn(() => c), listen, h("button", { className: "btn main", "aria-pressed": !!k, onclick: () => { if (toggle(id)) again(); } }, icon("heart", "fillable"), k ? "Saved" : "Save")),
    k ? h("label", { className: "field" }, "Your note", note) : "",
    h("h2", {}, "Folders"),
    h("div", { className: "chips wrap" }, S.stashes.map(s => h("button", { className: "chip", "aria-pressed": !!k?.stashes.includes(s), onclick: () => {
      keep(id); const st = S.kept[id].stashes, i = st.indexOf(s); i < 0 ? st.push(s) : st.splice(i, 1); save(); again(); } }, s)),
      h("button", { className: "chip", onclick: () => { const s = prompt("Name the new folder")?.trim(); if (!s || s === "Favorites") return; if (!S.stashes.includes(s)) S.stashes.push(s); keep(id); if (!S.kept[id].stashes.includes(s)) S.kept[id].stashes.push(s); save(); again(); } }, "+ New folder")),
    h("button", { className: "btn wide", onclick: () => { sheet.close(); show("add", c); } }, "Edit card"),
    h("button", { className: "btn bad wide", onclick: () => {
      if (!confirm(`Delete "${c.title}"? You can't undo this.`)) return;
      if (id.startsWith("u-")) S.cards = S.cards.filter(x => x.id !== id); else S.hidden[id] = true;
      delete S.kept[id]; delete S.edits[id]; delete S.seen[id]; save(); sheet.close(); changed(); toast("Card deleted.");
    } }, "Delete card"));
  if (writing) note.focus();
}

/* ---------- Add, edit and import ---------- */
const RECIPE = `Turn the material I give you into idea cards for my Keepers app.

Reply with only a JSON list in a code block, like this:
[{"title":"Short, plain headline","idea":"The idea in your own words, 25 to 50 words, ending with something I can use.","topic":"Habits","source":"Book or article, author","link":"https://..."}]

Rules: one idea per card. Put it in your own words instead of quoting. Only include ideas that are really in the material. If you're not sure of a source or link, leave it as "". Use one of these topics when it fits: TOPICS. Make 8 to 12 cards. If the material has a quote worth keeping, use the topic "Quotes", put who said it in title and their exact words in idea, without quotation marks.

Here's the material:
`;
function parseImport(text) {
  const a = text.indexOf("["), b = text.lastIndexOf("]");
  if (a < 0 || b < a) throw new Error("No card list found. Copy Claude's whole reply, including the square brackets.");
  let rows; try { rows = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error("That list is incomplete or damaged. Ask Claude to send it again, then copy the whole reply."); }
  const have = new Set(allCards().map(c => (c.title + "|" + c.idea).toLowerCase())), out = [];
  let bad = 0, dupes = 0;
  for (const r of rows) {
    const c = cleanCard(r), key = (c.title + "|" + c.idea).toLowerCase();
    if (!c.title || !c.idea) bad++; else if (have.has(key)) dupes++; else { have.add(key); out.push({ id: newId(), ...c }); }
  }
  return { out, bad, dupes };
}
function renderAdd(edit) {
  const input = (label, name, props = {}) => h("label", { className: "field" }, label, h(name === "idea" ? "textarea" : "input", { name, value: edit?.[name] || "", autocomplete: "off", ...props }));
  const form = h("form", { onsubmit: e => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(form)), c = cleanCard(raw);
    if (!c.title || !c.idea) return toast("Add a title and an idea first.");
    if (raw.link.trim() && !c.link) return toast("That link doesn't look right. Fix it or clear it.");
    if (edit) { const i = S.cards.findIndex(x => x.id === edit.id); if (i >= 0) S.cards[i] = { id: edit.id, ...c }; else S.edits[edit.id] = c; }
    else { const id = newId(); S.cards.push({ id, ...c }); keep(id); }
    if (!save()) return;
    toast(edit ? "Changes saved." : "Saved to Favorites."); lib.scope = "kept"; show(edit ? "favorites" : "add");
  } },
    input("Title", "title", { maxLength: 120, required: true }), input("The idea", "idea", { maxLength: 1500, required: true }),
    input("Topic", "topic", { maxLength: 40, list: "topics", placeholder: "Habits, Money, Cooking" }), h("datalist", { id: "topics" }, topics().map(t => h("option", { value: t }))),
    input("Where it came from", "source", { maxLength: 200, placeholder: "Book, person or article" }), input("Link", "link", { inputMode: "url", autocapitalize: "none" }),
    h("button", { className: "btn main wide", type: "submit" }, edit ? "Save changes" : "Save card"));
  if (edit) return view.replaceChildren(h("h1", {}, "Edit card"), form, h("button", { className: "btn wide", onclick: () => show("favorites") }, "Cancel"));
  const paste = h("textarea", { "aria-label": "Paste Claude's reply", placeholder: "Paste Claude's reply here", autocapitalize: "none", spellcheck: false });
  view.replaceChildren(h("h1", {}, "Add cards"), quickAdd(),
    h("section", { className: "note" }, h("b", {}, "Turn a book or article into cards"),
      h("p", { className: "soft" }, "Copy the instructions, paste them into Claude with your article or notes, then paste the reply below."),
      h("button", { className: "btn wide", onclick: async () => { const text = RECIPE.replace("TOPICS", topics().join(", ")); try { await navigator.clipboard.writeText(text); toast("Copied. Now paste it into Claude."); } catch { paste.value = text; paste.select(); toast("Copy the selected text, then paste it into Claude."); } } }, "Copy instructions for Claude"),
      h("div", { className: "field" }, paste),
      h("button", { className: "btn main wide", onclick: () => {
        try {
          const { out, bad, dupes } = parseImport(paste.value);
          if (!out.length) return toast(dupes ? "You already have all of those cards." : "Those cards are missing a title or an idea.");
          S.cards.push(...out); if (!save()) { S.cards = S.cards.filter(c => !out.includes(c)); return; }
          paste.value = "";
          toast(`Added ${out.length} ${out.length === 1 ? "card" : "cards"}. They'll start showing up tomorrow.` + (bad + dupes ? ` Skipped ${bad + dupes}.` : ""));
        } catch (e) { toast(e.message); }
      } }, "Import cards")),
    h("h2", {}, "Write a full card"), form);
}

/* ---------- More: settings and backup ---------- */
async function backup() {
  const name = `keepers-backup-${dayKey()}.json`, stamp = dayKey(), text = JSON.stringify({ app: "keepers", ...S, lastBackup: stamp }, null, 1);
  const file = new File([text], name, { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else download(file);
    S.lastBackup = stamp; save(); if (tab === "more" || tab === "week") show(tab); toast("Backup made.");
  } catch (e) { if (e.name !== "AbortError") toast("The backup didn't work. Try again."); }
}
async function restore(file) {
  try {
    const raw = JSON.parse(await file.text());
    if (raw?.app !== "keepers") throw 0;
    const next = normalize(raw);
    if (!confirm(`Replace everything on this phone with this backup? It has ${Object.keys(next.kept).length} favorites and ${next.cards.length} of your own. This phone has ${Object.keys(S.kept).length} favorites and ${S.cards.length} of your own.`)) return;
    const old = S; S = next; if (!save()) { S = old; return; }
    renderMore(); toast("Backup restored.");
  } catch { toast("That isn't a Keepers backup file."); }
}
const APP_VERSION = 16; // keep in step with VERSION in sw.js
async function checkForUpdate() {
  toast("Checking...");
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
    const next = reg.installing || reg.waiting;
    if (!next) return toast("You have the latest version.");
    next.addEventListener("statechange", () => { if (next.state === "activated") location.reload(); });
  } catch { toast("Couldn't check. Make sure you're online, then try again."); }
}
async function offlineReady(line) {
  let ok = false;
  try { const reg = await navigator.serviceWorker?.getRegistration(); ok = !!reg?.active && !!(await caches.match("app.js")); } catch {}
  line.textContent = ok ? "Offline: Ready. Keepers opens without a signal." : "Offline: Not ready yet. Close Keepers, then open it again while you're online.";
}
function renderMore() {
  const offline = h("p", { className: "soft" }); offlineReady(offline);
  const pickFile = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ""; if (f) restore(f); } });
  const phrase = h("p", { className: "note" }), say = () => { const [H, M] = S.remind.split(":"); phrase.replaceChildren(h("b", {}, "Say this to your iPhone, once: "), `\u201CHey Siri, remind me every day at ${H % 12 || 12}:${M} ${H < 12 ? "AM" : "PM"} to open Keepers.\u201D`); }; say();
  view.replaceChildren(h("h1", {}, "More"),
    h("h2", {}, "Backup"),
    h("p", { className: "soft" }, `Your cards are saved only on this phone. ${S.lastBackup ? `Last backup: ${longDate(S.lastBackup)}.` : "You haven't made a backup yet."}`),
    h("button", { className: "btn main wide", onclick: backup }, "Back up now"), h("button", { className: "btn wide", onclick: () => pickFile.click() }, "Restore a backup"), pickFile,
    h("h2", {}, "Daily cards"),
    h("label", { className: "setting" }, "Cards per day", h("select", { onchange: e => { S.perDay = +e.target.value; save(); toast("Starts with tomorrow's cards."); } }, [5, 10, 15, 20].map(n => h("option", { value: n, selected: n === S.perDay }, String(n))))),
    h("h2", {}, "Daily reminder"),
    h("label", { className: "setting" }, "Remind me at", h("input", { type: "time", value: S.remind, onchange: e => { if (e.target.value) { S.remind = e.target.value; save(); say(); } } })),
    phrase, h("p", { className: "soft" }, "Or open the Reminders app, make a reminder, pick a time and set it to repeat daily."),
    h("h2", {}, "Topics in Today"), h("p", { className: "soft" }, "Changes start with tomorrow's cards. You'll also see a little more from the people you save most."),
    ...topics().filter(t => t !== "Notes" && allCards().some(c => c.topic === t && !exploreKind(c.id))).map(t => h("label", { className: "setting" }, t, h("input", { type: "checkbox", checked: !S.off.includes(t), onchange: e => { S.off = S.off.filter(x => x !== t); if (!e.target.checked) S.off.push(t); save(); } }))),
    h("h2", {}, "Folders in Favorites"),
    ...S.stashes.map(s => h("div", { className: "setting" }, s, h("button", { className: "btn bad", "aria-label": `Delete folder ${s}`, onclick: () => {
      if (!confirm(`Delete the folder "${s}"? The cards in it stay in your Favorites.`)) return;
      S.stashes = S.stashes.filter(x => x !== s); for (const k of Object.values(S.kept)) k.stashes = k.stashes.filter(x => x !== s); save(); renderMore(); } }, "Delete"))),
    S.stashes.length ? "" : h("p", { className: "soft" }, "No folders yet. Open a favorite to make one."),
    h("h2", {}, "App"), offline,
    h("p", { className: "soft" }, `Version ${APP_VERSION}, ${allCards().filter(isQuote).length} quotes, ${allCards().filter(isLesson).length} lessons, ${KINDS.stories.items.length} stories, ${KINDS.dilemmas.items.length} dilemmas, ${CASES.length} cases`),
    h("button", { className: "btn wide", onclick: checkForUpdate }, "Check for updates"));
}

/* ---------- Navigation and startup ---------- */
const TABS = [["today", "Today"], ["explore", "Explore"], ["favorites", "Favorites"], ["add", "Add"], ["more", "More"]];
function show(name, arg) {
  stopSpeech(); tab = name; view.className = name;
  $("#tabs").replaceChildren(...TABS.map(([id, label]) => h("button", { "aria-current": id === (name === "week" ? "favorites" : name) ? "page" : null, onclick: () => show(id) }, icon(id === "favorites" ? "heart" : id), label)));
  ({ today: renderToday, explore: () => renderExplore(arg), favorites: renderFavorites, week: renderWeek, add: () => renderAdd(arg), more: renderMore })[name]();
  view.scrollTop = 0;
}
show("today");
if (damaged) toast("Your saved cards couldn't be read. Restore a backup from More.");
else if ((Object.keys(S.kept).length >= 3 || Object.keys(S.weeks).length) && (!S.lastBackup || S.lastBackup < daysAgo(30)) && S.nudged < daysAgo(2)) { S.nudged = dayKey(); save(); toast("Time for a backup. It's under More."); }
document.addEventListener("visibilitychange", () => { if (document.hidden) return;
  if (tab === "today" && S.day?.date !== dayKey()) show("today");
  navigator.serviceWorker?.getRegistration().then(reg => reg?.update()).catch(() => {}); // iPhones resume apps without reloading, so check here too
});
navigator.storage?.persist?.().catch(() => {});
if ("serviceWorker" in navigator) {
  const updating = !!navigator.serviceWorker.controller; // reload once when an update lands, but never while you're typing
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (updating && tab === "today" && !sheet.open && !speaking) location.reload(); });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

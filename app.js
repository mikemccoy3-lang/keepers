"use strict";
/* ---------- Storage: everything lives in one saved object on this phone ---------- */
const KEY = "keepers";
const STEPS = [1, 3, 7, 21, 60]; // days until a kept card comes back
const COLORS = { Quotes: "#343B45", Lessons: "#0F5C66", Cases: "#343B45", Fitness: "#C8371F", Habits: "#1F5FBF", Money: "#1E6B45", AI: "#5A3FB0", Leadership: "#8A4B08", Marriage: "#A52A5B" };
const EXTRA = ["#2B6470", "#7A3B2E", "#3D4F8F", "#5B5F1E", "#6B3A78"];
const fresh = () => ({ v: 1, cards: [], edits: {}, hidden: {}, kept: {}, stashes: ["Favorites"], seen: {}, day: null, perDay: 10, off: [], lastBackup: null, mix: 0, cases: {} });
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
function normalize(raw) { // makes saved or restored data safe to use
  const r = obj(raw), s = fresh();
  s.cards = (Array.isArray(r.cards) ? r.cards : []).filter(c => typeof c?.id === "string" && c.title && c.idea).map(c => ({ id: c.id, ...cleanCard(c) }));
  for (const [k, v] of Object.entries(obj(r.edits))) s.edits[k] = cleanCard(v);
  s.hidden = obj(r.hidden); s.seen = obj(r.seen);
  s.stashes = Array.isArray(r.stashes) ? [...new Set(strs(r.stashes))] : s.stashes;
  for (const [k, v] of Object.entries(obj(r.kept))) if (v && typeof v.due === "string")
    s.kept[k] = { at: v.at || v.due, due: v.due, step: Math.min(STEPS.length - 1, Math.max(0, v.step | 0)), stashes: strs(v.stashes) };
  if (r.day && Array.isArray(r.day.ids)) s.day = { date: r.day.date, ids: strs(r.day.ids), review: strs(r.day.review), grades: obj(r.day.grades), at: r.day.at | 0, done: !!r.day.done };
  s.perDay = [5, 10, 15, 20].includes(r.perDay) ? r.perDay : 10;
  s.off = strs(r.off); s.lastBackup = typeof r.lastBackup === "string" ? r.lastBackup : null;
  s.mix = r.mix | 0;
  for (const [k, v] of Object.entries(obj(r.cases))) if ([0, 1, 2].includes(v)) s.cases[k] = v; // which option you chose in each case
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
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const inDays = n => { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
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
  today: "M4 7h12v13H4zM8 7V4h12v13h-4", library: "M5 4v16M10 4v16M15 4l4 16", add: "M12 5v14M5 12h14", more: "M4 7h16M4 12h16M4 17h16",
  cases: "M12 21v-8M12 13L5 6M12 13l7-7M5 11V6h5M14 6h5v5", keep: "M6 3h12v18l-6-5-6 5z", listen: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12", stop: "M6 6h12v12H6z"
};
function icon(name, cls = "") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", cls); p.setAttribute("d", ICONS[name]); s.append(p); return s;
}
let toastTimer;
function toast(msg) { const t = $("#toast"); (sheet.open ? sheet : document.body).append(t); t.textContent = msg; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3200); }

const CASES = window.CASES || [];
const caseCard = c => ({ id: `cases-${c.id}`, topic: "Cases", title: c.title, idea: c.lesson, source: c.source, link: "" });
const CASE_CARDS = CASES.map(caseCard); // a case's lesson becomes a card only once you keep it, so nothing is given away early
const allCards = () => [...[...window.STARTER_CARDS, ...CASE_CARDS.filter(c => S.kept[c.id])].map(c => (S.edits[c.id] ? { id: c.id, ...S.edits[c.id] } : c)), ...S.cards].filter(c => !S.hidden[c.id]);
const topics = () => [...new Set([...Object.keys(COLORS), ...allCards().map(c => c.topic)])].filter(t => allCards().some(c => c.topic === t));
const colorOf = t => COLORS[t] || EXTRA[[...t].reduce((n, ch) => n + ch.codePointAt(0), 0) % EXTRA.length];
const isQuote = c => c.topic === "Quotes";
const isLesson = c => c.topic === "Lessons";
const kindOf = c => (isLesson(c) ? "Lesson" : c.id.startsWith("cases-") ? "From a case" : c.topic);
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
function pick(n, skip, tipShown = false) {
  const pool = allCards().filter(c => !skip.has(c.id) && !S.off.includes(c.topic));
  const mine = pool.filter(c => c.id.startsWith("u-") && !S.seen[c.id] && !S.kept[c.id]); // your imports come first
  const groups = {};
  for (const c of shuffle(pool.filter(c => !c.id.startsWith("u-") && !S.seen[c.id] && !S.kept[c.id]))) (groups[c.topic] ||= []).push(c);
  const mixed = [], order = shuffle(Object.keys(groups));
  while (order.some(t => groups[t].length)) for (const t of order) if (groups[t].length) mixed.push(groups[t].shift()); // one per topic, round and round
  const old = pool.filter(c => S.seen[c.id] && !S.kept[c.id]).sort((a, b) => (S.seen[a.id] < S.seen[b.id] ? -1 : 1)); // nothing new left: oldest first
  const ready = [...mine, ...mixed, ...old];
  const isBuiltInLesson = c => isLesson(c) && !c.id.startsWith("u-");
  const lessons = ready.filter(isBuiltInLesson), ideas = ready.filter(c => !isQuote(c) && !isBuiltInLesson(c));
  // Quotes lead. In 10 cards, 1 is a lesson and 1 is a life tip, plus up to 4 in 10 when you've imported some of your own.
  const imported = mine.filter(c => !isQuote(c)).length;
  const quotes = spread(ready.filter(isQuote), n);
  let nl = n > 12 ? 2 : 1, nt = tipShown ? 0 : Math.max(1, Math.round(n / 10));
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
  const graded = S.day?.date === today ? S.day.grades : {};
  const byId = new Map(allCards().map(c => [c.id, c])), isTip = id => !isQuote(byId.get(id)) && !id.startsWith("u-");
  const due = Object.keys(S.kept).filter(id => byId.has(id) && S.kept[id].due <= today && !graded[id])
    .sort((a, b) => (S.kept[a].due < S.kept[b].due ? -1 : 1));
  const tip = due.find(isTip); // at most one kept tip or lesson a day, so quotes stay the main thing
  const review = due.filter(id => !isTip(id) || id === tip).slice(0, Math.max(2, Math.round(S.perDay * 0.4)));
  const ids = [...review, ...pick(S.perDay - review.length, new Set(review), review.some(isTip))];
  S.day = { date: today, ids, review, grades: {}, at: 0, done: false };
  S.mix = MIX;
  save();
}
function keep(id, on = true) {
  if (on) S.kept[id] ||= { at: dayKey(), due: inDays(STEPS[0]), step: 0, stashes: [] };
  else delete S.kept[id];
  save();
}
function grade(id, good) {
  const k = S.kept[id]; if (!k) return;
  const before = S.day.grades[id]?.from ?? k.step; // changing your answer re-grades from the same starting point
  k.step = good ? Math.min(before + 1, STEPS.length - 1) : 0;
  k.due = inDays(STEPS[k.step]);
  S.day.grades[id] = { good, from: before }; save();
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

/* ---------- Today ---------- */
let tab = "today";
function sourceLine(c) {
  if (!c.source && !c.link) return null;
  if (c.source === "Starter card" && !c.link) return h("p", { className: "src" }, c.source);
  return h("p", { className: "src" }, "Source: ", c.link ? h("a", { href: c.link, target: "_blank", rel: "noopener noreferrer" }, c.source || new URL(c.link).hostname) : c.source);
}
function renderToday() {
  ensureDay();
  const byId = new Map(allCards().map(c => [c.id, c]));
  const D = S.day, cards = D.ids.map(id => byId.get(id)).filter(Boolean);
  let at = Math.min(D.at, cards.length);
  const count = h("span", { className: "count" }), fill = h("i"), deck = h("div", { className: "deck", tabIndex: 0, role: "group", "aria-label": "Today's cards. Swipe, or use the arrow keys." });
  const listenBtn = h("button", { className: "btn", onclick: () => { if (speaking) { stopSpeech(); acts(); } else readFrom(at); } });
  const keepBtn = h("button", { className: "btn main", onclick: () => {
    const c = cards[at], on = !S.kept[c.id]; keep(c.id, on); acts();
    toast(on ? "Kept. It'll come back tomorrow." : "Removed from your kept cards.");
  } });
  const row = h("div", { className: "acts" }, listenBtn, keepBtn);
  function readFrom(i) { const c = cards[i]; if (!c) return acts(); speak(c, () => { if (tab !== "today" || !deck.isConnected) return; if (i + 1 < cards.length) { go(i + 1); readFrom(i + 1); } else acts(); }); acts(); }
  function acts() {
    const c = cards[at], kept = c && S.kept[c.id];
    listenBtn.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen");
    keepBtn.replaceChildren(icon("keep", "fillable"), kept ? "Kept" : "Keep");
    keepBtn.setAttribute("aria-pressed", !!kept);
    listenBtn.disabled = keepBtn.disabled = !c;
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
    end.replaceChildren(h("h2", {}, cards.length ? "That's it for today." : "No cards to show."),
      h("p", { className: "soft" }, cards.length ? `You read ${cards.length} and kept ${kept}. Fresh cards tomorrow.` : "Turn on a topic in More, or add some cards."),
      more.length ? h("button", { className: "btn", onclick: () => { D.ids.push(...more); D.done = false; D.at = at; save(); renderToday(); } }, `Show ${more.length} more`) : "",
      nextCase() ? h("button", { className: "btn", onclick: () => show("cases", nextCase().id) }, icon("cases"), "Try a case") : "");
  }
  const faces = cards.map((c, i) => {
    const isReview = D.review.includes(c.id) && S.kept[c.id];
    const a = h("article", { className: "card", color: cardColor(c), "aria-label": `Card ${i + 1}` });
    const kind = h("p", { className: "kind" }, isReview ? `${kindOf(c)}, from your keepers` : kindOf(c));
    if (!isReview) { a.append(kind, ...face(c), sourceLine(c) || ""); return a; }
    const open = () => {
      const g = good => h("button", { "aria-pressed": D.grades[c.id]?.good === good, onclick: () => { grade(c.id, good); open(); toast(`Back in ${STEPS[S.kept[c.id].step]} ${STEPS[S.kept[c.id].step] === 1 ? "day" : "days"}.`); } }, good ? "Remembered" : "Forgot");
      a.replaceChildren(kind, ...face(c), h("div", { className: "grade" }, g(false), g(true)), sourceLine(c) || "");
    };
    if (D.grades[c.id]) open(); else a.append(kind, h("h2", {}, c.title), h("p", { className: "idea" }, isQuote(c) ? "What was the quote?" : "What was the idea here?"), h("button", { className: "reveal", onclick: open }, isQuote(c) ? "Show the quote" : "Show the idea"));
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

/* ---------- Cases: step into a real decision ---------- */
const nextCase = () => CASES.find(c => !(c.id in S.cases));
const SCALES = [["b", "Bold", "c", "Careful"], ["l", "Long game", "q", "Quick results"], ["p", "People first", "n", "Numbers first"]];
function leanings() { // counts how many of your calls leaned each way
  const picked = CASES.filter(c => c.id in S.cases).map(c => c.options[S.cases[c.id]][2]);
  return SCALES.map(([a, A, b, B]) => ({ A, B, a: picked.filter(t => t.includes(a)).length, b: picked.filter(t => t.includes(b)).length }));
}
function renderCases(id) {
  if (id) return playCase(CASES.find(c => c.id === id));
  const done = CASES.filter(c => c.id in S.cases), next = nextCase(), matched = done.filter(c => S.cases[c.id] === c.real).length;
  const start = c => show("cases", c.id);
  view.replaceChildren(h("h1", {}, "Cases"),
    h("p", { className: "soft" }, "Step into a real decision. Make your call, then see what happened. About two minutes each."),
    next ? h("article", { className: "card next", color: next.color }, h("p", { className: "kind" }, done.length ? "Up next" : "Start here"), h("h2", { className: "headline" }, next.title), h("p", {}, `${next.place}. ${next.kind}.`), h("button", { className: "go", onclick: () => start(next) }, "Start this case"))
      : h("p", { className: "note" }, `You've finished all ${CASES.length} cases. Open any of them to read it again.`),
    h("h2", {}, "How you decide"),
    done.length < 3 ? h("p", { className: "soft" }, `Finish 3 cases to see your patterns. ${done.length} done so far.`)
      : h("div", { className: "note" }, ...leanings().map(s => h("div", { className: "lean" }, h("p", {}, h("b", {}, s.A), h("span", {}, `${s.a} to ${s.b}`), h("b", {}, s.B)), h("div", { className: "split", "aria-hidden": "true" }, h("i", { style: `flex:${s.a}` }), h("i", { style: `flex:${s.b}` })))),
        h("p", { className: "soft" }, `From ${done.length} cases. You made the same call as the real person in ${matched}. These are patterns, not grades.`)),
    h("h2", {}, `All cases, ${done.length} of ${CASES.length} done`),
    h("ul", { className: "list" }, CASES.map(c => h("li", {}, h("button", { className: "row", color: c.color, onclick: () => start(c) }, h("i"), h("b", {}, c.title), h("span", {}, `${c.kind}, ${c.place}${c.id in S.cases ? ". Done" : ""}`))))));
}
function playCase(c) {
  view.className = "play";
  const STEPS_IN = ["The situation", "The idea", "The numbers", "Your call", "What happened", "The lesson"], last = STEPS_IN.length - 1;
  let step = c.id in S.cases ? last : 0;
  function draw(focus) {
    stopSpeech();
    const cardId = `cases-${c.id}`, following = nextCase(), mine = c.options[S.cases[c.id]], head = h("h2", { className: "headline", tabIndex: -1 }, [c.title, c.idea[0], "What you know", c.ask, mine && (S.cases[c.id] === c.real ? "You made the same call" : "They went another way"), "What to take with you"][step]);
    const body = [
      () => [h("p", { className: "idea lesson" }, c.situation)],
      () => [h("p", { className: "idea lesson" }, c.idea[1])],
      () => [h("dl", { className: "facts" }, c.facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))))],
      () => [h("div", { className: "choices" }, [0, 1, 2].map(n => (n + c.real + 3 - [1, 0, 2][CASES.indexOf(c) % 3]) % 3).map(i => [...c.options[i].slice(0, 2), i]).map(([label, why, i]) => h("button", { "aria-pressed": S.cases[c.id] === i, onclick: () => { S.cases[c.id] = i; save(); step = 4; draw(true); } }, h("b", {}, label), h("span", {}, why))))],
      () => [h("p", { className: "idea lesson" }, h("b", {}, `You chose: ${mine[0]}. `), mine[3]), h("p", { className: "idea lesson" }, h("b", {}, "What happened: "), c.happened)],
      () => [h("p", { className: "takeaway" }, c.lesson), following ? h("button", { className: "go", onclick: () => show("cases", following.id) }, "Next case") : "", h("p", { className: "src" }, `Source: ${c.source}`)]
    ][step]();
    const card = h("article", { className: "card", color: c.color }, h("p", { className: "kind" }, step ? STEPS_IN[step] : `${STEPS_IN[0]}: ${c.place}`), head, ...body);
    const listen = h("button", { className: "btn", onclick: () => { if (speaking) { stopSpeech(); label(); } else { speak({ id: "", topic: "", title: head.textContent, idea: body.filter(Boolean).flatMap(e => [...(e.matches(".facts, .choices") ? e.children : [e])]).filter(e => e && !e.matches(".go")).map(e => [...e.children].length > 1 ? [...e.children].map(x => x.textContent).join(". ") : e.textContent).join(" ") }, label); label(); } } });
    const label = () => listen.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen"); label();
    const go = d => () => { step += d; draw(true); };
    const main = step < last && step !== 3 ? h("button", { className: "btn main", onclick: go(1) }, step === 2 ? "Your call" : "Next")
      : step === last ? h("button", { className: "btn main", "aria-pressed": !!S.kept[cardId], onclick: () => { const on = !S.kept[cardId]; if (on) delete S.hidden[cardId]; keep(cardId, on); draw(); toast(on ? "Lesson kept. It'll come back tomorrow." : "Removed from your kept cards."); } }, icon("keep", "fillable"), S.kept[cardId] ? "Kept" : "Keep") : "";
    view.replaceChildren(h("header", { className: "top" }, h("button", { className: "back", onclick: () => show("cases") }, "All cases"), h("span", { className: "count" }, `${step + 1} of ${STEPS_IN.length}`)),
      h("div", { className: "bar" }, h("i", { style: `transform:scaleX(${(step + 1) / STEPS_IN.length})` })), card,
      h("div", { className: "acts" }, step ? h("button", { className: "btn", onclick: go(-1) }, "Back") : "", listen, main));
    if (focus) head.focus({ preventScroll: true });
  }
  draw();
}

/* ---------- Library ---------- */
const lib = { q: "", scope: "kept", topic: "" };
function renderLibrary() {
  const list = h("ul", { className: "list" }), info = h("p", { className: "soft", role: "status" });
  const scopes = h("div", { className: "chips", role: "group", "aria-label": "Stashes" }), tops = h("div", { className: "chips", role: "group", "aria-label": "Topics" });
  const chip = (label, on, fn) => h("button", { className: "chip", "aria-pressed": on, onclick: fn }, label);
  function draw() {
    if (lib.scope.startsWith("#") && !S.stashes.includes(lib.scope.slice(1))) lib.scope = "kept";
    scopes.replaceChildren(...[["kept", "All kept"], ...S.stashes.map(s => ["#" + s, s]), ["all", "Every card"]].map(([v, l]) => chip(l, lib.scope === v, () => { lib.scope = v; draw(); })));
    if (lib.topic && !topics().includes(lib.topic)) lib.topic = "";
    tops.replaceChildren(...topics().map(t => chip(t, lib.topic === t, () => { lib.topic = lib.topic === t ? "" : t; draw(); })));
    const words = lib.q.toLowerCase().split(/\s+/).filter(Boolean);
    const found = allCards().filter(c => {
      const k = S.kept[c.id];
      if (lib.scope === "kept" && !k) return false;
      if (lib.scope[0] === "#" && !k?.stashes.includes(lib.scope.slice(1))) return false;
      if (lib.topic && c.topic !== lib.topic) return false;
      const text = `${c.title} ${c.idea} ${c.source} ${c.topic}`.toLowerCase();
      return words.every(w => text.includes(w));
    }).sort((a, b) => (S.kept[b.id]?.at || "").localeCompare(S.kept[a.id]?.at || "") || isQuote(b) - isQuote(a) || isLesson(b) - isLesson(a));
    const filtered = words.length || lib.topic;
    info.textContent = found.length ? `${found.length} ${found.length === 1 ? "card" : "cards"}`
      : filtered ? "No matches. Try fewer words, or look in Every card."
      : lib.scope === "kept" ? "Nothing kept yet. Tap Keep on a card in Today and it'll show up here."
      : "This stash is empty. Open a kept card to add it here.";
    list.replaceChildren(...found.map(c => h("li", {}, h("button", { className: "row", color: cardColor(c), onclick: () => openCard(c.id, draw) }, h("i"), h("b", {}, isQuote(c) ? c.idea : c.title), h("span", {}, [isQuote(c) ? c.title : c.topic, ...(S.kept[c.id]?.stashes || [])].join(", "))))));
  }
  const search = h("input", { className: "search", type: "search", placeholder: "Search your cards", "aria-label": "Search your cards", value: lib.q, oninput: e => { lib.q = e.target.value; draw(); } });
  view.replaceChildren(h("h1", {}, "Library"), search, scopes, tops, h("div", { className: "wide" }, info), list); draw();
}
function openSheet(...kids) { sheet.replaceChildren(h("div", { className: "in" }, ...kids)); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const closeBtn = () => h("button", { className: "btn", onclick: () => sheet.close() }, "Close");
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener("close", () => { stopSpeech(); document.body.append($("#toast")); });

function openCard(id, changed) {
  const c = allCards().find(x => x.id === id); if (!c) return sheet.close();
  const again = () => { changed(); openCard(id, changed); };
  const k = S.kept[id];
  const listen = h("button", { className: "btn", onclick: () => { if (speaking) stopSpeech(); else speak(c, label); label(); } });
  const label = () => listen.replaceChildren(icon(speaking ? "stop" : "listen"), speaking ? "Stop" : "Listen"); label();
  openSheet(h("div", { className: "head" }, h("b", {}, k ? "Kept" : "Not kept"), closeBtn()),
    h("article", { className: "card", color: cardColor(c) }, h("p", { className: "kind" }, kindOf(c)), ...face(c), sourceLine(c)),
    h("div", { className: "acts" }, listen, h("button", { className: "btn main", "aria-pressed": !!k, onclick: () => { keep(id, !k); again(); } }, icon("keep", "fillable"), k ? "Kept" : "Keep")),
    h("h2", {}, "Stashes"),
    h("div", { className: "chips wrap" }, S.stashes.map(s => h("button", { className: "chip", "aria-pressed": !!k?.stashes.includes(s), onclick: () => {
      keep(id); const st = S.kept[id].stashes, i = st.indexOf(s); i < 0 ? st.push(s) : st.splice(i, 1); save(); again(); } }, s)),
      h("button", { className: "chip", onclick: () => { const s = prompt("Name the new stash")?.trim(); if (!s) return; if (!S.stashes.includes(s)) S.stashes.push(s); keep(id); if (!S.kept[id].stashes.includes(s)) S.kept[id].stashes.push(s); save(); again(); } }, "+ New stash")),
    h("button", { className: "btn wide", onclick: () => { sheet.close(); show("add", c); } }, "Edit card"),
    h("button", { className: "btn bad wide", onclick: () => {
      if (!confirm(`Delete "${c.title}"? You can't undo this.`)) return;
      if (id.startsWith("u-")) S.cards = S.cards.filter(x => x.id !== id); else S.hidden[id] = true;
      delete S.kept[id]; delete S.edits[id]; delete S.seen[id]; save(); sheet.close(); changed(); toast("Card deleted.");
    } }, "Delete card"));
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
    toast(edit ? "Changes saved." : "Card kept in your library."); lib.scope = "kept"; show(edit ? "library" : "add");
  } },
    input("Title", "title", { maxLength: 120, required: true }), input("The idea", "idea", { maxLength: 1500, required: true }),
    input("Topic", "topic", { maxLength: 40, list: "topics", placeholder: "Habits, Money, Cooking" }), h("datalist", { id: "topics" }, topics().map(t => h("option", { value: t }))),
    input("Where it came from", "source", { maxLength: 200, placeholder: "Book, person or article" }), input("Link", "link", { inputMode: "url", autocapitalize: "none" }),
    h("button", { className: "btn main wide", type: "submit" }, edit ? "Save changes" : "Save card"));
  if (edit) return view.replaceChildren(h("h1", {}, "Edit card"), form, h("button", { className: "btn wide", onclick: () => show("library") }, "Cancel"));
  const paste = h("textarea", { "aria-label": "Paste Claude's reply", placeholder: "Paste Claude's reply here", autocapitalize: "none", spellcheck: false });
  view.replaceChildren(h("h1", {}, "Add cards"),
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
    h("h2", {}, "Write your own"), form);
}

/* ---------- More: settings and backup ---------- */
async function backup() {
  const name = `keepers-backup-${dayKey()}.json`, stamp = dayKey(), text = JSON.stringify({ app: "keepers", ...S, lastBackup: stamp }, null, 1);
  const file = new File([text], name, { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = h("a", { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    S.lastBackup = stamp; save(); if (tab === "more") renderMore(); toast("Backup made.");
  } catch (e) { if (e.name !== "AbortError") toast("The backup didn't work. Try again."); }
}
async function restore(file) {
  try {
    const raw = JSON.parse(await file.text());
    if (raw?.app !== "keepers") throw 0;
    const next = normalize(raw);
    if (!confirm(`Replace everything on this phone with this backup? It has ${Object.keys(next.kept).length} kept cards and ${next.cards.length} of your own. This phone has ${Object.keys(S.kept).length} kept and ${S.cards.length} of your own.`)) return;
    const old = S; S = next; if (!save()) { S = old; return; }
    renderMore(); toast("Backup restored.");
  } catch { toast("That isn't a Keepers backup file."); }
}
const APP_VERSION = 14; // keep in step with VERSION in sw.js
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
  view.replaceChildren(h("h1", {}, "More"),
    h("h2", {}, "Backup"),
    h("p", { className: "soft" }, `Your cards are saved only on this phone. ${S.lastBackup ? `Last backup: ${new Date(S.lastBackup + "T12:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.` : "You haven't made a backup yet."}`),
    h("button", { className: "btn main wide", onclick: backup }, "Back up now"), h("button", { className: "btn wide", onclick: () => pickFile.click() }, "Restore a backup"), pickFile,
    h("h2", {}, "Daily cards"),
    h("label", { className: "setting" }, "Cards per day", h("select", { onchange: e => { S.perDay = +e.target.value; save(); toast("Starts with tomorrow's cards."); } }, [5, 10, 15, 20].map(n => h("option", { value: n, selected: n === S.perDay }, String(n))))),
    h("h2", {}, "Topics in Today"), h("p", { className: "soft" }, "Changes start with tomorrow's cards."),
    ...topics().filter(t => allCards().some(c => c.topic === t && !c.id.startsWith("cases-"))).map(t => h("label", { className: "setting" }, t, h("input", { type: "checkbox", checked: !S.off.includes(t), onchange: e => { S.off = S.off.filter(x => x !== t); if (!e.target.checked) S.off.push(t); save(); } }))),
    h("h2", {}, "Stashes"),
    ...S.stashes.map(s => h("div", { className: "setting" }, s, h("button", { className: "btn bad", "aria-label": `Delete stash ${s}`, onclick: () => {
      if (!confirm(`Delete the stash "${s}"? The cards in it stay in your library.`)) return;
      S.stashes = S.stashes.filter(x => x !== s); for (const k of Object.values(S.kept)) k.stashes = k.stashes.filter(x => x !== s); save(); renderMore(); } }, "Delete"))),
    S.stashes.length ? "" : h("p", { className: "soft" }, "No stashes. Open a card in Library to make one."),
    h("h2", {}, "App"), offline,
    h("p", { className: "soft" }, `Version ${APP_VERSION}, ${allCards().filter(isQuote).length} quotes, ${allCards().filter(isLesson).length} lessons, ${CASES.length} cases`),
    h("button", { className: "btn wide", onclick: checkForUpdate }, "Check for updates"));
}

/* ---------- Navigation and startup ---------- */
const TABS = [["today", "Today"], ["cases", "Cases"], ["library", "Library"], ["add", "Add"], ["more", "More"]];
function show(name, arg) {
  stopSpeech(); tab = name; view.className = name;
  $("#tabs").replaceChildren(...TABS.map(([id, label]) => h("button", { "aria-current": id === name ? "page" : null, onclick: () => show(id) }, icon(id), label)));
  ({ today: renderToday, cases: () => renderCases(arg), library: renderLibrary, add: () => renderAdd(arg), more: renderMore })[name]();
  view.scrollTop = 0;
}
show("today");
if (damaged) toast("Your saved cards couldn't be read. Restore a backup from More.");
else if (Object.keys(S.kept).length >= 10 && (!S.lastBackup || S.lastBackup < inDays(-30))) toast("Time for a backup. It's under More.");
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

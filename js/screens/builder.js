// Builder: make your own reveal by tapping dots on or off. No drawing.
// You can start from any built-in reveal ("QH", "42", "star", "JB"), change
// dots, and save it as a named routine. Routines show up under Home → Routines.

import * as store from "../storage.js";
import { perform } from "../nav.js";
import { holePositions, HOLES_PER_GRID } from "../geometry.js";
import { VALUES, SUITS, ESP, CHARS, SIGNS, emptyPattern, makePattern } from "../glyphs.js";

const $ = (id) => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";

let pattern = emptyPattern();
let editingId = null; // id of the routine being edited, if any
let circles = [];

export function initBuilder() {
  $("builder-svg").addEventListener("click", (e) => {
    const i = e.target.dataset?.i;
    if (i === undefined) return;
    pattern[+i] = !pattern[+i];
    paint();
  });
  $("builder-clear").addEventListener("click", () => setPattern(emptyPattern()));
  $("builder-clear-top").addEventListener("click", () => {
    for (let i = 0; i < HOLES_PER_GRID; i++) pattern[i] = false;
    paint();
  });
  $("builder-clear-bottom").addEventListener("click", () => {
    for (let i = HOLES_PER_GRID; i < pattern.length; i++) pattern[i] = false;
    paint();
  });
  $("builder-load").addEventListener("click", () => {
    const p = parseSeed($("builder-seed").value);
    if (p) setPattern(p);
    else alertInline("Couldn't read that. Try QH, 10S, 42, star, leo, JB, or i:JS.");
  });
  $("builder-preview").addEventListener("click", () => perform([...pattern]));
  $("builder-save").addEventListener("click", () => saveRoutine(false));
  $("builder-save-new").addEventListener("click", () => saveRoutine(true));
  $("builder-new").addEventListener("click", () => {
    editingId = null;
    $("builder-name").value = "";
    setPattern(emptyPattern());
    alertInline("");
    renderList();
  });
  $("routines-export").addEventListener("click", exportRoutines);
  $("routines-import").addEventListener("click", importRoutines);
}

// Routines are shared as a short text: a "constellations-routines" header
// plus each routine's name and its 98 dots as a string of 0s and 1s.
async function exportRoutines() {
  const list = store.load().routines.map((r) => ({
    name: r.name,
    dots: r.pattern.map((b) => (b ? "1" : "0")).join(""),
  }));
  const text = JSON.stringify({ "constellations-routines": 1, routines: list });
  $("routines-text").value = text;
  try {
    await navigator.clipboard.writeText(text);
    $("routines-export").textContent = `Copied ${list.length} routine${list.length === 1 ? "" : "s"} ✓`;
  } catch {
    $("routines-export").textContent = "Select the text below and copy";
  }
}

function importRoutines() {
  let data;
  try {
    data = JSON.parse($("routines-text").value);
  } catch {
    $("routines-import").textContent = "That isn't routine text";
    return;
  }
  const incoming = (data.routines || []).filter((r) => typeof r.dots === "string" && r.dots.length === 98);
  let added = 0;
  store.update((s) => {
    for (const r of incoming) {
      const pattern = [...r.dots].map((c) => c === "1");
      const dup = s.routines.some((x) => x.name === r.name && x.pattern.join() === pattern.join());
      if (dup) continue;
      s.routines.push({ id: Date.now().toString(36) + added, name: String(r.name || "Shared"), pattern });
      added++;
    }
  });
  $("routines-import").textContent = `Added ${added} ✓`;
  renderList();
}

export function showBuilder() {
  drawCard();
  paint();
  renderList();
}

function setPattern(p) {
  pattern = [...p];
  paint();
}

function drawCard() {
  const geo = store.load().geometry;
  const svg = $("builder-svg");
  const W = 100;
  const H = 100 * geo.aspect;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = "";

  const card = document.createElementNS(SVG_NS, "rect");
  Object.entries({ x: 0.5, y: 0.5, width: W - 1, height: H - 1, rx: 5, class: "b-card" }).forEach(([k, v]) =>
    card.setAttribute(k, v)
  );
  svg.append(card);

  // Faint boxes around each grid so you can tell them apart.
  const pad = geo.pitchU * 50;
  for (const o of [geo.top, geo.bottom]) {
    const box = document.createElementNS(SVG_NS, "rect");
    box.setAttribute("x", o.u * W - pad);
    box.setAttribute("y", o.v * H - pad);
    box.setAttribute("width", geo.pitchU * 6 * W + pad * 2);
    box.setAttribute("height", geo.pitchV * 6 * H + pad * 2);
    box.setAttribute("rx", 2);
    box.setAttribute("class", "b-grid");
    svg.append(box);
  }

  const r = Math.min(geo.pitchU * W, geo.pitchV * H) * 0.36;
  circles = holePositions(geo).map(({ u, v }, i) => {
    const c = document.createElementNS(SVG_NS, "circle");
    c.setAttribute("cx", u * W);
    c.setAttribute("cy", v * H);
    c.setAttribute("r", r);
    c.dataset.i = i;
    svg.append(c);
    return c;
  });
}

function paint() {
  circles.forEach((c, i) => c.setAttribute("class", pattern[i] ? "b-dot on" : "b-dot"));
}

// Turns text like "QH", "10s", "42", "star", "JB" or "i:JS" into a pattern.
export function parseSeed(raw) {
  const t = raw.trim().toUpperCase();
  if (!t) return null;
  if (t.startsWith("I:")) {
    const [a, b] = t.slice(2).replace(/[^A-Z]/g, "");
    return a ? makePattern.initials(a, b) : null;
  }
  const signKey = Object.keys(SIGNS).find((k) => k.toUpperCase() === t);
  if (signKey) return makePattern.sign(signKey);
  const espKey = Object.keys(ESP).find((k) => k.toUpperCase() === t);
  if (espKey) return makePattern.esp(espKey);
  if (/^\d{1,2}$/.test(t)) return makePattern.number(+t);
  const m = t.match(/^(A|10|[2-9]|J|Q|K)([SHCD])$/);
  if (m && VALUES[m[1]] && SUITS[m[2]]) return makePattern.card(m[1], m[2]);
  if (/^[A-Z]{1,2}$/.test(t) && CHARS[t[0]]) return makePattern.initials(t[0], t[1]);
  return null;
}

// Save: updates the routine you're editing, or creates one if it's new.
// Save as new: always creates a separate routine (the original stays as is).
function saveRoutine(asNew) {
  const routines = store.load().routines;
  let name = $("builder-name").value.trim();
  const editing = !asNew && editingId && routines.find((r) => r.id === editingId);
  if (!name) name = `Routine ${routines.length + 1}`;
  if (!editing && routines.some((r) => r.name === name)) name = uniqueName(name + " copy", routines);
  store.update((s) => {
    const existing = editing && s.routines.find((r) => r.id === editingId);
    if (existing) {
      existing.name = name;
      existing.pattern = [...pattern];
    } else {
      editingId = Date.now().toString(36);
      s.routines.push({ id: editingId, name, pattern: [...pattern] });
    }
  });
  $("builder-name").value = name;
  alertInline(editing ? `Updated "${name}".` : `Saved "${name}" as a new routine.`);
  renderList();
}

function uniqueName(base, routines) {
  if (!routines.some((r) => r.name === base)) return base;
  let n = 2;
  while (routines.some((r) => r.name === `${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function open(r) {
  editingId = r.id;
  $("builder-name").value = r.name;
  setPattern(r.pattern);
  alertInline("");
  renderList();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderList() {
  const routines = store.load().routines;
  const current = routines.find((r) => r.id === editingId);
  if (!current) editingId = null;
  const label = $("builder-editing");
  label.textContent = current ? `Editing "${current.name}"` : "New routine (not saved yet)";
  label.classList.toggle("new", !current);
  $("builder-save").textContent = current ? "Save changes" : "Save";
  $("builder-save-new").hidden = !current;

  const ul = $("builder-list");
  ul.innerHTML = "";
  for (const r of routines) {
    const li = document.createElement("li");
    li.classList.toggle("editing", r.id === editingId);
    const name = document.createElement("span");
    name.textContent = r.name + (r.id === editingId ? " · editing" : "");
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => open(r);
    const dup = document.createElement("button");
    dup.textContent = "Duplicate";
    dup.onclick = () => {
      const copy = { id: Date.now().toString(36), name: uniqueName(r.name + " copy", store.load().routines), pattern: [...r.pattern] };
      store.update((s) => s.routines.splice(s.routines.findIndex((x) => x.id === r.id) + 1, 0, copy));
      open(copy);
      alertInline(`Made "${copy.name}". Change it and tap Save changes.`);
    };
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.className = "danger";
    del.onclick = () => {
      if (!confirm(`Delete "${r.name}"?`)) return;
      store.update((s) => (s.routines = s.routines.filter((x) => x.id !== r.id)));
      renderList();
    };
    li.append(name, edit, dup, del);
    ul.append(li);
  }
  if (!ul.children.length) ul.innerHTML = "<li class='muted'>Nothing saved yet.</li>";
}

function alertInline(text) {
  let el = document.getElementById("builder-msg");
  if (!el) {
    el = document.createElement("p");
    el.id = "builder-msg";
    el.className = "hint";
    $("builder").querySelector(".builder-controls > .row").after(el);
  }
  el.textContent = text;
}

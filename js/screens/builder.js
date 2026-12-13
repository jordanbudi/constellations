// Builder: make your own routines.
//
//   A ROUTINE is a named set of IMAGES (like the built-in Cards or ESP sets).
//   An IMAGE is a named dot pattern, made by tapping dots on or off.
//
// Three views on one screen:
//   list     all routines            (+ New routine, Share)
//   routine  one routine's images    (rename, + Add image, delete routine)
//   image    the tap-the-dots editor (name, Save image, duplicate, delete)
// Routines show up under Home → Routines, where you pick a routine and then
// one of its images.

import * as store from "../storage.js";
import { perform } from "../nav.js";
import { holePositions, HOLES_PER_GRID } from "../geometry.js";
import { VALUES, SUITS, ESP, CHARS, SIGNS, emptyPattern, makePattern } from "../glyphs.js";
import { thumb } from "../thumb.js";

const $ = (id) => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let view = "list";
let routineId = null; // routine open in the routine/image views
let imageId = null; // image being edited; null = a new, unsaved image
let pattern = emptyPattern();
let circles = [];

const routines = () => store.load().routines;
const currentRoutine = () => routines().find((r) => r.id === routineId);

export function initBuilder() {
  $("builder-back").addEventListener("click", () => {
    if (view === "image") show("routine");
    else if (view === "routine") show("list");
    else location.hash = "#home";
  });

  // ---- list view
  $("b-new-routine").addEventListener("click", () => {
    const r = { id: newId(), name: uniqueName("New routine", routines()), images: [] };
    store.update((s) => s.routines.push(r));
    routineId = r.id;
    show("routine");
    $("b-routine-name").select();
  });
  $("routines-export").addEventListener("click", exportRoutines);
  $("routines-import").addEventListener("click", importRoutines);

  // ---- routine view
  $("b-routine-name").addEventListener("input", () => {
    const name = $("b-routine-name").value.trim();
    if (!name) return;
    store.update((s) => (s.routines.find((r) => r.id === routineId).name = name));
    $("builder-title").textContent = name;
  });
  $("b-add-image").addEventListener("click", () => editImage(null));
  $("b-delete-routine").addEventListener("click", () => {
    const r = currentRoutine();
    if (!confirm(`Delete the routine "${r.name}" and its ${r.images.length} image(s)?`)) return;
    store.update((s) => (s.routines = s.routines.filter((x) => x.id !== routineId)));
    show("list");
  });

  // ---- image view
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
    else say("Couldn't read that. Try QH, 10S, 7, 42, star, leo, JB, or i:JS.");
  });
  $("builder-preview").addEventListener("click", () => perform([...pattern]));
  $("builder-save").addEventListener("click", saveImage);
  $("b-duplicate-image").addEventListener("click", () => {
    const r = currentRoutine();
    const base = $("builder-name").value.trim() || "Image";
    imageId = null; // what's on screen becomes a new, unsaved copy
    $("builder-name").value = uniqueName(base + " copy", r.images);
    renderImageView();
    say("This is a copy. Change it, then tap Save image.");
  });
  $("b-delete-image").addEventListener("click", () => {
    const img = currentRoutine().images.find((i) => i.id === imageId);
    if (!confirm(`Delete the image "${img.name}"?`)) return;
    store.update((s) => {
      const r = s.routines.find((x) => x.id === routineId);
      r.images = r.images.filter((i) => i.id !== imageId);
    });
    show("routine");
  });
}

// Called by the router each time the Builder opens. Coming back from a
// stage preview returns to the image you were editing.
export function showBuilder() {
  if (view === "image" && currentRoutine()) {
    drawCard();
    paint();
    return show("image", true);
  }
  show(currentRoutine() && view === "routine" ? "routine" : "list");
}

function show(v, keep = false) {
  view = v;
  if (v === "list") routineId = null;
  $("b-list").hidden = v !== "list";
  $("b-routine").hidden = v !== "routine";
  $("b-image").hidden = v !== "image";
  const r = currentRoutine();
  $("builder-title").textContent = v === "list" ? "Builder" : v === "routine" ? r.name : imageId ? "Edit image" : "New image";
  $("builder-back").textContent = v === "list" ? "‹ Back" : v === "routine" ? "‹ Routines" : `‹ ${r.name}`;
  if (v === "list") renderRoutines();
  if (v === "routine") renderRoutine();
  if (v === "image" && !keep) renderImageView();
  if (!keep) window.scrollTo(0, 0);
}

// ---- list view ----------------------------------------------------------------

function renderRoutines() {
  const ul = $("b-routines");
  ul.innerHTML = "";
  for (const r of routines()) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = "routine-row";
    b.innerHTML = "<span></span><small></small>";
    b.firstChild.textContent = r.name;
    b.lastChild.textContent = `${r.images.length} image${r.images.length === 1 ? "" : "s"} ›`;
    b.onclick = () => {
      routineId = r.id;
      show("routine");
    };
    li.append(b);
    ul.append(li);
  }
  if (!ul.children.length) ul.innerHTML = "<li class='muted'>No routines yet. Tap + New routine to make your first.</li>";
}

// ---- routine view -------------------------------------------------------------

function renderRoutine() {
  const r = currentRoutine();
  $("b-routine-name").value = r.name;
  const box = $("b-images");
  box.innerHTML = "";
  for (const img of r.images) {
    const b = document.createElement("button");
    b.className = "tile";
    const cap = document.createElement("span");
    cap.textContent = img.name;
    b.append(thumb(img.pattern), cap);
    b.onclick = () => editImage(img.id);
    box.append(b);
  }
  if (!r.images.length) box.innerHTML = "<p class='muted'>No images yet. Tap + Add image.</p>";
}

// ---- image view ---------------------------------------------------------------

function editImage(id) {
  imageId = id;
  const img = id && currentRoutine().images.find((i) => i.id === id);
  pattern = img ? [...img.pattern] : emptyPattern();
  $("builder-name").value = img ? img.name : "";
  say("");
  show("image");
}

function renderImageView() {
  drawCard();
  paint();
  $("builder-title").textContent = imageId ? "Edit image" : "New image";
  $("builder-save").textContent = imageId ? "Save changes" : "Save image";
  $("b-duplicate-image").hidden = !imageId;
  $("b-delete-image").hidden = !imageId;
}

function saveImage() {
  const r = currentRoutine();
  let name = $("builder-name").value.trim();
  if (!name) name = uniqueName(`Image ${r.images.length + 1}`, r.images);
  store.update((s) => {
    const rr = s.routines.find((x) => x.id === routineId);
    const existing = imageId && rr.images.find((i) => i.id === imageId);
    if (existing) {
      existing.name = name;
      existing.pattern = [...pattern];
    } else {
      rr.images.push({ id: newId(), name, pattern: [...pattern] });
    }
  });
  show("routine");
}

function uniqueName(base, list) {
  if (!list.some((x) => x.name === base)) return base;
  let n = 2;
  while (list.some((x) => x.name === `${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function say(text) {
  $("builder-msg").textContent = text;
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
  if (/^\d{1,2}$/.test(t)) return makePattern.number(t); // "7" one digit, "07" two
  const m = t.match(/^(A|10|[2-9]|J|Q|K)([SHCD])$/);
  if (m && VALUES[m[1]] && SUITS[m[2]]) return makePattern.card(m[1], m[2]);
  if (/^[A-Z]{1,2}$/.test(t) && CHARS[t[0]]) return makePattern.initials(t[0], t[1]);
  return null;
}

// Save: updates the routine you're editing, or creates one if it's new.
// Save as new: always creates a separate routine (the original stays as is).
// ---- sharing ------------------------------------------------------------------
// Routines are shared as a short text: a "constellations-routines" header,
// then each routine's name and its images (name + 98 dots as 0s and 1s).

const toDots = (p) => p.map((b) => (b ? "1" : "0")).join("");

async function exportRoutines() {
  const list = routines().map((r) => ({
    name: r.name,
    images: r.images.map((i) => ({ name: i.name, dots: toDots(i.pattern) })),
  }));
  const text = JSON.stringify({ "constellations-routines": 2, routines: list });
  $("routines-text").value = text;
  try {
    await navigator.clipboard.writeText(text);
    $("routines-export").textContent = `Copied ${list.length} routine${list.length === 1 ? "" : "s"} ✓`;
  } catch {
    $("routines-export").textContent = "Select the text below and copy";
  }
}

// Adds pasted routines to yours. A routine with a name you already have gets
// any images it's missing; nothing of yours is replaced.
function importRoutines() {
  let data;
  try {
    data = JSON.parse($("routines-text").value);
  } catch {
    $("routines-import").textContent = "That isn't routine text";
    return;
  }
  const ok = (i) => i && typeof i.dots === "string" && i.dots.length === 98;
  let incoming = Array.isArray(data.routines) ? data.routines : [];
  // Older text (before r23): a flat list of single patterns.
  if (incoming.some(ok)) incoming = [{ name: "Shared", images: incoming.filter(ok) }];
  let added = 0;
  store.update((s) => {
    for (const r of incoming) {
      const images = (r.images || []).filter(ok);
      if (!images.length) continue;
      let target = s.routines.find((x) => x.name === r.name);
      if (!target) {
        target = { id: newId(), name: String(r.name || "Shared"), images: [] };
        s.routines.push(target);
      }
      for (const i of images) {
        if (target.images.some((x) => x.name === i.name && toDots(x.pattern) === i.dots)) continue;
        target.images.push({ id: newId(), name: String(i.name || "Image"), pattern: [...i.dots].map((c) => c === "1") });
        added++;
      }
    }
  });
  $("routines-import").textContent = `Added ${added} image${added === 1 ? "" : "s"} ✓`;
  renderRoutines();
}

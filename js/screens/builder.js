// Builder: make your own routines.
//
//   A ROUTINE is a named set of IMAGES (like the built-in Cards or ESP sets).
//   An IMAGE is a named dot pattern, made by tapping dots on or off.
//
// Three views on one screen:
//   list     all routines            (+ New routine, Share)
//   routine  one routine's images    (rename, + Add image, delete routine)
//   image    the tap-the-dots editor (name, Save image, duplicate, delete)
// Routines show up under Home → Custom, where you pick a routine and then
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
let color = ""; // this image's own reveal color ("" = the usual dot color)

// Reveal colors offered for an image. Bright, so they show through the holes.
const COLORS = [
  ["", "Default"], ["#ff3b30", "Red"], ["#ff9500", "Orange"], ["#ffd60a", "Yellow"], ["#34c759", "Green"],
  ["#32ade6", "Blue"], ["#bf5af2", "Purple"], ["#ff6eb4", "Pink"],
];
const validColor = (c) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : "");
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
    const clash = routines().some((r) => r.id !== routineId && r.name === name);
    $("b-name-msg").textContent = clash ? "Another routine already has this name. It still works, but they'll be hard to tell apart." : "";
  });
  $("b-add-image").addEventListener("click", () => editImage(null));
  $("b-share-routine").addEventListener("click", () => {
    const r = currentRoutine();
    if (!r.images.length) return ($("b-share-msg").textContent = "Add an image first.");
    share([r], $("b-share-msg"), `"${r.name}"`);
  });
  $("b-delete-routine").addEventListener("click", () => {
    const r = currentRoutine();
    if (!confirm(`Delete the routine "${r.name}" and its ${r.images.length} image(s)?`)) return;
    store.update((s) => (s.routines = s.routines.filter((x) => x.id !== routineId)));
    show("list");
  });

  // ---- image view
  // Tap a dot to flip it, or press and drag to paint: the first dot decides
  // whether the drag turns dots on or off, and every dot the finger passes
  // over gets that state.
  const svg = $("builder-svg");
  const area = $("builder-card");
  let painting = null; // true = turning on, false = turning off
  const dotAt = (e) => {
    const m = svg.getScreenCTM();
    if (!m || !circles.length) return -1;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = -1, bestD = Infinity;
    circles.forEach((c, i) => {
      const d = Math.hypot(c.cx.baseVal.value - p.x, c.cy.baseVal.value - p.y);
      if (d < bestD) (bestD = d), (best = i);
    });
    // Only count it when the finger is on or right beside the dot.
    return bestD <= circles[0].r.baseVal.value * 1.35 ? best : -1;
  };
  area.addEventListener("pointerdown", (e) => {
    if (!e.target.classList?.contains("grid-zone")) return; // outside the grids: scroll
    const i = dotAt(e);
    if (i < 0) return;
    painting = !pattern[i];
    pattern[i] = painting;
    paint();
    area.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  area.addEventListener("pointermove", (e) => {
    if (painting === null) return;
    const i = dotAt(e);
    if (i >= 0 && pattern[i] !== painting) {
      pattern[i] = painting;
      paint();
    }
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) area.addEventListener(ev, () => (painting = null));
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
    else say("Couldn't read that. Try QH, QHh (hollow), 10S, 7, 42, star, leo, JB, or i:JS.");
  });
  $("builder-preview").addEventListener("click", () => perform([...pattern], "", color));
  for (const [value, name] of COLORS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.dataset.color = value;
    b.title = name;
    b.setAttribute("aria-label", name);
    if (value) b.style.background = value;
    else b.textContent = "Default";
    b.addEventListener("click", () => {
      color = value;
      paint();
    });
    $("builder-colors").append(b);
  }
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
// Used by Home → Custom' "Edit or share" link: open the Builder on a routine.
export function openBuilderAt(id) {
  routineId = id;
  view = id ? "routine" : "list";
  location.hash = "#builder";
}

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
  if (v === "routine") {
    $("b-share-msg").textContent = "";
    renderRoutine();
  }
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
    b.append(thumb(img.pattern, img.color), cap);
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
  color = img ? validColor(img.color) : "";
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
      existing.color = color;
    } else {
      rr.images.push({ id: newId(), name, pattern: [...pattern], color });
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
  // Touch pads over each grid (see .grid-zone in css), as % of the card.
  $("builder-card").querySelectorAll(".grid-zone").forEach((z) => z.remove());
  for (const o of [geo.top, geo.bottom]) {
    const z = document.createElement("div");
    z.className = "grid-zone";
    z.style.left = ((o.u * W - pad) / W) * 100 + "%";
    z.style.top = ((o.v * H - pad) / H) * 100 + "%";
    z.style.width = ((geo.pitchU * 6 * W + pad * 2) / W) * 100 + "%";
    z.style.height = ((geo.pitchV * 6 * H + pad * 2) / H) * 100 + "%";
    $("builder-card").append(z);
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
  $("builder-svg").style.setProperty("--dot-on", color || "#fff");
  for (const b of $("builder-colors").children) b.classList.toggle("selected", b.dataset.color === color);
}

// Turns text like "QH", "10s", "42", "star", "JB" or "i:JS" into a pattern.
export function parseSeed(raw) {
  const t = raw.trim().toUpperCase();
  if (!t) return null;
  if (t.startsWith("I:")) {
    const [a, b] = t.slice(2).replace(/[^A-Z]/g, "");
    return a ? makePattern.initials(a, b) : null;
  }
  // Names may come with extra symbols or emoji ("Capricorn ♑"), so match
  // on the letters alone, or on a zodiac symbol by itself.
  const word = t.replace(/[^A-Z]/g, "");
  const signKey = Object.keys(SIGNS).find((k) => k.toUpperCase() === word || raw.includes(SIGNS[k].symbol));
  if (signKey) return makePattern.sign(signKey);
  const espKey = Object.keys(ESP).find((k) => k.toUpperCase() === word);
  if (espKey) return makePattern.esp(espKey);
  if (/^\d{1,2}$/.test(t)) return makePattern.number(t); // "7" one digit, "07" two
  // A trailing "h" asks for the hollow suit: QHh, 10Sh.
  const m = t.match(/^(A|10|[2-9]|J|Q|K)([SHCD])(H?)$/);
  if (m && VALUES[m[1]] && SUITS[m[2]]) return makePattern.card(m[1], m[2], m[3] ? "hollow" : "filled");
  if (/^[A-Z]{1,2}$/.test(t) && CHARS[t[0]]) return makePattern.initials(t[0], t[1]);
  return null;
}

// Save: updates the routine you're editing, or creates one if it's new.
// Save as new: always creates a separate routine (the original stays as is).
// ---- sharing ------------------------------------------------------------------
// Routines are shared as a short text: a "constellations-routines" header,
// then each routine's name and its images (name + 98 dots as 0s and 1s, plus
// the image's own color if it has one).

const toDots = (p) => p.map((b) => (b ? "1" : "0")).join("");

const routineText = (list) =>
  JSON.stringify({
    "constellations-routines": 2,
    routines: list.map((r) => ({ name: r.name, images: r.images.map((i) => ({ name: i.name, dots: toDots(i.pattern), ...(validColor(i.color) ? { color: validColor(i.color) } : {}) })) })),
  });

// Opens the iPhone share sheet (Messages, Notes, AirDrop…) with the routine
// text. Where there's no share sheet, copies the text instead. `msg` is the
// element that says what happened.
async function share(list, msg, what) {
  const text = routineText(list);
  if (navigator.share) {
    try {
      await navigator.share({ text });
      msg.textContent = `Shared ${what}.`;
      return;
    } catch (e) {
      if (e.name === "AbortError") return; // closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    msg.textContent = `Copied ${what}. Paste it into a message or a note.`;
  } catch {
    $("routines-text").value = text;
    msg.textContent = "Couldn't copy. Go back to Routines → Share or add routines and copy the text from the box.";
  }
}

function exportRoutines() {
  const list = routines().filter((r) => r.images.length);
  const btn = $("routines-export");
  if (!list.length) return (btn.textContent = "Nothing to share yet");
  const note = { set textContent(t) { btn.textContent = t.startsWith("Shared") || t.startsWith("Copied") ? t.split(".")[0] + " ✓" : t; } };
  share(list, note, `${list.length} routine${list.length === 1 ? "" : "s"}`);
}

// Adds pasted routines to yours. Nothing of yours is ever replaced:
//   - a routine you already have, image for image, is skipped
//   - a routine whose name you already use (but with different images) is
//     added under a new name, e.g. "Movies 2", and the message says so
function importRoutines() {
  const msg = $("routines-import-msg");
  let data;
  try {
    data = JSON.parse($("routines-text").value);
  } catch {
    msg.textContent = "That isn't routine text. Paste the whole message, from { to }.";
    return;
  }
  const ok = (i) => i && typeof i.dots === "string" && i.dots.length === 98;
  let incoming = Array.isArray(data.routines) ? data.routines : [];
  // Older text (before r23): a flat list of single patterns.
  if (incoming.some(ok)) incoming = [{ name: "Shared", images: incoming.filter(ok) }];
  const sameImages = (mine, theirs) =>
    mine.length === theirs.length && mine.every((x, n) => x.name === theirs[n].name && toDots(x.pattern) === theirs[n].dots && validColor(x.color) === validColor(theirs[n].color));
  const added = [], renamed = [], skipped = [];
  store.update((s) => {
    for (const r of incoming) {
      const images = (r.images || []).filter(ok);
      if (!images.length) continue;
      const wanted = String(r.name || "Shared");
      if (s.routines.some((x) => x.name === wanted && sameImages(x.images, images))) {
        skipped.push(wanted);
        continue;
      }
      const name = uniqueName(wanted, s.routines);
      s.routines.push({
        id: newId(),
        name,
        images: images.map((i) => ({ id: newId(), name: String(i.name || "Image"), pattern: [...i.dots].map((c) => c === "1"), color: validColor(i.color) })),
      });
      (name === wanted ? added : renamed).push(name === wanted ? name : `"${wanted}" as "${name}"`);
    }
  });
  const parts = [];
  if (added.length) parts.push(`Added ${added.map((n) => `"${n}"`).join(", ")}.`);
  if (renamed.length) parts.push(`Added ${renamed.join(", ")}, because you already have a routine with that name. Yours is unchanged; rename either one by opening it.`);
  if (skipped.length) parts.push(`Skipped ${skipped.map((n) => `"${n}"`).join(", ")}: you already have ${skipped.length === 1 ? "it" : "them"}.`);
  msg.textContent = parts.join(" ") || "No routines found in that text.";
  if (added.length || renamed.length) $("routines-text").value = "";
  renderRoutines();
}

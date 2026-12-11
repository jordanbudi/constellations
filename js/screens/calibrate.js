// Calibration: move, resize and rotate a card-shaped outline until it sits
// exactly under the real card. All 98 reveal holes are lit while you do this,
// so you know it's right when every one of them shines through the card.
//
//   one finger   drag to move
//   two fingers  pinch to resize, twist to rotate
//   buttons      fine nudges (1 px, 0.5% size, 0.25°); hold to repeat
//   Lock         stops touches moving the outline, so laying the card down
//                doesn't knock it; then fine-tune with the buttons
//   Card / Top / Bottom
//                what the buttons adjust. "Top" and "Bottom" move just that
//                grid of dots (1 px per tap) and − / + change the hole spacing.
//                This corrects the hole map itself for your card, and is saved
//                as the card geometry (Settings → Card geometry shows the numbers).

import * as store from "../storage.js";
import { fitCanvas, clear, drawDots, drawCardOutline } from "../render.js";
import { allOnPattern } from "../glyphs.js";
import { HOLES_PER_GRID } from "../geometry.js";

let ctx = null;
let calib = null; // working copy until saved
let detach = null;
let locked = false;
let geo = null; // working copy of the card geometry until saved
let target = "card"; // what the buttons adjust: "card" | "top" | "bottom"

const $ = (id) => document.getElementById(id);

function defaultCalibration() {
  const w = Math.min(window.innerWidth * 0.6, 260);
  return { cx: window.innerWidth / 2, cy: window.innerHeight / 2, width: w, angle: 0 };
}

export function startCalibrate({ onDone }) {
  const state = store.load();
  calib = { ...(state.calibration || defaultCalibration()) };
  geo = structuredClone(state.geometry);
  target = "card";
  showTarget();
  window.scrollTo(0, 0);
  ctx = fitCanvas($("calib-canvas"));
  $("calib-bar").hidden = false;
  $("calib-show").hidden = true;
  $("calib-help").hidden = false;
  locked = false;
  showLock();
  draw();
  detach = attach(onDone);
}

export function stopCalibrate() {
  detach?.();
  detach = null;
}

function showLock() {
  const b = $("calib-lock");
  b.textContent = locked ? "🔒 Locked" : "🔓 Unlocked";
  b.classList.toggle("selected", locked);
}

function showTarget() {
  document.querySelectorAll("[data-target]").forEach((b) => b.classList.toggle("selected", b.dataset.target === target));
}

function draw() {
  const state = { ...store.load(), calibration: calib, geometry: geo };
  clear(ctx);
  drawCardOutline(ctx, state, "calibrate");
  if (target === "card") {
    drawDots(ctx, allOnPattern(), state, 1);
  } else {
    // Bright dots for the grid being adjusted, faint for the other one.
    const top = allOnPattern().map((_, i) => i < HOLES_PER_GRID);
    const bottom = top.map((x) => !x);
    drawDots(ctx, target === "top" ? top : bottom, state, 1);
    drawDots(ctx, target === "top" ? bottom : top, state, 0.25);
  }
}

function attach(onDone) {
  const canvas = $("calib-canvas");
  const pointers = new Map();
  let start = null; // gesture snapshot

  const snapshot = () => {
    const pts = [...pointers.values()];
    if (pts.length === 1) return { mode: "drag", p: pts[0], calib: { ...calib } };
    const [a, b] = pts;
    return {
      mode: "pinch",
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      dist: Math.hypot(b.x - a.x, b.y - a.y),
      ang: Math.atan2(b.y - a.y, b.x - a.x),
      calib: { ...calib },
    };
  };

  const down = (e) => {
    $("calib-help").hidden = true;
    if (locked) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size <= 2) start = snapshot();
    $("calib-help").hidden = true;
  };
  const move = (e) => {
    if (locked || !pointers.has(e.pointerId) || !start) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.values()];
    if (start.mode === "drag" && pts.length === 1) {
      calib.cx = start.calib.cx + (pts[0].x - start.p.x);
      calib.cy = start.calib.cy + (pts[0].y - start.p.y);
    } else if (start.mode === "pinch" && pts.length >= 2) {
      const [a, b] = pts;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      calib.width = Math.max(60, start.calib.width * (dist / start.dist));
      calib.angle = start.calib.angle + (ang - start.ang);
      calib.cx = start.calib.cx + (mid.x - start.mid.x);
      calib.cy = start.calib.cy + (mid.y - start.mid.y);
    }
    draw();
  };
  const up = (e) => {
    pointers.delete(e.pointerId);
    start = pointers.size ? snapshot() : null;
  };

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  // Moving a grid: 1 screen px in card units.
  const du = () => 1 / calib.width;
  const dv = () => 1 / (calib.width * geo.aspect);
  const grid = () => geo[target];
  const gridNudges = {
    left: () => (grid().u -= du()),
    right: () => (grid().u += du()),
    up: () => (grid().v -= dv()),
    down: () => (grid().v += dv()),
    bigger: () => ((geo.pitchU *= 1.002), (geo.pitchV *= 1.002)),
    smaller: () => ((geo.pitchU /= 1.002), (geo.pitchV /= 1.002)),
    cw: () => {},
    ccw: () => {},
  };
  const cardNudges = {
    left: () => (calib.cx -= 1),
    right: () => (calib.cx += 1),
    up: () => (calib.cy -= 1),
    down: () => (calib.cy += 1),
    bigger: () => (calib.width *= 1.005),
    smaller: () => (calib.width /= 1.005),
    cw: () => (calib.angle += Math.PI / 720),
    ccw: () => (calib.angle -= Math.PI / 720),
  };
  const nudges = new Proxy({}, { get: (_, k) => (target === "card" ? cardNudges : gridNudges)[k] });
  // Nudge once on press, then repeat (speeding up) while held.
  let repeat = 0;
  const stopRepeat = () => clearTimeout(repeat);
  const onNudge = (e) => {
    const k = e.target.closest("[data-nudge]")?.dataset.nudge;
    if (!k) return;
    e.preventDefault();
    stopRepeat();
    let wait = 350;
    const step = () => {
      nudges[k]();
      draw();
      repeat = setTimeout(step, wait);
      wait = Math.max(30, wait * 0.8);
    };
    step();
  };
  const onTarget = (e) => {
    const t = e.target.closest("[data-target]")?.dataset.target;
    if (!t) return;
    target = t;
    showTarget();
    draw();
  };
  const onLock = () => {
    locked = !locked;
    pointers.clear();
    start = null;
    showLock();
  };
  const onReset = () => {
    if (target === "card") calib = defaultCalibration();
    else geo = structuredClone(store.DEFAULT_GEOMETRY_COPY());
    draw();
  };
  // Hiding the bar leaves a small "Show controls" button in the bottom-left
  // corner to bring it back.
  const onHide = () => {
    $("calib-bar").hidden = true;
    $("calib-show").hidden = false;
  };
  const onShow = () => {
    $("calib-bar").hidden = false;
    $("calib-show").hidden = true;
  };
  const onSave = () => {
    store.update((s) => {
      s.calibration = { ...calib };
      s.geometry = structuredClone(geo);
    });
    onDone();
  };
  const onResize = () => {
    ctx = fitCanvas(canvas);
    draw();
  };

  // The help text goes away on the first touch anywhere, or after 8 seconds.
  const hideHelp = () => ($("calib-help").hidden = true);
  const helpTimer = setTimeout(hideHelp, 8000);
  $("calib-bar").addEventListener("pointerdown", hideHelp);
  $("calib-bar").addEventListener("pointerdown", onNudge);
  window.addEventListener("pointerup", stopRepeat);
  window.addEventListener("pointercancel", stopRepeat);
  $("calib-lock").addEventListener("click", onLock);
  $("calib-bar").addEventListener("click", onTarget);
  $("calib-reset").addEventListener("click", onReset);
  $("calib-hide").addEventListener("click", onHide);
  $("calib-done").addEventListener("click", onSave);
  $("calib-show").addEventListener("click", onShow);
  window.addEventListener("resize", onResize);

  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    $("calib-show").removeEventListener("click", onShow);
    stopRepeat();
    clearTimeout(helpTimer);
    $("calib-bar").removeEventListener("pointerdown", hideHelp);
    $("calib-bar").removeEventListener("pointerdown", onNudge);
    window.removeEventListener("pointerup", stopRepeat);
    window.removeEventListener("pointercancel", stopRepeat);
    $("calib-lock").removeEventListener("click", onLock);
    $("calib-bar").removeEventListener("click", onTarget);
    $("calib-reset").removeEventListener("click", onReset);
    $("calib-hide").removeEventListener("click", onHide);
    $("calib-done").removeEventListener("click", onSave);
    window.removeEventListener("resize", onResize);
  };
}

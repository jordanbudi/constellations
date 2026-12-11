// The performance screen. Two layers: the background (black, white, or your
// own screenshot, see background.js) and a transparent canvas on top.
//   1st tap  → card outline appears so you can place the card (if turned on)
//   2nd tap  → outline becomes a black card shape under the card (so decoy
//              holes stay dark); after the delay the dots fade in, stay lit,
//              then fade out; the black shape then fades away
//   then     → just the background again, or the redirect page if turned on
//
// To leave: press and hold anywhere for about 1 second, or tap with two fingers.
// In test mode (#test) all holes light at once and stay lit until you leave.

import * as store from "../storage.js";
import { fitCanvas, clear, drawDots, drawCardOutline, drawSilhouette } from "../render.js";
import { applyBackground } from "../background.js";

const canvas = () => document.getElementById("stage-canvas");

let ctx = null;
let run = null; // current run state; null when stopped

export function startStage(pattern, { onExit, test = false } = {}) {
  const state = store.load();
  ctx = fitCanvas(canvas());
  clear(ctx, true);
  applyBackground(document.getElementById("stage-bg"), state.settings);
  run = {
    pattern,
    onExit,
    test,
    phase: "idle", // idle → guide → waiting → in → hold → out → done
    timers: [],
    raf: 0,
    wakeLock: null,
  };

  requestWakeLock(run);
  attachInput(run);

  if (!state.calibration) {
    drawMessage("Calibrate first (hold to go back)");
    return;
  }
  if (test) {
    drawSilhouette(ctx, state, 1);
    drawDots(ctx, pattern, state, 1);
    run.phase = "done";
  } else if (!state.settings.showGuideOnFirstTap) {
    run.phase = "guide"; // the next tap starts the countdown
  }
}

export function stopStage() {
  if (!run) return;
  run.timers.forEach(clearTimeout);
  cancelAnimationFrame(run.raf);
  run.detach?.();
  run.wakeLock?.release?.().catch(() => {});
  run = null;
}

function onTap() {
  const state = store.load();
  if (!run || !state.calibration) return;
  if (run.phase === "idle") {
    run.phase = "guide";
    clear(ctx, true);
    drawCardOutline(ctx, state, "guide");
  } else if (run.phase === "guide") {
    run.phase = "waiting";
    clear(ctx, true);
    drawSilhouette(ctx, state, 1);
    startSequence(state);
  }
  // Taps during the reveal are ignored so a nervous double tap can't break it.
}

function startSequence(state) {
  const s = state.settings;
  const r = run;
  r.timers.push(
    setTimeout(() => {
      animate(r, s.fadeInSec, 0, 1, () => {
        r.phase = "hold";
        r.timers.push(
          setTimeout(() => {
            animate(r, s.fadeOutSec, 1, 0, () => finish(r, s));
          }, s.holdSec * 1000)
        );
      });
    }, s.delaySec * 1000)
  );
}

// Animates from `from` to `to` over `seconds`. `paint(value)` draws one frame.
function tween(r, seconds, from, to, paint, done) {
  const start = performance.now();
  const dur = Math.max(0.001, seconds * 1000);
  const frame = (now) => {
    if (run !== r) return;
    const t = Math.min(1, (now - start) / dur);
    const eased = t * t * (3 - 2 * t); // smoothstep
    clear(ctx, true);
    paint(from + (to - from) * eased);
    if (t < 1) r.raf = requestAnimationFrame(frame);
    else done();
  };
  r.raf = requestAnimationFrame(frame);
}

function animate(r, seconds, from, to, done) {
  const state = store.load();
  r.phase = to > from ? "in" : "out";
  tween(r, seconds, from, to, (a) => {
    drawSilhouette(ctx, state, 1);
    drawDots(ctx, r.pattern, state, a);
  }, done);
}

function finish(r, s) {
  r.phase = "done";
  if (s.redirect && s.redirectUrl) {
    location.replace(s.redirectUrl);
    return;
  }
  const state = store.load();
  r.timers.push(
    setTimeout(() => {
      tween(r, 0.4, 1, 0, (a) => drawSilhouette(ctx, state, a), () => clear(ctx, true));
    }, s.clearAfterSec * 1000)
  );
}

function drawMessage(text) {
  ctx.save();
  ctx.fillStyle = "#666";
  ctx.font = "16px -apple-system, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, window.innerWidth / 2, window.innerHeight / 2);
  ctx.restore();
}

function attachInput(r) {
  const el = canvas();
  let holdTimer = 0;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let exited = false;

  const exit = () => {
    if (exited) return;
    exited = true;
    r.onExit?.();
  };

  const down = (e) => {
    e.preventDefault();
    if (e.touches && e.touches.length >= 2) return exit();
    const p = e.touches ? e.touches[0] : e;
    startX = p.clientX;
    startY = p.clientY;
    moved = false;
    holdTimer = setTimeout(exit, 900);
  };
  const move = (e) => {
    const p = e.touches ? e.touches[0] : e;
    if (Math.hypot(p.clientX - startX, p.clientY - startY) > 12) {
      moved = true;
      clearTimeout(holdTimer);
    }
  };
  const up = (e) => {
    e.preventDefault();
    clearTimeout(holdTimer);
    if (!exited && !moved) onTap();
  };

  const opts = { passive: false };
  el.addEventListener("touchstart", down, opts);
  el.addEventListener("touchmove", move, opts);
  el.addEventListener("touchend", up, opts);
  el.addEventListener("mousedown", down);
  el.addEventListener("mousemove", move);
  el.addEventListener("mouseup", up);
  const onResize = () => {
    ctx = fitCanvas(el);
    clear(ctx, true);
  };
  window.addEventListener("resize", onResize);

  r.detach = () => {
    clearTimeout(holdTimer);
    el.removeEventListener("touchstart", down, opts);
    el.removeEventListener("touchmove", move, opts);
    el.removeEventListener("touchend", up, opts);
    el.removeEventListener("mousedown", down);
    el.removeEventListener("mousemove", move);
    el.removeEventListener("mouseup", up);
    window.removeEventListener("resize", onResize);
  };
}

// Keeps the screen from dimming or locking during the routine (where supported).
async function requestWakeLock(r) {
  try {
    r.wakeLock = await navigator.wakeLock?.request("screen");
  } catch {
    /* not supported or not allowed; fine */
  }
}

// The performance screen: the background (black, white, or your own
// screenshot, painted on the page, see background.js) with a transparent
// canvas on top.
//   1st tap   → gray card outline appears so you can place the card
//   2nd touch → outline disappears (or stays a while / until the reveal,
//               Settings → Card outline), then the spectator just sees the
//               screen through every hole
//   delay     → the reveal (black card shape + lit dots) appears, instantly
//               or with a fade (Settings → Reveal appears)
//   stay lit  → then the reveal vanishes, instantly or with a fade
//               (Settings → Reveal goes away)
//   cleanup   → stay on the background, or open a page after a delay, or open
//               it when you hold the bottom-left corner (Settings → Cleanup)
//
// To leave: tap the invisible button in the bottom-left corner (any time), or
// press and hold for 1.5 s before the first tap or after the reveal.
// In test mode (#test) all holes light at once and stay lit until you leave.

import * as store from "../storage.js";
import { fitCanvas, clear, drawDots, drawCardOutline, drawSilhouette } from "../render.js";
import { applyBackground, removeBackground, setRotatedLayer } from "../background.js";

const canvas = () => document.getElementById("stage-canvas");

let ctx = null;
let run = null; // current run state; null when stopped

// iPhone web apps can't lock rotation. If the phone tips sideways, the browser
// rotates the page, which would turn the wallpaper and move the dots off the
// card. With Settings → "Hold position if the phone rotates" on, the stage
// layer is turned back the other way so everything stays put on the glass.
function layoutStage() {
  const el = document.getElementById("stage");
  const sideways = window.innerWidth > window.innerHeight;
  if (!sideways || !store.load().settings.holdPortrait) {
    el.style.width = el.style.height = el.style.transform = el.style.transformOrigin = "";
    setRotatedLayer(null);
    return;
  }
  const angle = window.orientation ?? screen.orientation?.angle ?? 90;
  el.style.width = window.innerHeight + "px"; // portrait width
  el.style.height = window.innerWidth + "px"; // portrait height
  el.style.transformOrigin = "0 0";
  el.style.transform =
    angle === 90
      ? `translateY(${window.innerHeight}px) rotate(-90deg)`
      : `translateX(${window.innerWidth}px) rotate(90deg)`;
  setRotatedLayer(el);
}

export function startStage(pattern, { onExit, test = false, color = "" } = {}) {
  const state = store.load();
  window.scrollTo(0, 0);
  applyBackground(state.settings);
  layoutStage();
  ctx = fitCanvas(canvas());
  clear(ctx, true);
  run = {
    repaint: null, // redraws whatever is on screen now (used after a resize/rotation)
    pattern,
    color, // a custom routine image's own color ("" = the usual dot color)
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
    drawMessage("Calibrate first (press and hold to go back)");
    return;
  }
  if (test) {
    run.repaint = () => {
      drawSilhouette(ctx, state, 1);
      drawDots(ctx, pattern, state, 1, color);
    };
    run.repaint();
    run.phase = "done";
  } else if (!state.settings.showGuideOnFirstTap) {
    run.phase = "guide"; // the next tap starts the countdown
  }
}

export function stopStage() {
  removeBackground();
  const el = document.getElementById("stage");
  el.style.width = el.style.height = el.style.transform = el.style.transformOrigin = "";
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
    run.repaint = () => drawCardOutline(ctx, state, "guide");
    run.repaint();
  } else if (run.phase === "guide") {
    run.phase = "waiting";
    // The outline can stay a while (or until the reveal) to help keep the
    // card lined up: Settings → Card outline.
    const s = state.settings;
    const r = run;
    const wipe = () => {
      r.repaint = null;
      clear(ctx, true);
    };
    if (s.guideKeep === "never") wipe(); // background only: every hole shows light
    else if (s.guideKeep === "for") {
      r.timers.push(setTimeout(() => r.phase === "waiting" && wipe(), s.guideStaySec * 1000));
    } // "until": left as is; the reveal draws over it
    startSequence(state);
  }
  // Touches during the reveal are ignored so the card can't break it.
}

function paintReveal(r, state, opacity) {
  r.repaint = () => {
    drawSilhouette(ctx, state, opacity);
    drawDots(ctx, r.pattern, state, opacity, r.color);
  };
  clear(ctx, true);
  r.repaint();
}

function startSequence(state) {
  const s = state.settings;
  const r = run;
  const later = (sec, fn) => r.timers.push(setTimeout(fn, sec * 1000));

  later(s.delaySec, () => {
    r.phase = "in";
    const shown = () => {
      r.phase = "hold";
      later(s.holdSec, () => {
        r.phase = "out";
        if (s.revealOut === "fade") tween(r, s.fadeOutSec, 1, 0, (a) => paintReveal(r, state, a), () => finish(r, s));
        else finish(r, s);
      });
    };
    if (s.revealIn === "fade") tween(r, s.fadeInSec, 0, 1, (a) => paintReveal(r, state, a), shown);
    else {
      paintReveal(r, state, 1);
      shown();
    }
  });
}

// Animates from `from` to `to` over `seconds`. `paint(value)` draws one frame.
function tween(r, seconds, from, to, paint, done) {
  const start = performance.now();
  const dur = Math.max(0.001, seconds * 1000);
  const frame = (now) => {
    if (run !== r) return;
    const t = Math.min(1, (now - start) / dur);
    const eased = t * t * (3 - 2 * t); // smoothstep
    paint(from + (to - from) * eased);
    if (t < 1) r.raf = requestAnimationFrame(frame);
    else done();
  };
  r.raf = requestAnimationFrame(frame);
}

function finish(r, s) {
  r.phase = "done";
  r.repaint = null;
  clear(ctx, true);
  if (s.cleanup === "auto" && s.redirectUrl) {
    r.timers.push(setTimeout(() => location.replace(s.redirectUrl), s.cleanupDelaySec * 1000));
  }
}

function drawMessage(text) {
  ctx.save();
  ctx.fillStyle = "#666";
  ctx.font = "16px -apple-system, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, window.innerWidth / 2, window.innerHeight / 2); // "Calibrate first" notice
  ctx.restore();
}

// Touch handling. A card lying on the screen, and the fingers holding it,
// register as long or multi-finger touches, so:
//   - the "hold to exit" gesture only works before the first tap (idle) and
//     after the reveal is over (done), never while the card is on the screen
//   - in the guide phase, the moment anything touches the screen (finger or
//     card press) the countdown starts. We don't wait for a lift, because iOS
//     often cancels a large or flat contact instead of reporting it lifting
//   - once the countdown starts, every touch is ignored until the reveal ends
//   - an invisible button in the bottom-left corner exits at any time: a
//     quick, single-finger tap that starts and ends inside it
const EXIT_HOLD_MS = 1500;
const CORNER_PX = 80; // size of the invisible exit button
const CORNER_TAP_MS = 600;

// Measured against the stage itself, which is taller than window.innerHeight
// in the iPhone home-screen app.
const inCorner = (p) => {
  const box = canvas().getBoundingClientRect();
  return p.clientX < box.left + CORNER_PX && p.clientY > box.bottom - CORNER_PX;
};

function attachInput(r) {
  const el = canvas();
  let holdTimer = 0;
  let exited = false;

  const exit = () => {
    if (exited) return;
    exited = true;
    r.onExit?.();
  };
  const canExit = () => r.phase === "idle" || r.phase === "done" || !store.load().calibration;

  let cornerStart = 0; // time a corner-only touch began, 0 if not a corner tap

  const down = (e) => {
    e.preventDefault();
    clearTimeout(holdTimer);
    const all = e.touches ? [...e.touches] : [e];
    cornerStart = all.length === 1 && inCorner(all[0]) ? performance.now() : 0;
    if (r.phase === "guide" && !cornerStart) {
      onTap(); // starts the countdown right away
      return;
    }
    if (canExit()) {
      // Cleanup "hold": after the reveal, holding the bottom-left corner opens
      // the page instead of going back to the app.
      const s = store.load().settings;
      const cleanupHold = r.phase === "done" && cornerStart && s.cleanup === "hold" && s.redirectUrl;
      holdTimer = setTimeout(cleanupHold ? () => location.replace(s.redirectUrl) : exit, EXIT_HOLD_MS);
    }
  };
  const up = (e) => {
    e.preventDefault();
    clearTimeout(holdTimer);
    const lifted = e.changedTouches ? e.changedTouches[0] : e;
    if (cornerStart && inCorner(lifted) && performance.now() - cornerStart < CORNER_TAP_MS) {
      return exit();
    }
    // idle → guide happens on lift of the last finger. (Guide → countdown is
    // handled on touch down above.)
    if (e.touches && e.touches.length > 0) return;
    if (!exited && r.phase === "idle") onTap();
  };
  const cancel = () => clearTimeout(holdTimer);

  const opts = { passive: false };
  el.addEventListener("touchstart", down, opts);
  el.addEventListener("touchend", up, opts);
  el.addEventListener("touchcancel", cancel, opts);
  el.addEventListener("mousedown", down);
  el.addEventListener("mouseup", up);
  // Rotation or resize: lay the stage out again and redraw what was showing,
  // so a mid-routine wobble doesn't wipe the reveal.
  const onResize = () => {
    layoutStage();
    ctx = fitCanvas(el);
    clear(ctx, true);
    r.repaint?.();
  };
  window.addEventListener("resize", onResize);

  r.detach = () => {
    clearTimeout(holdTimer);
    el.removeEventListener("touchstart", down, opts);
    el.removeEventListener("touchend", up, opts);
    el.removeEventListener("touchcancel", cancel, opts);
    el.removeEventListener("mousedown", down);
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

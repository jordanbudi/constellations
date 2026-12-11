// Drawing on the full-screen canvas: lit dots, and the card outline guide.

import { holePositions, cardToScreen, pitchPx } from "./geometry.js";

// Makes a canvas fill the screen at full pixel density. Returns its 2D context
// already scaled so drawing happens in CSS px.
export function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  // Size to the full-screen section (which reaches behind Safari's toolbar),
  // not window.innerHeight (which stops above it).
  const box = canvas.parentElement.getBoundingClientRect();
  const w = Math.round(box.width) || window.innerWidth;
  const h = Math.round(box.height) || window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// Wipes the canvas. Black by default; transparent lets the stage background show.
export function clear(ctx, transparent = false) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (transparent) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  } else {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  ctx.restore();
}

// Black card-shaped patch under the card, so the only light coming through
// the card is from the lit dots (decoy holes stay dark). `opacity` lets it fade.
export function drawSilhouette(ctx, state, opacity = 1) {
  const { calibration: calib, geometry: geo, settings } = state;
  if (!calib || opacity <= 0) return;
  const m = settings.silhouetteMargin;
  const w = calib.width + m * 2;
  const h = calib.width * geo.aspect + m * 2;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(calib.cx, calib.cy);
  ctx.rotate(calib.angle);
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, calib.width * 0.05 + m);
  ctx.fill();
  ctx.restore();
}

// Draws the lit holes of `pattern` (98 booleans) at the given opacity (0–1).
export function drawDots(ctx, pattern, state, opacity = 1) {
  const { calibration: calib, geometry: geo, settings } = state;
  if (!calib || opacity <= 0) return;
  const r = (pitchPx(calib, geo) * 0.6 * settings.dotScale) / 2;
  const holes = holePositions(geo);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = settings.dotColor;
  if (settings.glow) {
    ctx.shadowColor = settings.dotColor;
    ctx.shadowBlur = r * 1.2;
  }
  for (let i = 0; i < holes.length; i++) {
    if (!pattern[i]) continue;
    const p = cardToScreen(holes[i].u, holes[i].v, calib, geo, settings.mirror);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Draws the card-shaped placement guide.
//   style: "guide"  – soft grey card, used on stage for the first tap
//          "calibrate" – brighter outline with a crosshair, used while calibrating
export function drawCardOutline(ctx, state, style = "guide") {
  const { calibration: calib, geometry: geo, settings } = state;
  if (!calib) return;
  // The stage guide is exactly the size of the black patch that replaces it
  // (card + black edge), so nothing changes shape at the switch.
  const m = style === "guide" ? settings.silhouetteMargin : 0;
  const w = calib.width + m * 2;
  const h = calib.width * geo.aspect + m * 2;
  const radius = calib.width * 0.05 + m;
  ctx.save();
  ctx.translate(calib.cx, calib.cy);
  ctx.rotate(calib.angle);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, radius);
  if (style === "calibrate") {
    ctx.fillStyle = "#1d2230";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#8fb3ff";
    ctx.stroke();
    ctx.strokeStyle = "rgba(143,179,255,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(0, h / 2);
    ctx.stroke();
    // Small marker on the top edge so you can tell which way is up.
    ctx.fillStyle = "#8fb3ff";
    ctx.beginPath();
    ctx.moveTo(-8, -h / 2 + 4);
    ctx.lineTo(8, -h / 2 + 4);
    ctx.lineTo(0, -h / 2 + 14);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#3a3a3a";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#5a5a5a";
    ctx.stroke();
  }
  ctx.restore();
}

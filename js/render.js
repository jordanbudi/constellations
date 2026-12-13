// Drawing on the full-screen canvas: lit dots, and the card outline guide.

import { holePositions, cardToScreen, pitchPx } from "./geometry.js";

// Makes a canvas fill the screen at full pixel density. Returns its 2D context
// already scaled so drawing happens in CSS px.
export function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  // Size to the full-screen section (which reaches behind Safari's toolbar),
  // not window.innerHeight (which stops above it).
  // offsetWidth/Height are the layer's own size, unaffected by the rotation
  // the stage applies when the phone is turned sideways.
  const box = canvas.parentElement;
  const w = box.offsetWidth || window.innerWidth;
  const h = box.offsetHeight || window.innerHeight;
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
// the card is from the lit dots (decoy holes stay dark). It is trimmed in from
// the calibrated card edge by settings.patchInset px so it never peeks out
// around the real card; the dot positions don't change. `opacity` lets it fade.
export function drawSilhouette(ctx, state, opacity = 1) {
  const { calibration: calib, geometry: geo, settings } = state;
  if (!calib || opacity <= 0) return;
  const m = -settings.patchInset;
  const w = calib.width + m * 2;
  const h = calib.width * geo.aspect + m * 2;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(calib.cx, calib.cy);
  ctx.rotate(calib.angle);
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, Math.max(0, calib.width * 0.05 + m));
  ctx.fill();
  ctx.restore();
}

// Draws the lit holes of `pattern` (98 booleans) at the given opacity (0–1).
// `color` is a custom routine image's own color; it wins over the dot color
// unless Settings → Custom Routines → colors is turned off.
export function drawDots(ctx, pattern, state, opacity = 1, color = "") {
  const { calibration: calib, geometry: geo, settings } = state;
  if (!calib || opacity <= 0) return;
  const r = (pitchPx(calib, geo) * 0.6 * settings.dotScale) / 2;
  const holes = holePositions(geo);
  ctx.save();
  ctx.globalAlpha = opacity;
  const dotColor = (settings.customColors !== false && color) || settings.dotColor;
  ctx.fillStyle = dotColor;
  // Soft glow: a blurred halo. glowStrength (0.5–4) widens it, and above 1
  // the dots are drawn again on top so the halo stacks up brighter.
  const strength = settings.glow ? settings.glowStrength ?? 1 : 0;
  if (strength > 0) {
    ctx.shadowColor = dotColor;
    ctx.shadowBlur = r * 1.2 * strength;
  }
  const passes = Math.max(1, Math.round(strength));
  for (let pass = 0; pass < passes; pass++) {
    for (let i = 0; i < holes.length; i++) {
      if (!pattern[i]) continue;
      const p = cardToScreen(holes[i].u, holes[i].v, calib, geo, settings.mirror);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Where the card's larger corner hole sits, in card units (measured off a photo).
const BIG_HOLE = { u: 0.093, v: 0.062 };

// Draws the card-shaped placement guide.
//   style: "guide"  – soft gray card, used on stage for the first tap
//          "calibrate" – brighter outline with a crosshair, used while calibrating
export function drawCardOutline(ctx, state, style = "guide") {
  const { calibration: calib, geometry: geo } = state;
  if (!calib) return;
  // The outline is exactly the calibrated card size.
  const w = calib.width;
  const h = calib.width * geo.aspect;
  const radius = calib.width * 0.05;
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
    // The card's one big corner hole, drawn as a dashed ring so you can tell
    // which way round the card goes: big hole at the top left. Its position
    // is approximate (it's a guide for orientation, not for lining up).
    const flip = state.settings.mirror ? -1 : 1;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffcf6b";
    ctx.beginPath();
    ctx.arc(flip * (BIG_HOLE.u - 0.5) * w, (BIG_HOLE.v - 0.5) * h, w * 0.045, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Stage guide. Settings: guideStyle "fill" (gray card), "edge" (just a
    // thin line on the card's edge, which the card hides once it's lined up
    // and which peeks out if it slips) or "corners" (only the four corners of
    // that line, the least to notice), and guideOpacity.
    const st = state.settings;
    ctx.globalAlpha = st.guideOpacity ?? 1;
    if (st.guideStyle === "corners") {
      // Each corner: a short run along one edge, the rounded corner, and a
      // short run along the other edge.
      const arm = w * 0.12;
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = (sx * w) / 2;
        const y = (sy * h) / 2;
        ctx.moveTo(x, y - sy * arm);
        ctx.arcTo(x, y, x - sx * arm, y, radius);
        ctx.lineTo(x - sx * arm, y);
      }
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#9a9a9a";
      ctx.stroke();
    } else {
      if (st.guideStyle !== "edge") {
        ctx.fillStyle = "#3a3a3a";
        ctx.fill();
      }
      ctx.lineWidth = st.guideStyle === "edge" ? 3 : 2;
      ctx.strokeStyle = st.guideStyle === "edge" ? "#9a9a9a" : "#5a5a5a";
      ctx.stroke();
    }
  }
  ctx.restore();
}

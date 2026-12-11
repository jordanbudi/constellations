// Everything the app remembers lives in this phone's localStorage, under one key.
// Nothing is ever sent anywhere.
//
// Note for iPhone: the home-screen app and Safari keep separate storage, so
// calibrate in whichever one you will perform from. Use Settings → Backup to
// copy your setup between them.

import { DEFAULT_GEOMETRY, GEOMETRY_VERSION } from "./geometry.js";

const KEY = "constellations.v1";

export const DEFAULT_SETTINGS = {
  delaySec: 5, // wait after the second tap before dots appear
  fadeInSec: 1.5, // how long the dots take to appear
  holdSec: 3, // how long they stay fully lit
  fadeOutSec: 1.5, // how long they take to disappear
  redirect: false, // after the reveal, open redirectUrl
  redirectUrl: "https://www.google.com/",
  showGuideOnFirstTap: true, // first tap shows the card outline for placement
  dotScale: 1.0, // lit dot diameter as a fraction of hole spacing × 0.6
  dotColor: "#ffffff",
  glow: true, // soft glow around each dot
  mirror: false, // turn on if you place the card face-down on the screen
  background: "black", // what the screen shows around the card: "black" | "white" | "custom"
  silhouetteMargin: 6, // px of extra black around the card edge during the reveal
  clearAfterSec: 1, // after the dots fade out, remove the black card shape after this long
};

function defaults() {
  return {
    calibration: null, // { cx, cy, width, angle } in CSS px; null until calibrated
    settings: { ...DEFAULT_SETTINGS },
    geometry: structuredClone(DEFAULT_GEOMETRY),
    geometryVersion: GEOMETRY_VERSION,
    routines: [], // [{ id, name, pattern: [98 booleans] }]
  };
}

let cache = null;

export function load() {
  if (cache) return cache;
  const base = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) {
      // Saved with older built-in hole positions: switch to the new ones.
      if (saved.geometryVersion !== GEOMETRY_VERSION) {
        saved.geometry = structuredClone(DEFAULT_GEOMETRY);
        saved.geometryVersion = GEOMETRY_VERSION;
      }
      cache = {
        ...base,
        ...saved,
        settings: { ...base.settings, ...(saved.settings || {}) },
        geometry: { ...base.geometry, ...(saved.geometry || {}) },
      };
      return cache;
    }
  } catch (e) {
    console.warn("Could not read saved data, starting fresh", e);
  }
  cache = base;
  return cache;
}

export function save() {
  localStorage.setItem(KEY, JSON.stringify(cache));
}

export function update(fn) {
  fn(load());
  save();
}

export function exportJSON() {
  return JSON.stringify(load(), null, 2);
}

export function importJSON(text) {
  const data = JSON.parse(text);
  cache = null;
  localStorage.setItem(KEY, JSON.stringify(data));
  return load();
}

export const DEFAULT_GEOMETRY_COPY = () => structuredClone(DEFAULT_GEOMETRY);

export function resetGeometry() {
  update((s) => (s.geometry = structuredClone(DEFAULT_GEOMETRY)));
}

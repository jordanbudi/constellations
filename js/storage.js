// Everything the app remembers lives in this phone's localStorage, under one key.
// Nothing is ever sent anywhere.
//
// Note for iPhone: the home-screen app and Safari keep separate storage, so
// calibrate in whichever one you will perform from. Use Settings → Backup to
// copy your setup between them.

import { DEFAULT_GEOMETRY, GEOMETRY_VERSION } from "./geometry.js";

const KEY = "constellations.v1";

export const DEFAULT_SETTINGS = {
  delaySec: 5, // wait after the card goes down before the reveal
  revealIn: "appear", // "appear" (instant) or "fade"
  fadeInSec: 1.5, // fade length when revealIn is "fade"
  holdSec: 3, // how long the reveal stays
  revealOut: "vanish", // "vanish" (instant) or "fade"
  fadeOutSec: 1, // fade length when revealOut is "fade"
  // Cleanup after the reveal (iOS won't let a web app close itself, so these
  // are the ways to get off the trick screen):
  //   "stay"  – stay on the background (your home-screen screenshot)
  //   "auto"  – open redirectUrl cleanupDelaySec after the reveal ends
  //   "hold"  – open redirectUrl when you press and hold the bottom-left corner
  cleanup: "stay",
  cleanupDelaySec: 3,
  redirectUrl: "https://www.google.com/",
  showGuideOnFirstTap: true, // first tap shows the card outline for placement
  guideStyle: "fill", // "fill" (gray card), "edge" (thin line on the card edge) or "corners" (corner marks only)
  guideOpacity: 1, // 0.05–1
  guideKeep: "never", // after the card touches down: "never" | "for" (guideStaySec) | "until" (the reveal)
  guideStaySec: 2,
  dotScale: 1.0, // lit dot diameter as a fraction of hole spacing × 0.6
  dotColor: "#ffffff",
  customColors: true, // custom routine images may reveal in their own color
  glow: true, // soft glow around each dot
  glowStrength: 1, // 0.5–4: how wide and bright the glow is
  mirror: false, // turn on if you place the card face-down on the screen
  holdPortrait: true, // if the phone tips sideways, keep the stage where it is on the glass
  background: "black", // what the screen shows around the card: "black" | "white" | "custom"
  patchInset: 4, // px the black reveal patch is trimmed in from the card edge
  confirmPick: false, // after picking, show "Q♥ · Perform / Change" before the stage
  // Forces: one-tap buttons (★) at the top of each picker. "" = none.
  forceCard: "", // e.g. "QH"
  forceNumber: "", // "0"–"9" (one digit, top grid) or "00"–"99"
  forceEsp: "", // ESP key, e.g. "star"
  forceInitials: "", // one or two letters, e.g. "JB"
  forceSign: "", // sign key, e.g. "leo"
  invertFix: false, // phone uses Invert Colors: flip the reveal back (no reliable way to detect it)
  theme: "auto", // menus: "auto" (match the phone) | "light" | "dark"
  startMode: "cards", // set the app opens on: "cards" | "numbers" | "esp" | "initials" | "signs" | "routines"
  autoStage: false, // open straight to the stage with that set's default force
  suitStyle: "filled", // cards: "filled" | "hollow" suit symbol
  signShow: "symbol", // star signs: "both" | "symbol" | "constellation"
  signGrid: "top", // when showing one: "top" | "bottom" | "both"
};

function defaults() {
  return {
    calibration: null, // { cx, cy, width, angle } in CSS px; null until calibrated
    settings: { ...DEFAULT_SETTINGS },
    geometry: structuredClone(DEFAULT_GEOMETRY),
    geometryVersion: GEOMETRY_VERSION,
    // A routine is a named set of images; an image is a named dot pattern.
    routines: [], // [{ id, name, images: [{ id, name, pattern: [98 booleans] }] }]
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
      // r28–r36 defaulted star signs to symbol + constellation; switch once
      // to the new default (symbol only, top grid).
      if (saved.settings && !saved.signDefaults2) {
        saved.settings.signShow = "symbol";
        saved.settings.signGrid = "top";
        saved.signDefaults2 = true;
      }
      // r44 had "" (None) as the Quick start set; it meant Cards.
      if (saved.settings && saved.settings.startMode === "") saved.settings.startMode = "cards";
      // r31–r32 had invertFix as "auto" | "on" | "off".
      if (saved.settings && typeof saved.settings.invertFix === "string")
        saved.settings.invertFix = saved.settings.invertFix === "on";
      // Older versions had a single "redirect" on/off switch.
      if (saved.settings && "redirect" in saved.settings) {
        if (saved.settings.redirect && !saved.settings.cleanup) {
          saved.settings.cleanup = "auto";
          saved.settings.cleanupDelaySec = 0;
        }
        delete saved.settings.redirect;
      }
      // Before r23 a "routine" was a single pattern. Those become the images
      // of one routine.
      if (Array.isArray(saved.routines) && saved.routines.some((r) => r.pattern && !r.images)) {
        const old = saved.routines.filter((r) => r.pattern && !r.images);
        saved.routines = saved.routines.filter((r) => r.images);
        saved.routines.unshift({
          id: "r" + Date.now().toString(36),
          name: "My routine",
          images: old.map((r) => ({ id: r.id, name: r.name, pattern: r.pattern })),
        });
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

// Takes only the calibration (and per-grid nudges) from someone's backup
// text, keeping this phone's settings and routines. Meant for a friend with
// the exact same phone model.
export function importCalibration(text) {
  const data = JSON.parse(text);
  if (!data.calibration) throw new Error("no calibration");
  update((s) => {
    s.calibration = data.calibration;
    if (data.geometry && data.geometryVersion === GEOMETRY_VERSION) s.geometry = data.geometry;
  });
}

export const DEFAULT_GEOMETRY_COPY = () => structuredClone(DEFAULT_GEOMETRY);

export function resetGeometry() {
  update((s) => (s.geometry = structuredClone(DEFAULT_GEOMETRY)));
}

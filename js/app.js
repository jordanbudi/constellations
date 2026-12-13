// Entry point: a tiny hash router that shows one screen at a time.
//   #home       pick what to reveal
//   #stage      black performance screen (opened by picking something)
//   #test       stage with every hole lit (to check calibration)
//   #calibrate  line the outline up with the real card
//   #builder    tap dots on/off to make custom routines
//   #settings   timings, redirect, look, geometry, backup

import * as store from "./storage.js";
import { initHome, showHome, defaultFor } from "./screens/home.js";
import { startStage, stopStage } from "./screens/stage.js";
import { startCalibrate, stopCalibrate } from "./screens/calibrate.js";
import { initBuilder, showBuilder } from "./screens/builder.js";
import { initSettings, showSettings } from "./screens/settings.js";
import { allOnPattern } from "./glyphs.js";
import { takePending, perform } from "./nav.js";
import { initTheme } from "./theme.js";

const screens = ["home", "stage", "calibrate", "builder", "settings"];


function show(id) {
  for (const s of screens) document.getElementById(s).hidden = s !== id;
  setScreenHeight(); // re-measure --bar-lift for the screen now showing
}

function route() {
  const hash = location.hash.slice(1) || "home";
  stopStage();
  stopCalibrate();

  switch (hash) {
    case "stage":
    {
      const next = takePending();
      if (!next) return (location.hash = "#home");
      show("stage");
      startStage(next.pattern, { color: next.color, onExit: () => (location.hash = "#home") });
      break;
    }
    case "test":
      show("stage");
      startStage(allOnPattern(), { onExit: () => (location.hash = "#home"), test: true });
      break;
    case "calibrate":
      show("calibrate");
      startCalibrate({ onDone: () => (location.hash = "#home") });
      break;
    case "builder":
      show("builder");
      showBuilder();
      break;
    case "settings":
      show("settings");
      showSettings();
      break;
    default:
      show("home");
      showHome();
  }
}

// --screen-h: the physical screen height in the current orientation. Used to
// cap the full-screen layers (see style.css).
function setScreenHeight() {
  const portrait = window.innerHeight >= window.innerWidth;
  const h = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  document.documentElement.style.setProperty("--screen-h", h + "px");
  // In a Safari tab the full-screen layers run underneath Safari's toolbar.
  // --bar-lift is how much of the layer is hidden there, so bottom controls
  // (the calibration bar) can sit above it. The home-screen app has no
  // toolbar, and reports its height unreliably, so it gets no lift.
  const standalone = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  const visible = (window.visualViewport?.height ?? window.innerHeight) + (window.visualViewport?.offsetTop ?? 0);
  const layer = document.querySelector(".screen.fullscreen:not([hidden])");
  const lift = standalone || !layer ? 0 : Math.max(0, layer.getBoundingClientRect().bottom - visible);
  document.documentElement.style.setProperty("--bar-lift", lift + "px");
}
setScreenHeight();
window.addEventListener("resize", setScreenHeight);
window.visualViewport?.addEventListener("resize", setScreenHeight);

store.load();
initHome();
initBuilder();
initSettings();
initTheme(() => location.hash === "#settings" && showSettings());
window.addEventListener("hashchange", route);
// Quick start: on a fresh open, go straight to the stage with the default
// force of the set chosen in Settings → Quick start (if that's turned on).
const quick = (() => {
  const st = store.load();
  const s = st.settings;
  if (!s.autoStage || !s.startMode || !st.calibration) return null;
  if (!["", "#", "#home"].includes(location.hash)) return null;
  return defaultFor(s.startMode, s);
})();
if (quick) perform(quick.pattern, quick.label);
else route();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

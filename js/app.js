// Entry point: a tiny hash router that shows one screen at a time.
//   #home       pick what to reveal
//   #stage      black performance screen (opened by picking something)
//   #test       stage with every hole lit (to check calibration)
//   #calibrate  line the outline up with the real card
//   #builder    tap dots on/off to make custom routines
//   #settings   timings, redirect, look, geometry, backup

import * as store from "./storage.js";
import { initHome, showHome } from "./screens/home.js";
import { startStage, stopStage } from "./screens/stage.js";
import { startCalibrate, stopCalibrate } from "./screens/calibrate.js";
import { initBuilder, showBuilder } from "./screens/builder.js";
import { initSettings, showSettings } from "./screens/settings.js";
import { allOnPattern } from "./glyphs.js";
import { takePending } from "./nav.js";

const screens = ["home", "stage", "calibrate", "builder", "settings"];


function show(id) {
  for (const s of screens) document.getElementById(s).hidden = s !== id;
}

function route() {
  const hash = location.hash.slice(1) || "home";
  stopStage();
  stopCalibrate();

  switch (hash) {
    case "stage":
    {
      const pattern = takePending();
      if (!pattern) return (location.hash = "#home");
      show("stage");
      startStage(pattern, { onExit: () => (location.hash = "#home") });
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

// Full-screen height for the stage and calibration. On iPhone, a home-screen
// app with a see-through status bar reports a viewport that is short by the
// status bar's height, leaving a black band at the bottom. The physical
// screen height doesn't have that problem, so use whichever is taller.
function setFullHeight() {
  const portrait = window.innerHeight >= window.innerWidth;
  const screenH = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const h = Math.max(window.innerHeight, document.documentElement.clientHeight, screenH);
  document.documentElement.style.setProperty("--full-h", h + "px");
}
setFullHeight();
window.addEventListener("resize", setFullHeight);
window.addEventListener("orientationchange", setFullHeight);

store.load();
initHome();
initBuilder();
initSettings();
window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

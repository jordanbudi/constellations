// Shared navigation helper so screens can start a reveal without importing app.js.

import * as store from "./storage.js";

let pending = null;
const $ = (id) => document.getElementById(id);

// Show `pattern` (98 booleans) on the stage. `label` (e.g. "Q♥") is shown on
// the confirm sheet when Settings → Confirm before performing is on.
export function perform(pattern, label = "") {
  if (store.load().settings.confirmPick) return confirmSheet(pattern, label);
  go(pattern);
}

function go(pattern) {
  pending = pattern;
  location.hash = "#stage";
}

// A last look at what's loaded, while the phone is still facing you.
// Perform goes to the stage; Change closes the sheet so you can re-pick.
function confirmSheet(pattern, label) {
  const sheet = $("confirm");
  $("confirm-label").textContent = label || "Ready";
  $("confirm-label").classList.toggle("red", /[♥♦]/.test(label));
  scrollTo(0, 0);
  sheet.hidden = false;
  $("confirm-go").onclick = () => {
    sheet.hidden = true;
    go(pattern);
  };
  $("confirm-change").onclick = () => (sheet.hidden = true);
}

// Used by the router: takes the waiting pattern (once).
export function takePending() {
  const p = pending;
  pending = null;
  return p;
}

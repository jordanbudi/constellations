// Shared navigation helper so screens can start a reveal without importing app.js.

let pending = null;

// Show `pattern` (98 booleans) on the stage. `label` (e.g. "Q♥") is for
// callers' own display; the stage doesn't use it. `color` is a custom routine
// image's own reveal color ("" = the usual dot color).
export function perform(pattern, label = "", color = "") {
  pending = { pattern, color };
  location.hash = "#stage";
}

// Used by the router: takes the waiting { pattern, color } (once).
export function takePending() {
  const p = pending;
  pending = null;
  return p;
}

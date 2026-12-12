// Shared navigation helper so screens can start a reveal without importing app.js.

let pending = null;

// Show `pattern` (98 booleans) on the stage. `label` (e.g. "Q♥") is for
// callers' own display; the stage doesn't use it.
export function perform(pattern, label = "") {
  pending = pattern;
  location.hash = "#stage";
}

// Used by the router: takes the waiting pattern (once).
export function takePending() {
  const p = pending;
  pending = null;
  return p;
}

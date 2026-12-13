// Light/dark theme for the menus (Home, Builder, Settings). The stage and
// Calibrate always stay dark (see css), so the theme never touches a reveal.
//   settings.theme: "auto" (match the phone) | "light" | "dark"
// The sun/moon button at the top right of each menu screen flips between
// light and dark and remembers it; Settings → Look → Theme can set it back
// to "Match my phone".

import * as store from "./storage.js";

const phoneDark = window.matchMedia("(prefers-color-scheme: dark)");
const phoneInverted = window.matchMedia("(inverted-colors: inverted)");

export function currentTheme() {
  const t = store.load().settings.theme;
  if (t === "light" || t === "dark") return t;
  return phoneDark.matches ? "dark" : "light";
}

export function applyTheme() {
  const t = currentTheme();
  // Invert Colors guard (see css): settings.invertFix "auto" | "on" | "off".
  const fix = store.load().settings.invertFix;
  document.documentElement.classList.toggle("invert-fix", fix === "on" || (fix !== "off" && phoneInverted.matches));
  document.documentElement.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = t === "light" ? "#f5f6f8" : "#000000";
  for (const b of document.querySelectorAll(".theme-btn")) {
    // Shows what a tap switches TO.
    b.textContent = t === "light" ? "☾" : "☀︎";
    b.setAttribute("aria-label", t === "light" ? "Switch to dark theme" : "Switch to light theme");
  }
}

// Adds the toggle to every menu screen's header. onChange runs after a flip
// (Settings uses it to update its Theme dropdown).
export function initTheme(onChange = () => {}) {
  for (const header of document.querySelectorAll(".screen:not(.fullscreen) header.top")) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "theme-btn";
    b.addEventListener("click", () => {
      const next = currentTheme() === "light" ? "dark" : "light";
      store.update((s) => (s.settings.theme = next));
      applyTheme();
      onChange();
    });
    header.append(b);
  }
  phoneDark.addEventListener("change", applyTheme);
  phoneInverted.addEventListener("change", applyTheme);
  applyTheme();
}

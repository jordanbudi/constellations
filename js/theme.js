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
    // A two-sided switch: sun on the left, moon on the right; the current
    // theme's side is highlighted.
    b.dataset.on = t;
    b.setAttribute("aria-label", t === "light" ? "Light theme on. Switch to dark" : "Dark theme on. Switch to light");
  }
}

// Adds the toggle to every menu screen's header. onChange runs after a flip
// (Settings uses it to update its Theme dropdown).
export function initTheme(onChange = () => {}) {
  for (const header of document.querySelectorAll(".screen:not(.fullscreen) header.top")) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "theme-btn";
    b.innerHTML = '<span class="sun"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg></span><span class="moon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></span>';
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

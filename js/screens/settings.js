// Settings: picking, default forces, timings, background, cleanup, look, backup.
// Every change saves immediately; there is no Save button to forget.
//
// To add a setting: add a default in storage.js (DEFAULT_SETTINGS) and a row
// to FIELDS below. The form builds itself from FIELDS.

import * as store from "../storage.js";
import { applyTheme } from "../theme.js";
import { saveBackground, loadBackground, clearBackground } from "../background.js";
import { APP_VERSION } from "../version.js";
import { VALUE_ORDER, SUITS, SUIT_ORDER, ESP, ESP_ORDER, SIGNS, SIGN_ORDER } from "../glyphs.js";

const $ = (id) => document.getElementById(id);

// Each field can have:
//   help  – one line of explanation shown under it
//   when  – (settings) => true if the field matters right now; otherwise it is
//           grayed out (e.g. fade length only matters when "Fade in" is chosen)
//   group – a small label above a run of sections (Routines, Performance & Reveal, Display)
//   clean – (value) => value, tidies typed text before it's saved
const NONE = [["", "None"]];
// Which default-force setting belongs to each set (for Quick start).
// Helper text, with every "When On:" / "When Off:" in bold.
function setHelp(el, text) {
  el.textContent = "";
  for (const part of text.split(/(When O(?:n|ff):)/)) {
    if (/^When O(n|ff):$/.test(part)) {
      const b = document.createElement("strong");
      b.textContent = part;
      el.append(b);
    } else if (part) el.append(part);
  }
}

const SET_NAME = { cards: "Cards", numbers: "Numbers", esp: "ESP", initials: "Initials", signs: "Star Signs", routines: "Custom Routines" };
const FORCE_KEY = { cards: "forceCard", numbers: "forceNumber", esp: "forceEsp", initials: "forceInitials", signs: "forceSign" };
const CARD_OPTIONS = NONE.concat(
  SUIT_ORDER.flatMap((s) => VALUE_ORDER.map((v) => [v + s, v + SUITS[s].symbol]))
);
const two = (n) => String(n).padStart(2, "0");
const NUMBER_OPTIONS = NONE.concat(
  Array.from({ length: 10 }, (_, n) => [String(n), `${n} (one digit)`]),
  Array.from({ length: 100 }, (_, n) => [two(n), two(n)])
);
const ESP_OPTIONS = NONE.concat(ESP_ORDER.map((k) => [k, `${ESP[k].symbol} ${ESP[k].name}`]));
const SIGN_OPTIONS = NONE.concat(SIGN_ORDER.map((k) => [k, `${SIGNS[k].symbol} ${SIGNS[k].name}`]));

const FIELDS = [
  { group: "Routines" },
  { section: "Picking" },
  { key: "confirmPick", label: "Confirm before performing", type: "check",
    help: "When On: tapping only selects, and a \"Ready to perform with Q♥\" button at the bottom opens the performance stage. It stays grayed out until the pick is complete.\nWhen Off: the last tap of a pick opens the performance stage straight away." },

  { section: "Default forces", note: "A default force starts pre-selected when you open that mode, labeled \"Default force\", with the Ready button already live: one tap to perform. Tap anything else to pick something different. None = no default." },
  { key: "forceCard", label: "Card", type: "select", options: CARD_OPTIONS },
  { key: "forceNumber", label: "Number", type: "select", options: NUMBER_OPTIONS },
  { key: "forceEsp", label: "ESP symbol", type: "select", options: ESP_OPTIONS },
  { key: "forceInitials", label: "Initials", type: "text",
    clean: (v) => v.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2), help: "One or two letters, e.g. JB. Leave empty for none." },
  { key: "forceSign", label: "Star sign", type: "select", options: SIGN_OPTIONS },

  { section: "Quick start" },
  { key: "startMode", label: "Open the app on", type: "select", options: [
      ["cards", "Cards"],
      ["numbers", "Numbers"],
      ["esp", "ESP"],
      ["initials", "Initials"],
      ["signs", "Star Signs"],
      ["routines", "Custom Routines"],
    ], help: "Which routine is showing when you open the app." },
  { key: "autoStage", label: "Go straight to the stage", type: "check",
    when: (s) => !!s.startMode && !!s[FORCE_KEY[s.startMode]],
    help: (s) => "Only works when the routine chosen above has a default force." + (s.startMode !== "routines" && !s[FORCE_KEY[s.startMode]] ? ` You haven't selected a default force for ${SET_NAME[s.startMode]} yet, so the app will open to the menu with ${SET_NAME[s.startMode]} showing and not directly to the stage.` : "") + "\n\nNote: Custom Routines don't have default forces, so going straight to the stage isn't available for them.\n\nWhen On: opening the app skips the menu and goes right to the stage with that default force, so it's zero taps to perform. If you launch the app and decide you want to go in a different direction from the force, tap the bottom-left corner of the stage to get back to the menu and pick something else.\n\nSkipping straight to the performance stage only happens when the app starts fresh. If you switched away and left it running in the background, coming back shows whatever screen you left it on, and phones sometimes close background apps on their own. To be sure it goes straight to the stage, close the app fully first (swipe it away in the app switcher), then open it when you're ready to perform.\n\nWhen Off: the app opens on the menu for the routine chosen in \"Open the app on\" above, which is set to " + (SET_NAME[s.startMode] || "Custom Routines") + "." },

  { section: "Cards" },
  { key: "suitStyle", label: "Suit symbols", type: "select", options: [
      ["filled", "Filled in"],
      ["hollow", "Hollow (outline)"],
    ], help: "Filled is bolder and easier to read from a distance. Hollow is lighter and looks more like a drawn outline." },

  { section: "Star signs" },
  { key: "signShow", label: "Show", type: "select", options: [
      ["both", "Sign symbol and constellation"],
      ["symbol", "Sign symbol only"],
      ["constellation", "Constellation only"],
    ], help: "Both puts the sign's symbol on the top grid and its constellation on the bottom grid. Showing one keeps the reveal simple." },
  { key: "signGrid", label: "Where", type: "select", options: [
      ["top", "Top grid"],
      ["bottom", "Bottom grid"],
      ["both", "Both grids (shown twice)"],
    ], when: (s) => s.signShow !== "both", help: "Only used when showing one of them." },

  { section: "Custom Routines" },
  { key: "customColors", label: "Use custom routine colors", type: "check",
    help: "In the Builder, each image of a custom routine can have its own reveal color (say, red for Fire and blue for Water).\nWhen On: an image with its own color is revealed in that color. Images without one use the dot color under Display → Look.\nWhen Off: every reveal uses the dot color under Display → Look, and the image colors are kept for later." },

  { group: "Performance & Reveal" },
  { section: "Timing" },
  { key: "delaySec", label: "Delay before the reveal", type: "range", min: 0, max: 15, step: 0.5, unit: "s",
    help: "Counted from the moment the card touches the screen." },
  { key: "revealIn", label: "Reveal appears", type: "select", options: [["appear", "Instantly"], ["fade", "Fade in"]],
    help: "Instantly reads as the stars switching on; a fade feels more like a slow glow." },
  { key: "fadeInSec", label: "Fade-in length", type: "range", min: 0.25, max: 5, step: 0.25, unit: "s",
    when: (s) => s.revealIn === "fade", help: "Only used when the reveal fades in." },
  { key: "holdSec", label: "Stay lit", type: "range", min: 0.5, max: 15, step: 0.5, unit: "s",
    help: "How long the stars stay on before they go away." },
  { key: "revealOut", label: "Reveal goes away", type: "select", options: [["vanish", "Instantly"], ["fade", "Fade out"]] },
  { key: "fadeOutSec", label: "Fade-out length", type: "range", min: 0.25, max: 5, step: 0.25, unit: "s",
    when: (s) => s.revealOut === "fade", help: "Only used when the reveal fades out." },

  { section: "Card outline", note: "The guide that shows where to put the card." },
  { key: "showGuideOnFirstTap", label: "First tap shows the card outline", type: "check",
    help: "When On: your first tap shows where the card goes, and the countdown starts when the card touches the screen.\nWhen Off: the screen stays blank and your first touch starts the countdown." },
  { key: "guideStyle", label: "Style", type: "select", options: [["fill", "Gray card"], ["edge", "Edge only"], ["corners", "Corners only"]],
    when: (s) => s.showGuideOnFirstTap,
    help: "Gray card: the whole card shape, easiest to see.\nEdge only: a thin line on the card's edge. The card covers it when lined up; if the card slips you'll see it peek out.\nCorners only: four small corner marks. Enough to line the card up, with the least for a spectator to notice." },
  { key: "guideOpacity", label: "Strength", type: "range", min: 0.05, max: 1, step: 0.05, unit: "",
    when: (s) => s.showGuideOnFirstTap, help: "Lower is fainter: easier for you to see up close than for the spectator." },
  { key: "guideKeep", label: "After the card goes down", type: "select", options: [
      ["never", "Disappear"],
      ["for", "Stay for a while"],
      ["until", "Stay until the reveal"],
    ], when: (s) => s.showGuideOnFirstTap,
    help: "Keeping it helps you hold the card in place; with Gray card, the gray shows through the holes." },
  { key: "guideStaySec", label: "Stay for", type: "range", min: 0.5, max: 15, step: 0.5, unit: "s",
    when: (s) => s.showGuideOnFirstTap && s.guideKeep === "for", help: "Only used with \"Stay for a while\"." },

  { section: "Cleanup", note: "What happens after the reveal. No phone lets a web app close itself. With your home-screen screenshot as the background, \"Stay\" already looks like your home screen; when nobody's looking, go to your real home screen (swipe up or press Home) and it replaces an identical picture." },
  { key: "cleanup", label: "After the reveal", type: "select", options: [
      ["stay", "Stay on background"],
      ["auto", "Open a page after a delay"],
      ["hold", "Open a page when I hold bottom-left"],
    ] },
  { key: "cleanupDelaySec", label: "Delay before opening the page", type: "range", min: 0, max: 30, step: 0.5, unit: "s",
    when: (s) => s.cleanup === "auto", help: "Counted from when the stars go away." },
  { key: "redirectUrl", label: "Page to open", type: "url",
    when: (s) => s.cleanup !== "stay", help: "Any web address, e.g. a blank Google search." },

  { group: "Display" },
  { section: "Background", custom: "background" },

  { key: "holdPortrait", label: "Hold position if the phone rotates", type: "check",
    help: "The right fix is to lock rotation in your phone's own settings before you perform (iPhone: Portrait Orientation Lock in Control Center. Android: turn off Auto-rotate in Quick Settings). This setting is only a fail-safe for when you forget, and it isn't perfect.\nWhen On: if the phone tips sideways, the background and dots are turned back so they stay put on the glass.\nWhen Off: the screen rotates with the phone and the dots no longer line up." },

  { section: "Look" },
  { key: "theme", label: "Theme", type: "select", options: [
      ["auto", "Match my phone"],
      ["light", "Light"],
      ["dark", "Dark"],
    ], help: "For the menus only. The stage and Calibrate always stay dark. The sun/moon switch at the top right of each screen changes it too." },
  { key: "invertFix", label: "Phone uses Invert Colors", type: "check",
    help: "Turn this on if your phone's Invert Colors accessibility setting is on (iPhone: Smart Invert or Classic Invert. Android: Color inversion). Phones don't reliably tell web apps about it, so the app can't detect it.\nWhen On: the reveal card and dots are flipped back, so you see white dots on a black card that match the physical card.\nWhen Off: the reveal is drawn normally. Leave it off unless your phone is inverted, or the reveal will show black dots on a white card." },
  { key: "dotScale", label: "Dot size", type: "range", min: 0.25, max: 1.6, step: 0.05, unit: "×",
    help: "Bigger dots forgive small alignment errors but can light the edges of nearby decoy holes." },
  { key: "dotColor", label: "Dot color", type: "color" },
  { key: "glow", label: "Soft glow", type: "check", help: "A halo around each dot so the holes look like they shine." },
  { key: "glowStrength", label: "Glow strength", type: "range", min: 0.5, max: 4, step: 0.25, unit: "×",
    when: (s) => s.glow,
    help: "Higher is wider and brighter. The card hides any glow past the edge of a hole, so the glow shows most with smaller dots, where it fills the rest of the hole." },
  { key: "patchInset", label: "Trim black reveal card in from edge", type: "range", min: 0, max: 20, step: 1, unit: "px",
    help: "Raise this if black shows around the real card during the reveal. The dots don't move." },
  { key: "mirror", label: "Mirror (card flipped over)", type: "check",
    help: "Only if you lay the card flipped over, with its bigger hole at the top right instead of the top left." },
];

export function initSettings() {
  $("geometry-reset").addEventListener("click", () => {
    store.resetGeometry();
    renderGeometry();
  });
  $("backup-export").addEventListener("click", async () => {
    // Remember that a backup was made (the home screen stops reminding).
    store.update((st) => (st.backupAt = Date.now()));
    const text = store.exportJSON();
    $("backup-text").value = text;
    $("settings-backup-nudge").hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      $("backup-export").textContent = "Copied!";
      $("backup-next").hidden = false;
      $("backup-msg").textContent = "";
    } catch {
      $("backup-msg").textContent = "Couldn't copy automatically. Select all the text in the box, copy it, and paste it into a note.";
    }
  });
  // Clear Box only empties the text box; nothing saved is touched. It's
  // grayed out while the box is already empty.
  const syncClear = () => ($("backup-clear").disabled = !$("backup-text").value);
  $("backup-text").addEventListener("input", syncClear);
  $("backup-export").addEventListener("click", syncClear);
  $("backup-clear").addEventListener("click", () => {
    $("backup-text").value = "";
    $("backup-msg").textContent = "Box cleared. Your settings and routines are untouched.";
    syncClear();
  });
  $("settings-backup-go").addEventListener("click", () => {
    $("backup-section").open = true;
    $("backup-section").scrollIntoView({ behavior: "smooth" });
  });
  $("calib-import").addEventListener("click", () => {
    try {
      store.importCalibration($("backup-text").value);
      showSettings();
      $("backup-msg").textContent = "Calibration imported. Your settings and routines weren't changed. Check it with Test dots.";
    } catch {
      $("backup-msg").textContent = "That isn't backup text with a calibration in it. Paste the whole thing, from the first { to the last }.";
    }
  });
  $("backup-import").addEventListener("click", () => {
    try {
      store.importJSON($("backup-text").value);
      showSettings();
      $("backup-msg").textContent = "Restored. Calibration, settings and routines now match the backup text.";
    } catch {
      $("backup-msg").textContent = "That isn't backup text. Paste the whole thing, from the first { to the last }.";
    }
  });
}

// Home's "Create backup" reminder opens Settings with Backup unfolded.
let jumpToBackup = false;
export function openBackup() {
  jumpToBackup = true;
  location.hash = "#settings";
}

export function showSettings() {
  // Version plus the screen numbers iOS reports, handy when a layout bug
  // only shows up on a real phone.
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;height:100lvh;padding-top:env(safe-area-inset-top)";
  document.body.append(probe);
  const lvh = probe.clientHeight - parseFloat(getComputedStyle(probe).paddingTop);
  const safeTop = parseFloat(getComputedStyle(probe).paddingTop);
  probe.remove();
  const app = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  $("app-version").textContent =
    `Version ${APP_VERSION} · ${app ? "app" : "browser"} · window ${innerWidth}×${innerHeight} · ` +
    `screen ${screen.width}×${screen.height} · lvh ${Math.round(lvh)} · top ${Math.round(safeTop)}`;
  renderSettings();
  renderGeometry();
  $("backup-export").textContent = "Create Backup Text";
  $("backup-next").hidden = true;
  $("backup-clear").disabled = !$("backup-text").value;
  // Shown once the phone is calibrated, until the first backup is made.
  const data = store.load();
  $("settings-backup-nudge").hidden = !data.calibration || !!data.backupAt;
  if (jumpToBackup) {
    jumpToBackup = false;
    $("backup-section").open = true;
    $("backup-section").scrollIntoView();
  }
}

function renderSettings() {
  const form = $("settings-form");
  form.innerHTML = "";
  const s = store.load().settings;

  // Rows with a `when` rule, re-checked after every change.
  const dependent = [];
  const liveHelp = [];
  const refresh = () => {
    const cur = store.load().settings;
    for (const { h, f } of liveHelp) setHelp(h, f.help(cur));
    for (const { row, controls, f } of dependent) {
      const on = f.when(cur);
      row.classList.toggle("disabled", !on);
      controls.forEach((c) => (c.disabled = !on));
    }
  };
  const save = (key, value) => {
    store.update((st) => (st.settings[key] = value));
    if (key === "theme" || key === "invertFix") applyTheme();
    refresh();
  };

  // Each section is a fold-out (<details>); tap its header to open or close.
  // Which ones are open is remembered while the app stays open.
  let box = form;
  for (const f of FIELDS) {
    if (f.group) {
      const g = document.createElement("p");
      g.className = "group-label";
      g.textContent = f.group;
      form.append(g);
      continue;
    }
    if (f.section) {
      box = foldout(f.section);
      form.append(box);
      if (f.custom === "background") box.append(backgroundPicker(s));
      if (f.note) {
        const n = document.createElement("p");
        n.className = "hint";
        n.textContent = f.note;
        box.append(n);
      }
      continue;
    }
    const row = document.createElement("label");
    row.className = "field " + f.type;
    const name = document.createElement("span");
    name.textContent = f.label;
    const input = document.createElement("input");
    const out = document.createElement("output");

    if (f.type === "range") {
      Object.assign(input, { type: "range", min: f.min, max: f.max, step: f.step, value: s[f.key] });
      out.textContent = s[f.key] + f.unit;
      input.oninput = () => {
        out.textContent = input.value + f.unit;
        save(f.key, +input.value);
      };
      row.append(name, out, input);
    } else if (f.type === "select") {
      const sel = document.createElement("select");
      for (const [value, text] of f.options) {
        const o = document.createElement("option");
        o.value = value;
        o.textContent = text;
        o.selected = s[f.key] === value;
        sel.append(o);
      }
      sel.onchange = () => save(f.key, sel.value);
      row.append(name, sel);
    } else if (f.type === "check") {
      Object.assign(input, { type: "checkbox", checked: !!s[f.key] });
      input.onchange = () => save(f.key, input.checked);
      row.append(input, name);
    } else {
      Object.assign(input, { type: f.type === "url" ? "url" : f.type, value: s[f.key] });
      input.onchange = () => {
        if (f.clean) input.value = f.clean(input.value);
        save(f.key, input.value);
      };
      row.append(name, input);
    }
    if (f.help) {
      const h = document.createElement("small");
      h.className = "field-help";
      setHelp(h, typeof f.help === "function" ? f.help(s) : f.help);
      if (typeof f.help === "function") liveHelp.push({ h, f });
      row.append(h);
    }
    if (f.when) dependent.push({ row, f, controls: [...row.querySelectorAll("input, select")] });
    box.append(row);
  }
  refresh();
}

const openSections = new Set();
function foldout(title) {
  const d = document.createElement("details");
  d.className = "section";
  d.open = openSections.has(title);
  d.ontoggle = () => (d.open ? openSections.add(title) : openSections.delete(title));
  const sum = document.createElement("summary");
  sum.textContent = title;
  d.append(sum);
  return d;
}

// Three tiles: Black, White, Custom image (tap Custom to upload).
function backgroundPicker(s) {
  const wrap = document.createElement("div");
  wrap.className = "bg-tiles";
  const msg = document.createElement("p");
  msg.className = "hint";

  const tile = (value, label, styleFn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bg-tile" + (s.background === value ? " selected" : "");
    const swatch = document.createElement("div");
    swatch.className = "swatch";
    styleFn?.(swatch);
    const cap = document.createElement("span");
    cap.textContent = label;
    b.append(swatch, cap);
    b.dataset.value = value;
    return b;
  };

  const select = (value) => {
    store.update((st) => (st.settings.background = value));
    s.background = value;
    wrap.querySelectorAll(".bg-tile").forEach((t) => t.classList.toggle("selected", t.dataset.value === value));
  };

  const black = tile("black", "Black", (sw) => (sw.style.background = "#000"));
  const white = tile("white", "White", (sw) => (sw.style.background = "#fff"));
  const custom = tile("custom", "Your image");
  const customSwatch = custom.querySelector(".swatch");
  customSwatch.textContent = "⤒";

  // The file input must be opened directly inside the tap: iPhone Safari
  // ignores file.click() if anything is awaited first. So we remember whether
  // an image is saved (hasImage) instead of checking the database on tap.
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.className = "visually-hidden";
  file.tabIndex = -1;

  let hasImage = false;
  const showPreview = async () => {
    const blob = await loadBackground();
    hasImage = !!blob;
    if (blob) {
      customSwatch.textContent = "";
      customSwatch.style.backgroundImage = `url("${URL.createObjectURL(blob)}")`;
    }
    return blob;
  };
  showPreview();

  black.onclick = () => select("black");
  white.onclick = () => select("white");
  custom.onclick = () => {
    // No image yet: open the picker. Image saved: just select it.
    if (!hasImage) file.click();
    else select("custom");
  };
  file.onchange = async () => {
    if (!file.files[0]) return;
    msg.textContent = "Saving…";
    try {
      await saveBackground(file.files[0]);
      await showPreview();
      select("custom");
      msg.textContent = "Saved.";
    } catch (e) {
      console.error(e);
      msg.textContent = "Couldn't read that image. Try a screenshot (PNG or JPEG).";
    }
    file.value = "";
  };

  const change = document.createElement("button");
  change.type = "button";
  change.textContent = "Upload image";
  change.onclick = () => file.click();

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove image";
  remove.onclick = async () => {
    await clearBackground();
    hasImage = false;
    customSwatch.style.backgroundImage = "";
    customSwatch.textContent = "⤒";
    if (s.background === "custom") select("black");
    msg.textContent = "Removed.";
  };

  const frag = document.createElement("div");
  wrap.append(black, white, custom);
  const buttons = document.createElement("div");
  buttons.className = "row";
  buttons.append(change, remove);
  frag.append(wrap, file, buttons, msg);
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent =
    "Tip: a screenshot of your home screen or your notes app makes it look like you just pulled out your phone.";
  frag.append(hint);
  return frag;
}

// Hole positions are adjusted by eye in Calibrate (Top grid / Bottom grid);
// here we only say whether they've been changed, and offer a reset.
function renderGeometry() {
  const geo = store.load().geometry;
  const same = JSON.stringify(geo) === JSON.stringify(store.DEFAULT_GEOMETRY_COPY());
  $("geometry-state").textContent = same ? "Currently using the built-in hole map." : "Currently using your adjusted hole positions.";
  $("geometry-reset").disabled = same;
}

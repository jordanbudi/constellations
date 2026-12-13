// Home: pick a mode, then pick what to reveal.
//   Cards     tap a value, then a suit
//   Numbers   tap one or two digits
//   ESP       tap a symbol
//   Initials  tap one or two letters
//   Signs     tap a star sign, or a birthday month then day
//   Custom    tap one of your routines, then one of its images
//
// Two ways to finish (Settings → Picking → "Confirm before performing"):
//   off  the last tap of a pick goes straight to the stage
//   on   picks only select; the "Ready to perform with …" button at the
//        bottom goes to the stage, and stays grayed out until the pick is
//        complete. Re-tap anything to change it; no extra screen.
// A default force (Settings → Default forces) starts pre-selected, so the
// Ready button is live the moment you open that mode.

import * as store from "../storage.js";
import { perform } from "../nav.js";
import { thumb } from "../thumb.js";
import { openBuilderAt } from "./builder.js";
import {
  VALUE_ORDER, SUITS, SUIT_ORDER, ESP, ESP_ORDER, SIGNS, SIGN_ORDER, signForDate, makePattern,
} from "../glyphs.js";

let mode = "cards";
const $ = (id) => document.getElementById(id);

export function initHome() {
  mode = store.load().settings.startMode || "cards";
  $("mode-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (!b) return;
    mode = b.dataset.mode;
    renderPanel();
  });
}

export function showHome() {
  renderNotice();
  renderPanel();
}

// ---- first-run prompt ---------------------------------------------------------
// A card at the top of Home until the phone is calibrated. (The reminder to
// back up lives in Settings, where it shows once calibration is done.)
function renderNotice() {
  const box = $("home-notice");
  box.innerHTML = "";
  box.hidden = !!store.load().calibration;
  if (box.hidden) return;
  const h = document.createElement("b");
  h.textContent = "Start here: calibrate";
  const p = document.createElement("p");
  p.textContent = "Grab your card and get ready to line it up with your phone, so the dots land exactly in the holes. You'll only have to do this once.";
  const row = document.createElement("div");
  row.className = "row";
  row.append(button("Calibrate now", () => (location.hash = "#calibrate"), "primary"));
  box.append(h, p, row);
}

// ---- the Ready button ---------------------------------------------------------

let ready = null; // { pattern, label } once a pick is complete
let readyBtn = null;
let confirmOn = false;

// Called by each picker. `final` = this tap finishes the pick (with confirm
// off, that's when we go to the stage).
function choose(pattern, label, final = true, color = "") {
  if (!confirmOn && final) return perform(pattern, label, color);
  ready = pattern ? { pattern, label, color } : null;
  paintReady();
}

// The line above the picker. While the default force is what's selected it
// reads "Default force: K♦". Once you pick anything else it turns into a
// "Back to default" button, and only going back brings the label back.
let defLine = null;
let currentDefault = null;
function paintDefault() {
  if (!defLine) return;
  const onDefault = ready && ready.label === currentDefault.label;
  defLine.textContent = onDefault ? `Default force: ${currentDefault.label}` : `‹ Back to default force (${currentDefault.label})`;
  defLine.classList.toggle("is-link", !onDefault);
}

function paintReady() {
  paintDefault();
  if (!readyBtn) return;
  readyBtn.disabled = !ready;
  readyBtn.textContent = ready ? `Ready to perform with ${ready.label}` : "Ready to perform with …";
}

function renderPanel() {
  for (const b of $("mode-tabs").children) b.classList.toggle("active", b.dataset.mode === mode);
  const s = store.load().settings;
  confirmOn = !!s.confirmPick;
  ready = null;
  const panel = $("mode-panel");
  panel.innerHTML = "";
  const def = defaultFor(mode, s);
  defLine = null;
  currentDefault = def;
  if (def) {
    defLine = button("", () => defLine.classList.contains("is-link") && renderPanel(), "default-force");
    panel.append(defLine);
  }
  ({ cards, numbers, esp, initials, signs, routines })[mode](panel, def);
  // The button shows when confirming, or when a default force is loaded
  // (so the default is always one tap away).
  readyBtn = null;
  if (confirmOn || def) {
    readyBtn = button("", () => ready && perform(ready.pattern, ready.label, ready.color), "primary ready");
    panel.append(readyBtn);
    if (def) ready = { pattern: def.pattern, label: def.label };
    paintReady();
  }
}

// The default force set in Settings for this mode, if any.
// Cards follow Settings → Cards (filled or hollow suits).
const cardPattern = (v, suit, s = store.load().settings) => makePattern.card(v, suit, s.suitStyle);
const signLabel = (k) => `${SIGNS[k].symbol} ${SIGNS[k].name}`;
// Star signs follow Settings → Star signs (symbol, constellation or both).
const signPattern = (k, s = store.load().settings) => makePattern.sign(k, s.signShow, s.signGrid);
export function defaultFor(m, s) {
  if (m === "cards" && s.forceCard) {
    const value = s.forceCard.slice(0, -1), suit = s.forceCard.slice(-1);
    if (VALUE_ORDER.includes(value) && SUITS[suit])
      return { value, suit, label: value + SUITS[suit].symbol, pattern: cardPattern(value, suit, s) };
  }
  if (m === "numbers" && /^\d{1,2}$/.test(s.forceNumber))
    return { digits: [...s.forceNumber].map(Number), label: s.forceNumber, pattern: makePattern.number(s.forceNumber) };
  if (m === "esp" && ESP[s.forceEsp])
    return { key: s.forceEsp, label: `${ESP[s.forceEsp].symbol} ${ESP[s.forceEsp].name}`, pattern: makePattern.esp(s.forceEsp) };
  if (m === "initials" && /^[A-Z]{1,2}$/.test(s.forceInitials)) {
    const [a, b = null] = s.forceInitials;
    return { letters: [a, b], label: s.forceInitials, pattern: makePattern.initials(a, b) };
  }
  if (m === "signs" && SIGNS[s.forceSign])
    return { key: s.forceSign, label: signLabel(s.forceSign), pattern: signPattern(s.forceSign, s) };
  return null;
}

// ---- helpers ----------------------------------------------------------------

function button(label, onClick, cls = "") {
  const b = document.createElement("button");
  b.textContent = label;
  b.className = cls;
  b.addEventListener("click", onClick);
  return b;
}

function grid(cols, cls = "") {
  const g = document.createElement("div");
  g.className = "pick-grid " + cls;
  g.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  return g;
}

function status(text) {
  const p = document.createElement("p");
  p.className = "pick-status";
  p.textContent = text;
  return p;
}

// Highlight the one button in `container` whose data-k is `key`.
function mark(container, key) {
  container.querySelectorAll("button").forEach((b) => b.classList.toggle("selected", b.dataset.k === key));
}
function keyed(label, key, onClick, cls) {
  const b = button(label, onClick, cls);
  b.dataset.k = key;
  return b;
}

// ---- modes ------------------------------------------------------------------

function cards(panel, def) {
  let value = def?.value ?? null;
  let suit = def?.suit ?? null;
  const st = status("");
  const values = grid(5);
  const suits = grid(4, "big");
  const update = () => {
    mark(values, value);
    mark(suits, suit);
    st.textContent = value && suit ? `${value}${SUITS[suit].symbol}` : value ? `${value} of …` : "Tap a value, then a suit";
  };
  for (const v of VALUE_ORDER) {
    values.append(keyed(v, v, () => {
      value = v;
      update();
      if (suit && confirmOn) choose(cardPattern(value, suit), value + SUITS[suit].symbol);
    }));
  }
  for (const s of SUIT_ORDER) {
    suits.append(keyed(SUITS[s].symbol, s, () => {
      if (!value) return (st.textContent = "Pick a value first");
      suit = s;
      update();
      choose(cardPattern(value, s), value + SUITS[s].symbol);
    }, s === "H" || s === "D" ? "red" : ""));
  }
  update();
  panel.append(st, values, suits);
}

// One digit (top grid only) or two.
function numbers(panel, def) {
  let digits = def ? [...def.digits] : [];
  const st = status("");
  const pad = grid(5, "big");
  const update = () => {
    st.textContent = digits.length === 2 ? digits.join("")
      : digits.length ? `${digits[0]}_   ` + (confirmOn ? "(tap a second digit, or perform with one)" : "(tap Show for one digit)")
      : "Tap one or two digits";
  };
  for (let d = 0; d <= 9; d++) {
    pad.append(button(String(d), () => {
      if (digits.length === 2) digits = [];
      digits.push(d);
      update();
      // One digit is already a valid pick when confirming; a second finishes it.
      choose(makePattern.number(digits.join("")), digits.join(""), digits.length === 2);
    }));
  }
  update();
  const row = document.createElement("div");
  row.className = "row";
  if (!confirmOn) row.append(button("Show", () => digits.length === 1 && perform(makePattern.number(String(digits[0])), String(digits[0])), "primary"));
  row.append(button("Clear", () => {
    if (def) return renderPanel(); // clearing goes back to the default force
    digits = [];
    update();
    choose(null, "", false);
  }));
  panel.append(st, pad, row);
}

// ESP buttons use drawn icons (not text symbols) so all five are the same
// size. Waves shows two waves, like the reveal.
const icon = (body) => `<svg class="esp-icon" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ESP_ICONS = {
  circle: icon('<circle cx="12" cy="12" r="9"/>'),
  cross: icon('<path d="M12 3v18M3 12h18"/>'),
  waves: icon('<path d="M3 9c3-4 6-4 9 0s6 4 9 0M3 17c3-4 6-4 9 0s6 4 9 0"/>'),
  square: icon('<rect x="3.5" y="3.5" width="17" height="17"/>'),
  star: icon('<path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.8 6.3 20l1.4-6.3-4.8-4.3 6.4-.7z"/>'),
};

function esp(panel, def) {
  const g = grid(5, "big");
  for (const k of ESP_ORDER) {
    const b = keyed("", k, () => {
      mark(g, k);
      choose(makePattern.esp(k), `${ESP[k].symbol} ${ESP[k].name}`);
    });
    b.innerHTML = ESP_ICONS[k];
    b.setAttribute("aria-label", ESP[k].name);
    g.append(b);
  }
  if (def) mark(g, def.key);
  panel.append(status("Tap a symbol (top grid only)"), g);
}

function initials(panel, def) {
  let letters = def ? def.letters.filter(Boolean) : [];
  const st = status("");
  const g = grid(7);
  const update = () => {
    st.textContent = letters.length
      ? letters.join("") + (letters.length === 1 ? (confirmOn ? "   (tap a second letter, or perform with one)" : "_   (tap Show for one letter)") : "")
      : "Tap one or two letters";
  };
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    g.append(button(ch, () => {
      if (letters.length === 2) letters = [];
      letters.push(ch);
      update();
      const [a, b = null] = letters;
      // One letter is already a valid pick when confirming; a second one finishes it.
      choose(makePattern.initials(a, b), letters.join(""), letters.length === 2);
    }));
  }
  update();
  const row = document.createElement("div");
  row.className = "row";
  if (!confirmOn) row.append(button("Show", () => letters.length === 1 && perform(makePattern.initials(letters[0], null), letters[0]), "primary"));
  row.append(button("Clear", () => {
    if (def) return renderPanel(); // clearing goes back to the default force
    letters = [];
    update();
    choose(null, "", false);
  }));
  panel.append(st, g, row);
}

// Star sign: zodiac glyph on top, its constellation's stars below (or one of
// them, per Settings → Star signs).
function signs(panel, def) {
  let byBirthday = false;
  let picked = def?.key ?? null;
  const st = status("");
  const body = document.createElement("div");
  const toggle = document.createElement("div");
  toggle.className = "row";
  const signBtn = button("By sign", () => ((byBirthday = false), draw()));
  const bdayBtn = button("By birthday", () => ((byBirthday = true), draw()));
  toggle.append(signBtn, bdayBtn);

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const pick = (k, note = "") => {
    picked = k;
    choose(signPattern(k), signLabel(k));
    if (confirmOn) draw(note);
  };

  function draw(note = "") {
    signBtn.classList.toggle("selected", !byBirthday);
    bdayBtn.classList.toggle("selected", byBirthday);
    body.innerHTML = "";
    if (!byBirthday) {
      st.textContent = note || "Tap their sign";
      const g = grid(4, "signs");
      for (const k of SIGN_ORDER) {
        const b = keyed("", k, () => pick(k));
        b.innerHTML = `${SIGNS[k].symbol}<small>${SIGNS[k].name}</small>`;
        g.append(b);
      }
      if (picked) mark(g, picked);
      body.append(g);
      return;
    }
    st.textContent = note || "Tap their birth month";
    const months = grid(4);
    MONTHS.forEach((m, i) =>
      months.append(
        button(m, () => {
          st.textContent = `${m} … tap the day`;
          const days = grid(7);
          for (let d = 1; d <= DAYS[i]; d++) {
            days.append(button(String(d), () => {
              const k = signForDate(i + 1, d);
              byBirthday = false; // show the sign it worked out
              pick(k, `${m} ${d} → ${signLabel(k)}`);
            }));
          }
          body.innerHTML = "";
          body.append(days, button("‹ Months", () => draw()));
        })
      )
    );
    body.append(months);
  }
  draw();
  panel.append(toggle, st, body);
}

// Your own routines (made in the Builder): pick a routine, then an image.
// With only one routine, its images show straight away.
let openRoutine = null; // id of the routine whose images are showing
function routines(panel) {
  const list = store.load().routines.filter((r) => r.images.length);
  // A quiet link to where routines are made, edited and shared.
  const manage = (text, id = null) => button(text, () => openBuilderAt(id), "quiet-link");
  if (!list.length) {
    panel.append(status("No routines yet."), manage("Make one in the Builder ›"));
    return;
  }
  const st = status("");
  const body = document.createElement("div");
  const draw = () => {
    body.innerHTML = "";
    const r = list.length === 1 ? list[0] : list.find((x) => x.id === openRoutine);
    if (!r) {
      st.textContent = "Tap a routine";
      const ul = document.createElement("ul");
      ul.className = "list";
      for (const x of list) {
        const li = document.createElement("li");
        const b = button("", () => ((openRoutine = x.id), choose(null, "", false), draw()), "routine-row");
        b.innerHTML = "<span></span><small></small>";
        b.firstChild.textContent = x.name;
        b.lastChild.textContent = `${x.images.length} ›`;
        li.append(b);
        ul.append(li);
      }
      body.append(ul, manage("Edit or share routines ›"));
      return;
    }
    st.textContent = r.name;
    const tiles = document.createElement("div");
    tiles.className = "tiles";
    const colorsOn = store.load().settings.customColors !== false;
    for (const img of r.images) {
      const b = keyed("", img.id, () => {
        mark(tiles, img.id);
        choose(img.pattern, img.name, true, img.color || "");
      }, "tile");
      const cap = document.createElement("span");
      cap.textContent = img.name;
      b.append(thumb(img.pattern, colorsOn ? img.color : ""), cap);
      tiles.append(b);
    }
    body.append(tiles);
    const row = document.createElement("div");
    row.className = "row between";
    if (list.length > 1) row.append(button("‹ Custom", () => ((openRoutine = null), choose(null, "", false), draw())));
    row.append(manage("Edit or share this routine ›", r.id));
    body.append(row);
  };
  draw();
  panel.append(st, body);
}

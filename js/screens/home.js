// Home: pick a mode, then pick what to reveal. Picking jumps straight to the
// black stage screen, so the fewer taps the better:
//   Cards     tap a value, then a suit
//   Numbers   tap two digits (00–99)
//   ESP       tap a symbol
//   Initials  tap one or two letters (one letter → tap "Show")
//   Signs     tap a star sign, or a birthday month then day
//   Routines  tap a saved custom routine
// A ★ button at the top of a picker is that mode's force (Settings → Forces).

import * as store from "../storage.js";
import { perform } from "../nav.js";
import {
  VALUE_ORDER, SUITS, SUIT_ORDER, ESP, ESP_ORDER, SIGNS, SIGN_ORDER, signForDate, makePattern,
} from "../glyphs.js";

let mode = "cards";
const $ = (id) => document.getElementById(id);

export function initHome() {
  $("mode-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (!b) return;
    mode = b.dataset.mode;
    renderPanel();
  });
}

export function showHome() {
  $("calib-warning").hidden = !!store.load().calibration;
  renderPanel();
}

function renderPanel() {
  for (const b of $("mode-tabs").children) b.classList.toggle("active", b.dataset.mode === mode);
  $("confirm").hidden = true;
  const panel = $("mode-panel");
  panel.innerHTML = "";
  const f = force(mode);
  if (f) panel.append(button(`★ ${f.label}`, () => perform(f.pattern, f.label), "force"));
  ({ cards, numbers, esp, initials, signs, routines })[mode](panel);
}

// The force set in Settings → Forces for this mode, if any.
function force(m) {
  const s = store.load().settings;
  if (m === "cards" && s.forceCard) {
    const value = s.forceCard.slice(0, -1), suit = s.forceCard.slice(-1);
    if (VALUE_ORDER.includes(value) && SUITS[suit]) return { label: value + SUITS[suit].symbol, pattern: makePattern.card(value, suit) };
  }
  if (m === "numbers" && /^\d\d$/.test(s.forceNumber)) return { label: s.forceNumber, pattern: makePattern.number(+s.forceNumber) };
  if (m === "esp" && ESP[s.forceEsp]) return { label: `${ESP[s.forceEsp].symbol} ${ESP[s.forceEsp].name}`, pattern: makePattern.esp(s.forceEsp) };
  if (m === "initials" && /^[A-Z]{1,2}$/.test(s.forceInitials)) {
    const [a, b = null] = s.forceInitials;
    return { label: s.forceInitials, pattern: makePattern.initials(a, b) };
  }
  if (m === "signs" && SIGNS[s.forceSign]) return { label: signLabel(s.forceSign), pattern: makePattern.sign(s.forceSign) };
  return null;
}

const signLabel = (k) => `${SIGNS[k].symbol} ${SIGNS[k].name}`;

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

// ---- modes ------------------------------------------------------------------

function cards(panel) {
  let value = null;
  const st = status("Tap a value, then a suit");
  const values = grid(5);
  for (const v of VALUE_ORDER) {
    values.append(
      button(v, (e) => {
        value = v;
        values.querySelectorAll("button").forEach((b) => b.classList.remove("selected"));
        e.target.classList.add("selected");
        st.textContent = `${v} of …`;
      })
    );
  }
  const suits = grid(4, "big");
  for (const s of SUIT_ORDER) {
    suits.append(
      button(SUITS[s].symbol, () => {
        if (!value) return (st.textContent = "Pick a value first");
        perform(makePattern.card(value, s), value + SUITS[s].symbol);
      }, s === "H" || s === "D" ? "red" : "")
    );
  }
  panel.append(st, values, suits);
}

function numbers(panel) {
  let first = null;
  const st = status("Tap two digits");
  const pad = grid(5, "big");
  for (let d = 0; d <= 9; d++) {
    pad.append(
      button(String(d), () => {
        if (first === null) {
          first = d;
          st.textContent = `${d}_`;
        } else {
          perform(makePattern.number(first * 10 + d), `${first}${d}`);
        }
      })
    );
  }
  panel.append(st, pad, button("Clear", () => {
    first = null;
    st.textContent = "Tap two digits";
  }));
}

function esp(panel) {
  const g = grid(5, "big");
  for (const k of ESP_ORDER) g.append(button(ESP[k].symbol, () => perform(makePattern.esp(k), `${ESP[k].symbol} ${ESP[k].name}`)));
  panel.append(status("Tap a symbol (top grid only)"), g);
}

function initials(panel) {
  let first = null;
  const st = status("Tap one or two letters");
  const g = grid(7);
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    g.append(
      button(ch, () => {
        if (!first) {
          first = ch;
          st.textContent = `${ch}_   (tap Show for one letter)`;
        } else {
          perform(makePattern.initials(first, ch), first + ch);
        }
      })
    );
  }
  const row = document.createElement("div");
  row.className = "row";
  row.append(
    button("Show", () => first && perform(makePattern.initials(first, null), first), "primary"),
    button("Clear", () => {
      first = null;
      st.textContent = "Tap one or two letters";
    })
  );
  panel.append(st, g, row);
}

// Star sign: zodiac glyph on top, its constellation's stars below.
function signs(panel) {
  let byBirthday = false;
  const st = status("");
  const body = document.createElement("div");
  const toggle = document.createElement("div");
  toggle.className = "row";
  const signBtn = button("By sign", () => ((byBirthday = false), draw()));
  const bdayBtn = button("By birthday", () => ((byBirthday = true), draw()));
  toggle.append(signBtn, bdayBtn);

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function draw() {
    signBtn.classList.toggle("selected", !byBirthday);
    bdayBtn.classList.toggle("selected", byBirthday);
    body.innerHTML = "";
    if (!byBirthday) {
      st.textContent = "Tap their sign";
      const g = grid(4, "signs");
      for (const k of SIGN_ORDER) {
        const b = button("", () => perform(makePattern.sign(k), signLabel(k)));
        b.innerHTML = `${SIGNS[k].symbol}<small>${SIGNS[k].name}</small>`;
        g.append(b);
      }
      body.append(g);
      return;
    }
    st.textContent = "Tap their birth month";
    const months = grid(4);
    MONTHS.forEach((m, i) =>
      months.append(
        button(m, () => {
          st.textContent = `${m} … tap the day`;
          const days = grid(7);
          for (let d = 1; d <= DAYS[i]; d++) {
            days.append(button(String(d), () => {
              const k = signForDate(i + 1, d);
              perform(makePattern.sign(k), signLabel(k));
            }));
          }
          body.innerHTML = "";
          body.append(days, button("‹ Months", draw));
        })
      )
    );
    body.append(months);
  }
  draw();
  panel.append(toggle, st, body);
}

function routines(panel) {
  const list = store.load().routines;
  if (!list.length) {
    panel.append(status("No routines yet. Make one in the Builder."));
    return;
  }
  const ul = document.createElement("ul");
  ul.className = "list";
  for (const r of list) {
    const li = document.createElement("li");
    li.append(button(r.name, () => perform(r.pattern, r.name)));
    ul.append(li);
  }
  panel.append(ul);
}

// Glyphs: the dot pictures for each reveal, drawn on a 7×7 grid.
// "#" = hole lit, "." = hole dark. Every glyph is 7 rows of 7 characters.
//
// To change how something looks, edit its rows here, or build it by tapping
// dots in the Builder screen and save it as a routine.

import { HOLES_PER_GRID, TOTAL_HOLES } from "./geometry.js";

// 5-wide font, padded to 7 wide when used.
const FONT5 = {
  0: [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  3: ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  6: [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  9: [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
};

const pad = (rows) => rows.map((r) => "." + r + ".");

export const CHARS = Object.fromEntries(
  Object.entries(FONT5).map(([k, rows]) => [k, pad(rows)])
);

// Playing-card values (shown in the top grid).
export const VALUES = {
  A: CHARS.A,
  2: CHARS[2], 3: CHARS[3], 4: CHARS[4], 5: CHARS[5],
  6: CHARS[6], 7: CHARS[7], 8: CHARS[8], 9: CHARS[9],
  10: ["#..###.", "#.#...#", "#.#..##", "#.#.#.#", "#.##..#", "#.#...#", "#..###."],
  J: CHARS.J, Q: CHARS.Q, K: CHARS.K,
};
export const VALUE_ORDER = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

// Suits (shown in the bottom grid).
export const SUITS = {
  S: { name: "Spades", symbol: "♠", rows: ["...#...", "..###..", ".#####.", "#######", "#######", "...#...", "..###.."],
    hollow: ["...#...", "..#.#..", ".#...#.", "#.....#", "###.###", "...#...", "..###.."] },
  H: { name: "Hearts", symbol: "♥", rows: [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
    hollow: [".##.##.", "#..#..#", "#.....#", "#.....#", ".#...#.", "..#.#..", "...#..."] },
  C: { name: "Clubs", symbol: "♣", rows: ["..###..", "..###..", "##.#.##", "#######", "##.#.##", "...#...", "..###.."],
    hollow: ["..###..", "..#.#..", "###.###", "#.....#", "###.###", "...#...", "..###.."] },
  D: { name: "Diamonds", symbol: "♦", rows: ["...#...", "..###..", ".#####.", "#######", ".#####.", "..###..", "...#..."],
    hollow: ["...#...", "..#.#..", ".#...#.", "#.....#", ".#...#.", "..#.#..", "...#..."] },
};
export const SUIT_ORDER = ["S", "H", "C", "D"];

// ESP symbols (top grid only).
export const ESP = {
  circle: { name: "Circle", symbol: "○", rows: ["..###..", ".#...#.", "#.....#", "#.....#", "#.....#", ".#...#.", "..###.."] },
  cross: { name: "Cross", symbol: "+", rows: ["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."] },
  waves: { name: "Waves", symbol: "≈", rows: [".##....", "#..#..#", "....##.", ".......", ".##....", "#..#..#", "....##."] },
  square: { name: "Square", symbol: "□", rows: ["#######", "#.....#", "#.....#", "#.....#", "#.....#", "#.....#", "#######"] },
  star: { name: "Star", symbol: "☆", rows: ["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", "#.....#"] },
};
export const ESP_ORDER = ["circle", "cross", "waves", "square", "star"];

// ---- Patterns ---------------------------------------------------------------
// A pattern is an array of 98 booleans: which holes are lit.
// Index 0–48 = top grid, 49–97 = bottom grid, row by row.

export function emptyPattern() {
  return new Array(TOTAL_HOLES).fill(false);
}

function rowsToBits(rows) {
  const bits = [];
  for (const r of rows || []) for (const ch of r.padEnd(7, ".").slice(0, 7)) bits.push(ch === "#");
  while (bits.length < HOLES_PER_GRID) bits.push(false);
  return bits.slice(0, HOLES_PER_GRID);
}

// Builds a pattern from a top glyph and a bottom glyph (either may be null).
export function patternFrom(topRows, bottomRows) {
  return [...rowsToBits(topRows), ...rowsToBits(bottomRows)];
}

export function allOnPattern() {
  return new Array(TOTAL_HOLES).fill(true);
}

// Ready-made patterns for each mode.
export const makePattern = {
  // style: "filled" (default) or "hollow" (outlined suit, Settings → Cards).
  card: (value, suit, style = "filled") =>
    patternFrom(VALUES[value], style === "hollow" ? SUITS[suit].hollow : SUITS[suit].rows),
  // Takes a number (shown as two digits, 7 → "07") or a string of one or two
  // digits ("7" → a single digit on the top grid, "07" → two digits).
  number: (n) => {
    const s = typeof n === "string" ? n : String(n).padStart(2, "0");
    return patternFrom(CHARS[s[0]], s[1] ? CHARS[s[1]] : null);
  },
  esp: (key) => patternFrom(ESP[key].rows, null),
  initials: (first, second) => patternFrom(first ? CHARS[first] : null, second ? CHARS[second] : null),
};

// ---- Star signs -------------------------------------------------------------
// Top grid: the zodiac glyph (the symbol people recognize from horoscopes).
// Bottom grid: a simplified version of that sign's real constellation, so you
// can say "and down here are your actual stars".
// `stars` is a list of [row, col] dots on the 7×7 bottom grid.
// `from` is the first day of the sign as [month, day] (tropical zodiac).

export const SIGNS = {
  aries: {
    name: "Aries", symbol: "♈", from: [3, 21],
    rows: [".##.##.", "#..#..#", "#..#..#", "...#...", "...#...", "...#...", "...#..."],
    stars: [[2, 0], [2, 3], [3, 5], [4, 6]],
  },
  taurus: {
    name: "Taurus", symbol: "♉", from: [4, 20],
    rows: ["#.....#", ".#...#.", "..###..", ".#...#.", ".#...#.", ".#...#.", "..###.."],
    stars: [[0, 0], [1, 1], [2, 2], [3, 3], [2, 4], [1, 5], [0, 6], [5, 6]],
  },
  gemini: {
    name: "Gemini", symbol: "♊", from: [5, 21],
    rows: ["#######", ".#...#.", "..#.#..", "..#.#..", "..#.#..", ".#...#.", "#######"],
    stars: [[0, 1], [0, 4], [2, 1], [2, 5], [4, 1], [4, 5], [6, 2], [6, 6]],
  },
  cancer: {
    name: "Cancer", symbol: "♋", from: [6, 21],
    rows: [".#####.", "###...#", "#.#....", "###.###", "....#.#", "#...###", ".#####."],
    stars: [[0, 3], [2, 3], [3, 3], [5, 1], [6, 5]],
  },
  leo: {
    name: "Leo", symbol: "♌", from: [7, 23],
    rows: ["..###..", ".#...#.", ".#...#.", ".##..#.", "#..#.#.", "#..#.#.", ".##...#"],
    stars: [[0, 2], [0, 1], [1, 0], [2, 1], [3, 2], [4, 2], [2, 4], [3, 6], [4, 6]],
  },
  virgo: {
    name: "Virgo", symbol: "♍", from: [8, 23],
    rows: ["##.#...", "#.#.#..", "#.#.#.#", "#.#.###", "#.#.##.", "#.#.#..", "....#.."],
    stars: [[0, 0], [1, 2], [2, 3], [2, 5], [3, 2], [4, 4], [5, 6], [6, 3]],
  },
  libra: {
    name: "Libra", symbol: "♎", from: [9, 23],
    rows: ["..###..", ".#...#.", ".#...#.", "##...##", ".......", "#######", "......."],
    stars: [[1, 3], [3, 1], [3, 5], [5, 1], [6, 4]],
  },
  scorpio: {
    name: "Scorpio", symbol: "♏", from: [10, 23],
    rows: ["##.#...", "#.#.#..", "#.#.#..", "#.#.#..", "#.#.#.#", "#.#..##", "....###"],
    stars: [[0, 6], [1, 6], [2, 5], [3, 4], [4, 4], [5, 3], [6, 2], [6, 1], [5, 0]],
  },
  sagittarius: {
    name: "Sagittarius", symbol: "♐", from: [11, 22],
    rows: ["...####", ".....##", "....#.#", "#..#...", ".##....", ".##....", "#..#..."],
    stars: [[2, 2], [3, 1], [3, 3], [5, 1], [5, 3], [4, 5], [6, 4]],
  },
  capricorn: {
    name: "Capricorn", symbol: "♑", from: [12, 22],
    rows: [".###...", "#...#..", "#...#..", "#...###", "#...#.#", "#...##.", "#..#..."],
    stars: [[1, 0], [1, 3], [1, 6], [2, 1], [3, 2], [4, 3], [3, 5], [2, 6]],
  },
  aquarius: {
    name: "Aquarius", symbol: "♒", from: [1, 20],
    rows: [".......", "..#...#", ".#.#.#.", "#...#..", "..#...#", ".#.#.#.", "#...#.."],
    stars: [[0, 1], [1, 2], [1, 4], [2, 5], [3, 3], [4, 2], [5, 4], [6, 6]],
  },
  pisces: {
    name: "Pisces", symbol: "♓", from: [2, 19],
    rows: ["#.....#", ".#...#.", ".#...#.", "#######", ".#...#.", ".#...#.", "#.....#"],
    stars: [[6, 3], [5, 2], [4, 2], [2, 1], [0, 1], [5, 4], [4, 5], [3, 6], [2, 6]],
  },
};
export const SIGN_ORDER = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

// Star sign for a birthday (month 1–12, day 1–31).
export function signForDate(month, day) {
  // Walk backwards through the year: the last sign whose start is on or
  // before the date. Capricorn wraps across New Year.
  const md = month * 100 + day;
  let best = "capricorn";
  let bestStart = -1;
  for (const k of SIGN_ORDER) {
    const [m, d] = SIGNS[k].from;
    const start = m * 100 + d;
    if (start <= md && start > bestStart) {
      best = k;
      bestStart = start;
    }
  }
  return best;
}

function starsToRows(stars) {
  const grid = Array.from({ length: 7 }, () => new Array(7).fill("."));
  for (const [r, c] of stars) grid[r][c] = "#";
  return grid.map((r) => r.join(""));
}

// show: "both" (symbol top, constellation bottom), "symbol" or "constellation".
// grid (only when showing one): "top", "bottom" or "both" (same on each grid).
makePattern.sign = (key, show = "both", grid = "top") => {
  const symbol = SIGNS[key].rows;
  const stars = starsToRows(SIGNS[key].stars);
  if (show === "both") return patternFrom(symbol, stars);
  const rows = show === "symbol" ? symbol : stars;
  return patternFrom(grid === "bottom" ? null : rows, grid === "top" ? null : rows);
};

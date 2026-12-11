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
  S: { name: "Spades", symbol: "♠", rows: ["...#...", "..###..", ".#####.", "#######", "#######", ".#.#.#.", "..###.."] },
  H: { name: "Hearts", symbol: "♥", rows: [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."] },
  C: { name: "Clubs", symbol: "♣", rows: ["..###..", "..###..", "##.#.##", "#######", "##.#.##", "...#...", "..###.."] },
  D: { name: "Diamonds", symbol: "♦", rows: ["...#...", "..###..", ".#####.", "#######", ".#####.", "..###..", "...#..."] },
};
export const SUIT_ORDER = ["S", "H", "C", "D"];

// ESP symbols (top grid only).
export const ESP = {
  circle: { name: "Circle", symbol: "○", rows: ["..###..", ".#...#.", "#.....#", "#.....#", "#.....#", ".#...#.", "..###.."] },
  cross: { name: "Cross", symbol: "+", rows: ["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."] },
  waves: { name: "Waves", symbol: "≋", rows: [".#..#..", "#..#..#", ".#..#..", "..#..#.", ".#..#..", "#..#..#", ".#..#.."] },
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
  card: (value, suit) => patternFrom(VALUES[value], SUITS[suit].rows),
  number: (n) => {
    const s = String(n).padStart(2, "0");
    return patternFrom(CHARS[s[0]], CHARS[s[1]]);
  },
  esp: (key) => patternFrom(ESP[key].rows, null),
  initials: (first, second) => patternFrom(first ? CHARS[first] : null, second ? CHARS[second] : null),
};

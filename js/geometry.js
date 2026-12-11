// Card geometry: where the holes are on the physical card.
//
// Every position is in "card units": u runs 0 → 1 left to right across the
// card's width, v runs 0 → 1 top to bottom down its height, with the card
// held upright, front facing you (the side you show the spectator).
//
// The card has two 7×7 grids of holes. The top grid sits right of centre, the
// bottom grid left of centre. The rest of the holes on the card are decoys and
// never light up, so they are not listed here.
//
// These defaults were measured from a backlit photo of the card, corrected
// for the camera's perspective (all 98 holes fit to within 4% of the hole
// spacing). If your dots still land a little off, use Calibrate → Top grid /
// Bottom grid to nudge them; that's stored on the phone, not in this file.
//
// Bump GEOMETRY_VERSION whenever you change these defaults, so phones that
// saved the old ones pick up the new ones.
export const GEOMETRY_VERSION = 2;

export const GRID_SIZE = 7;
export const HOLES_PER_GRID = GRID_SIZE * GRID_SIZE; // 49
export const TOTAL_HOLES = HOLES_PER_GRID * 2; // 98

export const DEFAULT_GEOMETRY = {
  // Height ÷ width of the card (a wallet-size card is about 1.586).
  aspect: 1.586,
  // Distance between neighbouring holes, in card units.
  pitchU: 0.0860, // across
  pitchV: 0.0542, // down
  // Centre of the top-left hole of each grid, in card units.
  top: { u: 0.3233, v: 0.0902 },
  bottom: { u: 0.1599, v: 0.5343 },
};

// Returns an array of 98 {u, v} positions. Index 0–48 is the top grid,
// 49–97 the bottom grid, each in reading order (row by row, left to right).
export function holePositions(geo = DEFAULT_GEOMETRY) {
  const out = [];
  for (const origin of [geo.top, geo.bottom]) {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        out.push({ u: origin.u + col * geo.pitchU, v: origin.v + row * geo.pitchV });
      }
    }
  }
  return out;
}

// Converts a card position to a screen pixel position, given the saved
// calibration (where the card sits on the screen).
//   calib = { cx, cy, width, angle }   centre in CSS px, width in px, angle in radians
export function cardToScreen(u, v, calib, geo, mirror = false) {
  const w = calib.width;
  const h = calib.width * geo.aspect;
  const x = ((mirror ? 1 - u : u) - 0.5) * w;
  const y = (v - 0.5) * h;
  const c = Math.cos(calib.angle);
  const s = Math.sin(calib.angle);
  return { x: calib.cx + x * c - y * s, y: calib.cy + x * s + y * c };
}

// Hole spacing on screen, in px (used to size the lit dots).
export function pitchPx(calib, geo) {
  return Math.min(geo.pitchU * calib.width, geo.pitchV * calib.width * geo.aspect);
}

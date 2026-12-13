// A small picture of a pattern on the card, used for routine image tiles.

import * as store from "./storage.js";
import { holePositions } from "./geometry.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export function thumb(pattern, color = "") {
  const geo = store.load().geometry;
  const W = 100, H = 100 * geo.aspect;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "thumb");
  const card = document.createElementNS(SVG_NS, "rect");
  Object.entries({ x: 0, y: 0, width: W, height: H, rx: 6, fill: "#000" }).forEach(([k, v]) => card.setAttribute(k, v));
  svg.append(card);
  const r = Math.min(geo.pitchU * W, geo.pitchV * H) * 0.4;
  holePositions(geo).forEach(({ u, v }, i) => {
    if (!pattern[i]) return;
    const c = document.createElementNS(SVG_NS, "circle");
    c.setAttribute("cx", u * W);
    c.setAttribute("cy", v * H);
    c.setAttribute("r", r);
    c.setAttribute("fill", color || "#fff");
    svg.append(c);
  });
  return svg;
}

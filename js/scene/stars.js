// The night sky as it really is over each beach. Every constellation stands in its true direction, at its true height, turned the way you would see it.
// The view takes in half the horizon in a strip of sky, so directions are spread wide; within a constellation the stars keep their true shape.
import { W, HZ } from './layout.js';
import { clamp } from './palette.js';
import { skyAt } from '../world.js';
import { FIGURES } from './starlist.js';
import { FAINT } from './starfaint.js';
const R = Math.PI / 180, DEGREE = W / 180, SKY = 148, UNIT = SKY * R; // UNIT: beach units to a degree within a figure
const COLOURS = ['#b9ceff', '#cfdcff', '#eef2ff', '#fffaf0', '#fff0d2', '#ffdcab', '#ffc78e', '#ffb37a'];
const read = l => l.map(([ra, dec, m, c], i) => ({ ra, dec, m, c, s: i * 15.3 }));
// The middle of a constellation, brighter stars counting for more.
function middle(list) { let x = 0, y = 0, z = 0; for (const s of list) { const w = 6 - s.m, c = Math.cos(s.dec * R); x += w * c * Math.cos(s.ra * R); y += w * c * Math.sin(s.ra * R); z += w * Math.sin(s.dec * R); } return { ra: (Math.atan2(y, x) / R + 360) % 360, dec: Math.atan2(z, Math.hypot(x, y)) / R }; }
export const figures = Object.entries(FIGURES).map(([name, t]) => { const stars = read(t); return { name, stars, mid: middle(stars) }; }), faint = read(FAINT);
// How far, and which way, one star is from another: to the right and up, in degrees.
export function offset(a, b) { const d = (b.az - a.az) * R, p = a.alt * R, q = b.alt * R, cos = Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos(d), far = Math.acos(clamp(cos, -1, 1)) / R, x = Math.cos(q) * Math.sin(d), y = Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(d), n = Math.hypot(x, y) || 1; return { x: far * x / n, y: far * y / n }; }
// Where everything is, in beach units: x along the beach, y from the top of the picture.
export function chart(loc, t) {
  const at = skyAt(loc, t), out = [], put = (s, x, y, k = 1) => { if (y < HZ + 1 && y > -4 && x > -20 && x < W + 20) out.push({ x, y, m: s.m, c: s.c, s: s.s, k, name: s.name }); };
  for (const f of figures) { const c = at(f.mid.ra, f.mid.dec); if (c.alt < -35 || Math.abs(c.rel) > 125) continue; const X = W / 2 + c.rel * DEGREE, Y = HZ - SKY * Math.sin(c.alt * R), k = clamp((86 - c.alt) / 12); if (k) for (const s of f.stars) { const o = offset(c, at(s.ra, s.dec)); put(s, X + o.x * UNIT, Y - o.y * UNIT, k); } }
  for (const s of faint) { const p = at(s.ra, s.dec); if (p.alt > 0 && Math.abs(p.rel) < 92) put(s, W / 2 + p.rel * DEGREE, HZ - SKY * Math.sin(p.alt * R)); } return out;
}
const kept = {};
export function drawStars(c, S, b) {
  if (b.sun.alt > -3) return; let k = kept[b.id]; if (!k || Math.abs(b.t - k.t) > 15000 || Math.abs(b.loc.faces - k.faces) > .2) k = kept[b.id] = { t: b.t, faces: b.loc.faces, stars: chart(b.loc, b.t) };
  for (const s of k.stars) {
    const x = s.x - S.cam; if (x < -3 || x > S.vw + 3) continue; const out = clamp((-b.sun.alt - 4 - s.m * 1.5) / 3); if (out <= 0) continue; // the brightest come out first
    const low = clamp((HZ - s.y) / 14, .25, 1), bright = clamp((6.2 - s.m) / 4.2, .28, 1), tw = s.m < 2.6 ? .82 + .18 * Math.sin(S.now * .004 + s.s) : 1, r = s.m > 4.6 ? .45 : clamp(2.45 - s.m * .4, .62, 3); c.globalAlpha = b.a * out * low * bright * tw * s.k; c.fillStyle = COLOURS[s.c];
    if (r < .7) c.fillRect(x - r, s.y - r, r * 2, r * 2); else { c.beginPath(); c.arc(x, s.y, r, 0, 7); c.fill(); if (s.m < 1.3) { c.globalAlpha *= .16; c.beginPath(); c.arc(x, s.y, r * 3, 0, 7); c.fill(); } }
  } c.globalAlpha = 1;
}

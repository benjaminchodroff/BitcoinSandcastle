// Bigger pieces of work: round shapes, a tube drawn with the finger, painting, hollowing out, mirrors, and picking up a piece to copy, move or turn it.
import { N, TALL, GROUND, LOCAL, at, inside } from './grid.js';
import { cells } from './shapes.js';
export const FORMS = ['Ball', 'Dome', 'Ring', 'Cylinder'], BIG = 20, WALL = 2; // the largest radius; how thick the wall of something hollow is, in grains
const REACH = [1.3, 2.6, 4.6];
// How much finer a brush is when you are close. 1 when the whole plot is in view.
export const fine = zoom => Math.max(1, zoom);
export const reach = o => Math.max(.5, REACH[o.size - 1] / (o.k || 1));                    // of a tube and of paint, in grains
export const thick = o => (o.k || 1) >= 2 ? 1 : 2;                                          // how many grains high a layer is
export const layerAt = o => GROUND + Math.round((o.layer - 1) * 2);

// { r, h, in(u, v, w) } like the shapes in shapes.js. big: the radius. tall: how high a cylinder is.
export function form(o) {
  const R = o.big, wall = o.hollow ? R - WALL : -1, shell = d => d <= R + .3 && d > wall;
  if (o.form === 'Ball') return { r: R + 1, h: 2 * R + 1, in: (u, v, w) => shell(Math.hypot(u, v, w - R)) };
  if (o.form === 'Dome') return { r: R + 1, h: R + 1, in: (u, v, w) => shell(Math.hypot(u, v, w)) };
  if (o.form === 'Ring') { const t = Math.max(.8, R * .25); return o.up ? { r: R + 1, h: 2 * R + 1, in: (u, v, w) => Math.hypot(Math.hypot(u, w - R) - (R - t), v) <= t + .2 } : { r: R + 1, h: Math.ceil(2 * t) + 1, in: (u, v, w) => Math.hypot(Math.hypot(u, v) - (R - t), w - t) <= t + .2 }; }
  return o.up ? { r: R + 1, h: o.tall, in: (u, v) => shell(Math.hypot(u, v)) } : { r: Math.max(R, o.tall / 2) + 1, h: 2 * R + 1, in: (u, v, w) => Math.abs(u) <= o.tall / 2 && shell(Math.hypot(v, w - R)) };
}
export const formCells = (o, c) => cells(form(o), o.turn, o.rot, c.x, c.y, c.z);

// The same place on the other side: left and right as you see them, or on all four sides.
export function mirrors(o, x, y) { const m = N - 1; if (!o.mirror) return [[x, y]]; const out = o.mirror === 4 ? [[x, y], [m - x, y], [x, m - y], [m - x, m - y]] : o.rot % 2 ? [[x, y], [x, m - y]] : [[x, y], [m - x, y]]; return out.filter(([a, b], i) => out.findIndex(([c, d]) => Math.abs(a - c) + Math.abs(b - d) < .01) === i); }
export function mirrored(o, list) { if (!o.mirror) return list; const out = new Map(); for (const [x, y, z, ...more] of list) for (const [a, b] of mirrors(o, x, y)) out.set((z * 256 + b + 64) * 256 + a + 64, [a, b, z, ...more]); return [...out.values()]; }

// Changes the colour of what can be seen near the finger. No sand is added, and nothing comes loose.
export function paint(s, o, hit) {
  if (!hit) return 0; const r = reach(o), m = Math.ceil(r); let n = 0;
  for (let u = -m; u <= m; u++) for (let v = -m; v <= m; v++) for (let w = -m; w <= m; w++) {
    const x = hit.x + u, y = hit.y + v, z = hit.z + w; if (Math.hypot(u, v, w) > r || !inside(x, y, z)) continue; const i = at(x, y, z); if (!s.mat[i] || s.mat[i] === LOCAL || s.mat[i] === o.mat) continue;
    if (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => !s.solid(x + a, y + b, z + c))) continue; if (s.firm[i]) s.firm[i] = o.mat; s.mat[i] = o.mat; n++;
  }
  return n;
}
// A ball of pressed sand at a point between the grains: a tube is many of these, one after the other.
export function bead(s, o, x, y, z) {
  const r = reach(o), m = Math.ceil(r) + 1; let n = 0; for (const [a, b] of mirrors(o, x, y)) { const X = Math.round(a), Y = Math.round(b), Z = Math.round(z); for (let u = -m; u <= m; u++) for (let v = -m; v <= m; v++) for (let w = -m; w <= m; w++) if (r < .8 ? !u && !v && !w : Math.hypot(X + u - a, Y + v - b, Z + w - z) <= r) if (Z + w >= GROUND && s.put(X + u, Y + v, Z + w, o.mat, o.coarse, o.wet, o.wet < .12 ? 0 : 2)) n++; } return n;
}
// Takes out the inside of everything that is thick. A shell stays, with a few walls across, so that wide roofs are still held up.
export function hollow(s, wall = WALL) {
  const out = [], rib = v => (v + 6) % 12 < 2; for (let z = GROUND; z <= Math.min(TALL - 1, s.hi); z++) for (let y = wall; y < N - wall; y++) for (let x = wall; x < N - wall; x++) {
    if (!s.mat[at(x, y, z)] || rib(x) || rib(y)) continue; let deep = true; for (let w = -wall; deep && w <= wall; w++) for (let v = -wall; deep && v <= wall; v++) for (let u = -wall; u <= wall; u++) if (Math.abs(u) + Math.abs(v) + Math.abs(w) <= wall + 1 && z + w >= GROUND && !s.solid(x + u, y + v, z + w)) { deep = false; break; } if (deep) out.push([x, y, z]);
  }
  for (const [x, y, z] of out) s.take(x, y, z); return out.length;
}
// Picks up what stands in a rectangle, from a layer upwards. Answers null if there is nothing.
export function lift(s, [x0, y0, x1, y1], z0) {
  const [a, b, c, d] = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)].map(v => Math.max(0, Math.min(N - 1, v))), got = []; for (let z = Math.max(GROUND, z0); z < TALL; z++) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) { const i = at(x, y, z); if (s.mat[i]) got.push([x, y, z, s.mat[i], s.coarse[i], s.wet[i], s.pack[i]]); } if (!got.length) return null;
  const cx = Math.round((Math.min(...span(got, 0)) + Math.max(...span(got, 0))) / 2), cy = Math.round((Math.min(...span(got, 1)) + Math.max(...span(got, 1))) / 2), low = Math.min(...span(got, 2)); return { from: got.map(([x, y, z]) => [x, y, z]), at: { x: cx, y: cy, z: low }, list: got.map(([x, y, z, ...m]) => [x - cx, y - cy, z - low, ...m]) };
}
const span = (l, k) => { let a = 1e9, b = -1e9; for (const p of l) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return [a, b]; };
export const turned = p => ({ ...p, list: p.list.map(([x, y, ...m]) => [-y, x, ...m]) });
export const pieceCells = (o, c) => o.piece.list.map(([x, y, z, ...m]) => [c.x + x, c.y + y, c.z + z, ...m]);
// Puts it down. Moving takes it away from where it was, the first time. What was there before gives way.
export function setDown(s, o, list) {
  if (o.taking === 'move' && o.piece.from) for (const [x, y, z] of o.piece.from) s.take(x, y, z); o.piece.from = null; let n = 0;
  for (const [x, y, z, mat, coarse, wet, pack] of list) { if (!inside(x, y, z) || z < GROUND) continue; const i = at(x, y, z); s.mat[i] = 0; s.firm[i] = 0; if (s.put(x, y, z, mat, coarse, wet, pack)) n++; } return n;
}

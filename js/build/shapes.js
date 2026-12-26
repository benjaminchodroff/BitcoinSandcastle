// Shapes to fill with sand: buckets, castle parts, the alphabet and the numbers.
// Every shape is a test, "is this point inside?", so it can be turned to any angle and stays clean.
const S = {
  A: '0,6 2,0 4,6|.8,4 3.2,4', B: '0,0 0,6 2.6,6 3.7,5.4 4,4.5 3.6,3.5 2.6,3 0,3|0,0 2.4,0 3.4,.5 3.6,1.5 3.3,2.5 2.4,3', C: '4,1.1 3,.2 2,0 1,.2 .2,1.2 0,3 .2,4.8 1,5.8 2,6 3,5.8 4,4.9', D: '0,0 0,6 2,6 3.4,5.3 4,4 4,2 3.4,.7 2,0 0,0', E: '4,0 0,0 0,6 4,6|0,3 3.2,3', F: '4,0 0,0 0,6|0,3 3.1,3',
  G: '4,1.1 3,.2 2,0 1,.2 .2,1.2 0,3 .2,4.8 1,5.8 2,6 3,5.8 4,5 4,3.3 2.4,3.3', H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '2,0 2,6|.9,0 3.1,0|.9,6 3.1,6', J: '3.6,0 3.6,4.5 3,5.6 2,6 1,5.7 .3,4.7', K: '0,0 0,6|3.9,0 .2,3.5|1.4,2.5 4,6', L: '0,0 0,6 4,6', M: '0,6 0,0 2.2,3.6 4.4,0 4.4,6', N: '0,6 0,0 4,6 4,0',
  O: '2,0 3.2,.4 4,1.6 4,4.4 3.2,5.6 2,6 .8,5.6 0,4.4 0,1.6 .8,.4 2,0', P: '0,6 0,0 2.6,0 3.7,.6 4,1.7 3.7,2.8 2.6,3.4 0,3.4', Q: '2,0 3.2,.4 4,1.6 4,4.4 3.2,5.6 2,6 .8,5.6 0,4.4 0,1.6 .8,.4 2,0|2.6,4.4 4.3,6.3', R: '0,6 0,0 2.6,0 3.7,.6 4,1.7 3.7,2.8 2.6,3.4 0,3.4|1.8,3.4 4,6', S: '3.8,1 3,.2 2,0 .9,.2 .2,1.3 .8,2.4 2,3 3.2,3.5 3.9,4.6 3.2,5.7 2,6 1,5.8 .1,5',
  T: '0,0 4,0|2,0 2,6', U: '0,0 0,4.2 .6,5.5 2,6 3.4,5.5 4,4.2 4,0', V: '0,0 2,6 4,0', W: '0,0 1.2,6 2.4,1.8 3.6,6 4.8,0', X: '0,0 4,6|4,0 0,6', Y: '0,0 2,3 4,0|2,3 2,6', Z: '0,0 4,0 0,6 4,6',
  0: '2,0 3.2,.4 3.9,1.6 3.9,4.4 3.2,5.6 2,6 .8,5.6 .1,4.4 .1,1.6 .8,.4 2,0', 1: '.8,1.3 2.1,0 2.1,6|.8,6 3.4,6', 2: '.2,1.4 .9,.3 2,0 3.2,.4 3.8,1.5 3.3,2.8 0,6 4,6', 3: '.2,.9 1,.2 2,0 3.2,.4 3.7,1.5 3.2,2.6 2,3 3.4,3.4 4,4.5 3.4,5.6 2,6 .9,5.8 .1,5', 4: '3,6 3,0 0,4.2 4.2,4.2', 5: '3.7,0 .5,0 .2,2.8 1.9,2.4 3.3,2.9 3.9,4.2 3.3,5.5 2,6 .9,5.8 .1,5',
  6: '3.5,.5 2.3,0 1,.7 .2,2.4 0,4.2 .6,5.5 2,6 3.4,5.5 4,4.2 3.4,3 2,2.6 .7,3.1 .1,4', 7: '0,0 4,0 1.4,6', 8: '2,0 3.2,.4 3.6,1.5 3.2,2.5 2,3 .8,2.5 .4,1.5 .8,.4 2,0|2,3 3.4,3.5 4,4.6 3.4,5.6 2,6 .6,5.6 0,4.6 .6,3.5 2,3', 9: '.5,5.5 1.7,6 3,5.3 3.8,3.6 4,1.8 3.4,.5 2,0 .6,.5 0,1.8 .6,3 2,3.4 3.3,2.9 3.9,2',
};
const LINES = {}; for (const k in S) LINES[k] = S[k].split('|').map(l => l.split(' ').map(p => p.split(',').map(Number)));
const near = (lines, x, y) => { let m = 99; for (const l of lines) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a - t * dx, y - b - t * dy)); } return m; };
export const LETTERS = Object.keys(S).filter(k => k > '9').concat(Object.keys(S).filter(k => k <= '9'));
export const PARTS = ['Wall', 'Gate', 'Stairs', 'Block', 'Cone'], BUCKETS = ['Castle', 'Round', 'Square'];
export const NAMES = [...PARTS, ...LETTERS];

// Each returns { r: how far it reaches, h: height, in(u, v, w) }: u to the right, v towards you, w up, in cells.
export function part(name, size, standing) {
  const k = [.72, 1, 1.4][size - 1];
  if (name === 'Wall') { const L = 13 * k, h = Math.round(9 * k), t = 2.2 * k, tooth = 2.6 * k; return { r: L + 2, h: h + 3, in: (u, v, w) => Math.abs(u) <= L && Math.abs(v) <= t && (w < h || Math.floor((u + L) / tooth) % 2 === 0) }; }
  if (name === 'Gate') { const L = 9 * k, h = Math.round(14 * k), t = 2.6 * k, a = 4 * k, s = 6 * k; return { r: L + 2, h: h + 3, in: (u, v, w) => Math.abs(u) <= L && Math.abs(v) <= t && (w < h || Math.floor((u + L) / (2.6 * k)) % 2 === 0) && !(Math.abs(u) < a && (w < s || Math.hypot(u, w - s) < a)) }; }
  if (name === 'Stairs') { const L = 6 * k, n = 5, d = 2.4 * k; return { r: n * d + 2, h: Math.round(n * 2 * k), in: (u, v, w) => { const s = Math.floor((v + n * d / 2) / d); return Math.abs(u) <= L && s >= 0 && s < n && w < (n - s) * 2 * k; } }; }
  if (name === 'Block') { const q = 5.4 * k; return { r: q + 2, h: Math.round(9 * k), in: (u, v) => Math.abs(u) <= q && Math.abs(v) <= q }; }
  if (name === 'Cone') { const q = 6.5 * k, h = Math.round(14 * k); return { r: q + 2, h, in: (u, v, w) => Math.hypot(u, v) <= q * (1 - w / h) + .3 }; }
  const L = LINES[name], c = [1.9, 2.6, 3.6][size - 1], wide = Math.max(...L.flat().map(p => p[0])) / 2, thick = Math.max(.52, 1.15 / c), deep = Math.round([3, 4, 5][size - 1]);
  if (!standing) return { r: 5 * c, h: deep, in: (u, v) => near(L, u / c + wide, v / c + 3) <= thick };
  const h = Math.ceil((6 + 2 * thick) * c); return { r: 5 * c, h, in: (u, v, w) => Math.abs(v) <= deep / 2 && near(L, u / c + wide, 6 + thick - (w + .5) / c) <= thick };
}
export function bucket(kind, size) { // turned out of a bucket: wider at the bottom
  const r = [5, 7.4, 10.4][size - 1], h = [9, 14, 20][size - 1], teeth = [6, 8, 10][size - 1], top = [2, 3, 4][size - 1];
  const at = w => r * (1 - .2 * Math.min(1, w / h)); // slope of the sides
  if (kind === 'Round') return { r: r + 2, h, in: (u, v, w) => Math.hypot(u, v) <= at(w) - Math.max(0, w - h + 1.5) * .5 };
  if (kind === 'Square') return { r: r * 1.5, h: h + top, in: (u, v, w) => { const q = Math.max(Math.abs(u), Math.abs(v)), a = at(w) * .92; if (q > a) return false; if (w < h) return true; return q > a - r * .28 && Math.floor((Math.abs(u) > Math.abs(v) ? v : u) / (r * .36) + 20.5) % 2 === 0; } };
  return { r: r + 3, h: h + top, in: (u, v, w) => { const q = Math.hypot(u, v), rim = w >= h - 2 ? at(h) + 1 : at(w); if (q > rim) return false; if (w < h) return true; return q > rim - r * .34 && (Math.atan2(v, u) / Math.PI / 2 * teeth + teeth) % 1 < .56; } }; // battlements round the top
}
// The cells of a shape. turn: eighths of a circle, 0 reads straight across the screen. rot: quarter turns of the plot.
export function cells(shape, turn, rot, X, Y, Z) {
  const out = [], a = turn * Math.PI / 4 - Math.PI / 4 - rot * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), R = Math.ceil(shape.r * 1.05);
  for (let w = 0; w < shape.h; w++) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (shape.in(x * c + y * s, -x * s + y * c, w)) out.push([X + x, Y + y, Z + w]);
  return out;
}
// k: how close you are. Close by, a brush covers fewer grains, down to a single one.
export const brush = (size, k = 1) => { const r = Math.max(.5, [1.2, 2.6, 4.6][size - 1] / k), n = Math.ceil(r), out = []; for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) if (u * u + v * v <= r * r) out.push([u, v]); return out; };

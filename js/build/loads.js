// Weight and support. Every grain's weight travels down, and sideways through an overhang to whatever holds it up.
// An overhang that is too long for its strength snaps: half wet sand in chunks, drier sand in crumbs.
import { N, TALL, GROUND, SIDES, ROUND, DRIP, LOCAL, grip, carry, inside, at } from './grid.js';
const M = N * N, FAR = 250;
// How far sand can stick out, in cells, for its strength and how thick it is there. Twice as thick holds only 1.4 times as far.
export const hold = (g, thick) => g < .12 ? 0 : Math.min(8, 1.55 * Math.sqrt(g * thick));

// arm: how far sideways each grain is from something that stands on the ground, in half cells. load: all it carries, in grains.
export function weigh(s) {
  const { mat, arm, load, held } = s; let hi = GROUND - 1; for (let i = mat.length - 1; i >= 0; i--) if (mat[i]) { hi = Math.max(hi, i / M | 0); break; } s.hi = hi;
  const side = z => { let any = false; for (let pass = 0; pass < 14; pass++) { let ch = false; for (let q = 0; q < M; q++) { const k = pass & 1 ? M - 1 - q : q, i = z * M + k; if (!mat[i] || held[i] || !arm[i]) continue; const x = k % N, y = k / N | 0; let a = arm[i]; if (x > 0 && arm[i - 1] + 2 < a) a = arm[i - 1] + 2; if (x < N - 1 && arm[i + 1] + 2 < a) a = arm[i + 1] + 2; if (y > 0 && arm[i - N] + 2 < a) a = arm[i - N] + 2; if (y < N - 1 && arm[i + N] + 2 < a) a = arm[i + N] + 2; if (x > 0 && y > 0 && arm[i - N - 1] + 3 < a) a = arm[i - N - 1] + 3; if (x < N - 1 && y > 0 && arm[i - N + 1] + 3 < a) a = arm[i - N + 1] + 3; if (x > 0 && y < N - 1 && arm[i + N - 1] + 3 < a) a = arm[i + N - 1] + 3; if (x < N - 1 && y < N - 1 && arm[i + N + 1] + 3 < a) a = arm[i + N + 1] + 3; if (a < arm[i]) { arm[i] = a; ch = any = true; } } if (!ch) break; } return any; };
  const hangs = []; let loose = false; for (let z = 0; z <= hi; z++) {
    let any = false; for (let i = z * M; i < (z + 1) * M; i++) { arm[i] = !mat[i] || held[i] ? FAR : z === 0 ? 0 : mat[i - M] && !held[i - M] ? arm[i - M] : FAR; if (arm[i] && mat[i]) any = true; }
    if (any && z < GROUND) for (let q = 0; q < N; q++) for (const k of [q, q * N, q + M - N, q * N + N - 1]) if (mat[z * M + k]) arm[z * M + k] = 0; // the beach goes on around the plot
    hangs[z] = any; if (!any) continue; side(z); if (!loose) for (let i = z * M; i < (z + 1) * M; i++) if (mat[i] && !held[i] && arm[i] === FAR) { loose = true; break; }
  }
  for (let round = 0; loose && round < 3; round++) { // what hangs down from something is held from above, like the tip of an S
    let ch = false; for (let z = hi - 1; z > 0; z--) { if (!hangs[z]) continue; let any = false; for (let i = z * M; i < (z + 1) * M; i++) if (mat[i] && !held[i] && mat[i + M] && arm[i + M] + 2 < arm[i]) { arm[i] = arm[i + M] + 2; any = true; } if (any) { side(z); ch = true; } }
    for (let z = 1; ch && z <= hi; z++) { if (!hangs[z]) continue; let any = false; for (let i = z * M; i < (z + 1) * M; i++) if (mat[i] && !held[i] && mat[i - M] && !held[i - M] && arm[i - M] < arm[i]) { arm[i] = arm[i - M]; any = true; } if (any) side(z); } if (!ch) break;
  }
  for (let z = hi; z >= 0; z--) {
    for (let i = z * M; i < (z + 1) * M; i++) load[i] = mat[i] && z < TALL - 1 && mat[i + M] && !held[i + M] ? load[i + M] + 1 : 0; if (!hangs[z] || !z) continue;
    const by = []; for (let i = z * M; i < (z + 1) * M; i++) if (mat[i] && !held[i] && !mat[i - M] && arm[i] < FAR) (by[arm[i]] ||= []).push(i); // furthest out first, each leaning on its neighbours nearer the support
    for (let a = by.length - 1; a > 0; a--) for (const i of by[a] || []) { const x = i % N, y = (i % M) / N | 0, to = []; for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy, z)) { const j = at(x + dx, y + dy, z); if (mat[j] && arm[j] < a) to.push(j); } for (const j of to) load[j] += (load[i] + 1) / to.length; }
    for (const off of [1, N]) for (let k = 0; k < M - off; k++) { if (off === 1 && k % N === N - 1) continue; const i = z * M + k, j = i + off; if ((load[i] > 40 || load[j] > 40) && mat[i] && mat[j] && mat[i - M] && mat[j - M]) { const f = (load[i] - load[j]) * .3; load[i] -= f; load[j] += f; } } // a heavy load spreads out on its way down
  }
}
// Sand that has come to rest is firm: it stays exactly where it is, however close to its limit, until something changes for it.
// firm holds the kind of grain it was; arm0, load0 and wet0 how it stood.
export function set(s) {
  weigh(s); const { mat, arm, held, firm, crack } = s; for (let i = 0; i < mat.length; i++) { firm[i] = mat[i] && !held[i] && arm[i] < FAR ? mat[i] : 0; if (firm[i]) crack[i] = 0; }
  s.arm0 = arm.slice(); s.load0 = s.load.slice(); s.wet0 = s.wet.slice(); s.set = true;
}
// It is let go when it loses support, has to carry clearly more, gets wet, or the water is at its foot.
export function release(s) {
  const { mat, arm, load, wet, firm, crack, soft, arm0, load0, wet0 } = s; for (let i = 0; i < mat.length; i++) if (firm[i]) { if (mat[i] !== firm[i] || arm[i] > arm0[i] + 1 || load[i] > load0[i] * 1.25 + 4 || wet[i] > .6 && wet[i] > wet0[i] + .15 || soft[i % M] > .2) firm[i] = 0; else crack[i] = 0; }
}
// Is it held at both ends? Then it is an arch, and reaches further.
function bridged(s, x, y, z) { for (const [dx, dy] of [[1, 0], [0, 1]]) { let ends = 0; for (const d of [-1, 1]) for (let n = 1; n < 12; n++) { const u = x + dx * d * n, v = y + dy * d * n; if (!inside(u, v, z)) break; const j = at(u, v, z); if (!s.mat[j]) break; if (!s.arm[j]) { ends++; break; } } if (ends === 2) return true; } return false; }
// Pressed sand (from a stencil, a bucket or a pat) holds slender shapes: the bar of a letter, the top of a gate. Not a wide slab.
const SLENDER = 15, FURTHEST = 118;
function slender(s, x, y, z) { for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1; for (const d of [-1, 1]) for (let k = 1; k <= SLENDER; k++) { const u = x + dx * d * k, v = y + dy * d * k; if (!inside(u, v, z) || !s.mat[at(u, v, z)]) break; n++; } if (n * (dx && dy ? 1.4 : 1) <= SLENDER) return true; } return false; }
// Which piece a column belongs to when an overhang breaks. Pieces are upright, so they never hook onto each other.
const piece = (x, y, c) => (Math.floor((x + 1.8 * Math.sin(y * .55)) / c) + 9) + (Math.floor((y + 1.8 * Math.sin(x * .45 + 1)) / c) + 9) * 64 + c * 4096;

// Finds what sticks out too far. Weak sand is told to fall grain by grain; firmer sand cracks at the root, then breaks off in pieces.
export function snap(s) {
  const { mat, arm, held, wet, coarse, pack, crack, loose, firm } = s; loose.fill(0); let moved = 0; const over = new Map();
  for (let z = 1; z <= s.hi; z++) for (let k = 0; k < M; k++) {
    const i = z * M + k; if (!mat[i] || firm[i] || held[i] || mat[i - M] && !held[i - M] || !arm[i]) continue; const x = k % N, y = k / N | 0; let thick = 1; while (z + thick < TALL && mat[i + thick * M]) thick++;
    const g = grip(wet[i], coarse[i], pack[i]) * (s.soft[k] > .5 ? 0 : 1), far = pack[i] === DRIP ? 2.4 : hold(g, thick); const out = arm[i] / 2; if (out <= far || g >= .5 && pack[i] > 0 && pack[i] !== DRIP && out <= FURTHEST && arm[i] < FAR && slender(s, x, y, z) || arm[i] < FAR && out <= far * 2.5 + .5 && bridged(s, x, y, z)) continue;
    if (g < .3) { for (let n = 0; n < thick; n++) loose[i + n * M] = 1; moved++; continue; }
    const c = g > .75 ? 8 : g > .5 ? 6 : 5, id = piece(x, y, c), o = over.get(id) || { n: 0, c, root: Math.max(2, Math.round(far * .8)), g }; o.n++; over.set(id, o);
  }
  for (const id of s.strain.keys()) if (!over.has(id)) s.strain.delete(id); if (!over.size) return moved;
  const cells = new Map(); for (const id of over.keys()) cells.set(id, []);
  let cx = 0, cy = 0, cn = 0; for (let i = GROUND * M; i < (s.hi + 1) * M; i++) if (mat[i] && !arm[i]) { cx += i % N; cy += (i % M) / N | 0; cn++; } cx = cn ? cx / cn : N / 2; cy = cn ? cy / cn : N / 2; // pieces fall away from what still stands
  const sizes = [...new Set([...over.values()].map(o => o.c))]; for (let z = 1; z <= s.hi; z++) for (let k = 0; k < M; k++) { const i = z * M + k; if (!mat[i] || firm[i] || held[i] || !arm[i]) continue; for (const c of sizes) { const id = piece(k % N, k / N | 0, c), o = over.get(id); if (o && arm[i] >= o.root) { cells.get(id).push(i); break; } } }
  for (const [id, o] of over) {
    const list = cells.get(id), t = (s.strain.get(id) || 0) + (arm[list[0]] === FAR ? 9 : 1); s.strain.set(id, t); if (!list.length) continue; moved++;
    if (t < 7) { for (const i of list) if (arm[i] <= o.root + 2) crack[i] = Math.max(crack[i], 60 + t * 25); continue; } // you see it coming
    s.strain.delete(id); let mx = 0, my = 0; for (const i of list) { mx += i % N; my += (i % M) / N | 0; held[i] = 1; crack[i] = 0; } const dx = mx / list.length - cx, dy = my / list.length - cy, d = Math.hypot(dx, dy) || 1;
    const out = [Math.abs(dx) > d * .4 ? Math.sign(dx) : 0, Math.abs(dy) > d * .4 ? Math.sign(dy) : 0], wait = s.random() * 6 | 0, tall = o.c - 1 + (s.random() * 3 | 0), low = list[0] / M | 0, slabs = []; for (const i of list) (slabs[((i / M | 0) - low) / tall | 0] ||= []).push(i);
    slabs.forEach((cells, n) => s.falling.push({ cells, speed: 0, fell: 0, wait: wait + n * 2, out, push: 2 + n * 3 + (s.random() * 4 | 0), g: o.g })); // a thick piece breaks across as well, and the upper parts topple further
  }
  return moved;
}
// Needles one or two grains wide cannot stand, unless they were dripped.
export function thin(s) {
  const { mat, pack, held, hi } = s; let moved = 0; if (hi < GROUND + 4) return 0; const alone = (x, y, z) => { let n = 0, j = -1; for (const [dx, dy] of ROUND) if (inside(x + dx, y + dy, z) && mat[at(x + dx, y + dy, z)]) { n++; j = (y + dy) * N + x + dx; } return n ? n > 1 ? -2 : j : -1; };
  for (let k = 0; k < M; k++) { const x = k % N, y = k / N | 0, t = s.top(x, y), i = t * M + k; if (t < GROUND + 4 || s.firm[i] || held[i] || pack[i] === DRIP || !mat[i - 4 * M]) continue; const a = alone(x, y, t - 4); if (a === -2 || a >= 0 && alone(a % N, a / N | 0, t - 4) !== k) continue;
    let best = t - 2, to = -1; for (const [dx, dy] of ROUND) if (inside(x + dx, y + dy, 0)) { const q = s.top(x + dx, y + dy); if (q < best) { best = q; to = (q + 1) * M + (y + dy) * N + x + dx; } } if (to >= 0) { s.move(i, to); moved++; } }
  return moved;
}
// Broken pieces drop in one piece, tip outwards a little, and land.
export function fall(s) {
  s.held.fill(0); if (!s.falling.length) return 0; const { mat, coarse, wet, pack, crack, held, soft } = s; for (const b of s.falling) for (const i of b.cells) if (mat[i]) held[i] = 1; // waves or tools may have taken some s.falling.sort((a, b) => a.cells[0] - b.cells[0]);
  s.falling = s.falling.filter(b => {
    b.cells = b.cells.filter(i => mat[i] && held[i]); if (!b.cells.length) return false; const own = new Set(b.cells);
    const go = (dx, dy, dz) => { const d = dx + dy * N + dz * M, to = []; for (const i of b.cells) { const x = i % N + dx, y = ((i % M) / N | 0) + dy, z = (i / M | 0) + dz; if (!inside(x, y, z)) return false; const j = i + d; if (mat[j] && !own.has(j)) return false; to.push(j); }
      const keep = b.cells.map(i => [mat[i], coarse[i], wet[i], pack[i], crack[i]]); for (const i of b.cells) { mat[i] = 0; held[i] = 0; crack[i] = 0; } own.clear(); b.cells = []; to.forEach((j, n) => { if (j < 0) return; const v = keep[n]; mat[j] = v[0]; coarse[j] = v[1]; wet[j] = v[2]; pack[j] = v[3]; crack[j] = v[4]; held[j] = 1; own.add(j); b.cells.push(j); }); return true; }; // over the edge of the plot it is gone
    if (b.wait-- > 0) return true; b.speed = Math.min(5, b.speed + 1); let landed = false; for (let n = 0; n < b.speed; n++) { if (!go(0, 0, -1)) { landed = true; break; } b.fell++; if (b.push > 0 && b.fell > 1 && go(b.out[0], b.out[1], 0)) b.push--; }
    if (!landed) return true; if (b.push > 0 && go(b.out[0], b.out[1], 0)) { b.push--; b.speed = 0; return true; } // slides off what it hit
    const hard = Math.min(1, b.fell / 14), crumbs = (b.g > .75 ? .22 : b.g > .5 ? .3 : .6) * (.4 + .6 * hard);
    for (const i of b.cells) { held[i] = 0; crack[i] = 0; if (b.fell > 1 && pack[i] < 1) pack[i] = 1; }
    for (const i of b.cells) { // corners and edges crumble off
      const x = i % N, y = (i % M) / N | 0; let bare = 0; for (const j of [i - 1, i + 1, i - N, i + N, i + M]) if (!mat[j]) bare++; if (bare < 2 && s.random() > crumbs * .3 || s.random() > crumbs * bare) continue; pack[i] = 0; if (b.g < .6 && s.random() < .3) soft[i % M] = Math.max(soft[i % M], .55 + .3 * hard);
      if (bare < 2 || i + M < mat.length && mat[i + M]) continue; const u = x + b.out[0] * 2 + (s.random() * 7 | 0) - 3, v = y + b.out[1] * 2 + (s.random() * 7 | 0) - 3; if (!inside(u, v, 0)) continue; const t = s.top(u, v) + 1; if (t < (i / M | 0) && !mat[t * M + v * N + u]) s.move(i, t * M + v * N + u);
    }
    if (b.g < .6) s.failing = true; return false;
  });
  return 1;
}

// How near to breaking every grain of the castle is: 0 is at ease, 1 will not hold. By the same rules as snap() and the weight in sand.js, as if nothing were firm yet.
export function strain(s) {
  weigh(s); const { mat, arm, load, wet, coarse, pack } = s, out = new Float32Array(mat.length);
  for (let i = GROUND * M; i < (Math.min(TALL - 1, s.hi) + 1) * M; i++) {
    if (!mat[i] || mat[i] === LOCAL) continue; let v = load[i] / Math.max(1, carry(wet[i], coarse[i], pack[i])) * .95;
    if (arm[i] >= FAR) v = 1; else if (arm[i] && !mat[i - M]) { const x = i % N, y = (i % M) / N | 0, z = i / M | 0; let thick = 1; while (z + thick < TALL && mat[i + thick * M]) thick++; const g = grip(wet[i], coarse[i], pack[i]), far = pack[i] === DRIP ? 2.4 : hold(g, thick), reach = arm[i] / 2; if (reach > far) v = Math.max(v, g >= .5 && pack[i] > 0 && pack[i] !== DRIP && reach <= FURTHEST && slender(s, x, y, z) || reach <= far * 2.5 + .5 && bridged(s, x, y, z) ? .62 : 1); else v = Math.max(v, .9 * reach / Math.max(.5, far)); }
    out[i] = Math.min(1, v);
  }
  return out;
}

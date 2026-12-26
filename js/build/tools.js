// What each tool does to the sand.
import { N, TALL, GROUND, DRIP, at, inside, grip } from './sand.js';
import { part, bucket, brush, cells } from './shapes.js';
import { formCells, pieceCells, mirrored, setDown, paint, thick } from './craft.js';
const around = (o, x, y) => brush(o.size, o.k).map(([u, v]) => [x + u, y + v]).filter(([a, b]) => inside(a, b, 0));

// Put a grain down, or if there is one already, turn it into the sand in hand. So a stroke always shows.
function lay(s, o, x, y, z, pack) {
  if (s.put(x, y, z, o.mat, o.coarse, o.wet, pack)) return 1; if (!inside(x, y, z) || z < 0) return 0; const i = at(x, y, z); if (s.mat[i] === o.mat && s.coarse[i] === o.coarse && Math.abs(s.wet[i] - o.wet) < .1) return 0;
  s.firm[i] = 0; s.mat[i] = o.mat; s.coarse[i] = o.coarse; s.wet[i] = o.wet; s.crack[i] = 0; s.quiet = 0; return 1;
}
const plain = (o, c) => o.tool === 'shape' ? formCells(o, c) : o.tool === 'piece' ? pieceCells(o, c) : o.tool === 'bucket' ? cells(bucket(o.bucket, o.size), 0, o.rot, c.x, c.y, c.z) : cells(part(o.stencil, o.size, o.standing), o.turn, o.rot, c.x, c.y, c.z);
export const outline = (o, c) => mirrored(o, plain(o, c));
function press(s, o, c) { let n = 0; for (const [x, y, z] of outline(o, c)) n += lay(s, o, x, y, z, o.wet < .12 ? 0 : o.tool === 'shape' ? 2 : 1); return n; }

export const TOOLS = {
  // One layer, two cells thick, or one when you are close. With nothing underneath, it drops.
  sand(s, o, { x, y, z }) { let n = 0; for (const [a, b] of around(o, x, y)) for (let w = 0; w < thick(o); w++) n += lay(s, o, a, b, z + w, 0); return n; },
  bucket: press, stencil: press, shape: press,
  piece: (s, o, c) => setDown(s, o, outline(o, c)), paint: (s, o, { hit }) => paint(s, o, hit),
  // A steady run of wet sand from the hand. It builds a spire, runs down the sides, and spreads at the foot.
  drip(s, o, { x, y }) {
    let n = 0; for (let k = 0; k < Math.max(1, [5, 9, 15][o.size - 1] / (o.k || 1)); k++) {
      const q = s.random() * 6.283, d = s.random() ** 1.6 * [1.3, 2, 3][o.size - 1] / (o.k || 1); let a = Math.round(x + Math.cos(q) * d), b = Math.round(y + Math.sin(q) * d); if (!inside(a, b, 0)) continue; const steep = 2.6 + s.random() * 5;
      for (let i = 0; i < 26; i++) { let best = null, low = s.top(a, b) - steep; for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (inside(a + u, b + v, 0)) { const t = s.top(a + u, b + v); if (t < low || t === low && s.random() < .5) { low = t; best = [u, v]; } } if (!best) break; a += best[0]; b += best[1]; }
      const z = s.top(a, b) + 1; if (z < TALL && s.put(a, b, z, o.mat, o.coarse, .8, DRIP)) n++;
    }
    return n;
  },
  // From the top down, to just under the water.
  shovel(s, o, { x, y }) { let n = 0; for (const [a, b] of around(o, x, y)) for (let k = 0; k < thick(o); k++) { const z = s.top(a, b); if (z >= Math.floor(s.table) - 2 && s.take(a, b, z)) n++; } return n; },
  // From the side: scoops out a ball where you touch. Loose sand crumbles around the cut.
  knife(s, o, { hit }) {
    if (!hit) return 0; const r = Math.max(.5, [1.3, 2.3, 3.6][o.size - 1] / (o.k || 1)), m = Math.ceil(r), i = at(hit.x, hit.y, hit.z), loose = grip(s.wet[i], s.coarse[i], s.pack[i]) < .35; let n = 0;
    for (let u = -m; u <= m; u++) for (let v = -m; v <= m; v++) for (let w = -m; w <= m; w++) { const d = Math.hypot(u, v, w), z = hit.z + w; if (z < s.table - 1 || z < GROUND - 3) continue; if (d <= r || loose && d <= r + 1.6 && s.random() < .4) if (s.take(hit.x + u, hit.y + v, z)) n++; }
    return n;
  },
  // Presses down: bumps are squashed flat, the sand packs harder, and a thin roof over a hole breaks.
  pat(s, o, { x, y }) {
    const spot = around(o, x, y), tops = spot.map(([a, b]) => s.top(a, b)), high = Math.max(...tops), on = tops.filter(t => t > high - 7), mean = on.reduce((a, b) => a + b, 0) / on.length; let n = 0;
    spot.forEach(([a, b], k) => {
      let t = tops[k]; if (t < high - 7 || t < 0) return;
      let thick = 0; while (t - thick >= 0 && s.mat[at(a, b, t - thick)]) thick++; if (t - thick >= GROUND - 1 && thick <= 7) { for (let w = 0; w < thick; w++) { s.firm[at(a, b, t - w)] = 0; s.crack[at(a, b, t - w)] = 0; s.pack[at(a, b, t - w)] = 0; s.wet[at(a, b, t - w)] = Math.min(s.wet[at(a, b, t - w)], .1); } n++; return; } // caves in
      if (t >= GROUND && (t > mean + .3 || s.pack[at(a, b, t)] !== 2)) { const i = at(a, b, t); s.mat[i] = 0; t--; n++; } for (let z = t; z > t - 5 && z >= 0; z--) { const i = at(a, b, z); if (s.mat[i] && s.pack[i] !== 2) { s.pack[i] = s.pack[i] === DRIP ? 1 : s.pack[i] + 1; s.crack[i] = 0; n++; } }
    });
    if (n) s.quiet = 0; return n;
  },
  water(s, o, { x, y }) { for (const [a, b] of around(o, x, y)) s.pour(a, b, .4); return 1; },
};
const COLOUR = ['', 'Yellow', 'White', 'Red', 'Black', 'Beach'], WET = ['Dry', 'Quarter wet', 'Half wet', 'Three-quarters wet', 'Soaked'];
export const wetName = w => WET[Math.round(w * 4)];
export function describe(s, { x, y, z }) {
  const i = at(x, y, z), pack = s.pack[i]; s.weigh();
  return { title: `${COLOUR[s.mat[i]]} sand`, rows: [['Wetness', wetName(s.wet[i]), 'water'], ['Grain', s.coarse[i] ? 'Coarse' : 'Fine', 'fine'], ['Packed', pack === DRIP ? 'Dripped' : ['Loose', 'Firm', 'Hard'][pack], 'pat'], ['Layer', z >= GROUND ? `${(z - GROUND >> 1) + 1}` : 'Beach', 'layers'], ['Carries the weight of', `${Math.ceil(s.load[i] / 2)} ${Math.ceil(s.load[i] / 2) === 1 ? 'layer' : 'layers'}`, 'weight'], ['State', s.crack[i] > 0 ? 'Cracking' : 'Holding', 'done']] };
}

// What each tool does to the sand. `turn` maps the way the player is looking onto the plot.
import { N, TALL, GROUND, DRIP, LOCAL, at, inside, grip } from './sand.js';
import { shape, bucket, brush } from './stencils.js';
export const turn = (rot, u, v) => rot === 0 ? [u, v] : rot === 1 ? [v, -u] : rot === 2 ? [-u, -v] : [-v, u];
const around = (o, x, y) => brush(o.size).map(([u, v]) => [x + u, y + v]).filter(([a, b]) => inside(a, b, 0));

export const TOOLS = {
  // Lay one layer of grains at height z.
  sand(s, o, { x, y, z }) { let n = 0; for (const [a, b] of around(o, x, y)) if (s.put(a, b, z, o.mat, o.coarse, o.wet)) n++; return n; },
  bucket(s, o, c) { return press(s, o, c, bucket(o.size), 1); },
  stencil(s, o, c) { return press(s, o, c, shape(o.stencil), 1); },
  // Wet sand dribbled from the hand. It lands a little off target and piles into spires.
  drip(s, o, { x, y }) {
    const j = () => { const r = s.random(); return r < .16 ? -1 : r > .84 ? 1 : 0; }, r = s.random(); let a = x + j(), b = y + j(); if (!inside(a, b, 0)) return 0;
for (let k = 0; k < 8; k++) { // it runs down the side of a spire that is too thin to take it
      const n = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([u, v]) => inside(a + u, b + v, 0) && s.top(a, b) - s.top(a + u, b + v) > 1.6 + r * 3.4); if (!n.length) break; const [u, v] = n[s.random() * n.length | 0]; a += u; b += v;
    }
    const z = s.top(a, b) + 1; return z < TALL && s.put(a, b, z, o.mat, o.coarse, .9, DRIP) ? 1 : 0;
  },
  // Take the top off, down to just under the water.
  shovel(s, o, { x, y }) { let n = 0; for (const [a, b] of around(o, x, y)) { const z = s.top(a, b); if (z >= Math.floor(s.table) - 1 && s.take(a, b, z)) n++; } return n; },
  // Shave off exactly the grain you touch. Loose sand crumbles around the cut.
  knife(s, o, { hit }) {
    if (!hit || hit.z < GROUND - 1) return 0; const { x, y, z } = hit, i = at(x, y, z), loose = grip(s.wet[i], s.coarse[i], s.pack[i]) < .35; let n = s.take(x, y, z) ? 1 : 0;
    if (loose) for (const [u, v, w] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) if (z + w >= GROUND && s.random() < .45 && s.take(x + u, y + v, z + w)) n++;
    return n;
  },
  pat(s, o, { x, y }) { let n = 0; for (const [a, b] of around(o, x, y)) { const t = s.top(a, b); for (let z = t; z > t - 4 && z >= GROUND - 1; z--) { const i = at(a, b, z); if (s.mat[i] && s.pack[i] !== 2) { s.pack[i] = s.pack[i] === DRIP ? 1 : s.pack[i] + 1; n++; } } } if (n) s.quiet = 0; return n; },
  water(s, o, { x, y }) { let n = 0; for (const [a, b] of around(o, x, y)) { const t = s.top(a, b); for (let z = t; z > t - 2 && z >= 0; z--) { const i = at(a, b, z); if (s.mat[i] && s.wet[i] < 1) { s.wet[i] = Math.min(1, s.wet[i] + (z === t ? .25 : .12)); n++; } } } if (n) s.quiet = 0; return n; },
};
export function cells(o, { x, y, z }) { // where a bucket or stencil will land, for the outline
  return (o.tool === 'bucket' ? bucket(o.size) : shape(o.stencil)).map(([u, v, w]) => { const [a, b] = turn(o.rot, u, v); return [x + a, y + b, z + w]; });
}
function press(s, o, c, list, pack) { let n = 0; for (const [u, v, w] of list) { const [a, b] = turn(o.rot, u, v); if (s.put(c.x + a, c.y + b, c.z + w, o.mat, o.coarse, o.wet, o.wet < .12 ? 0 : pack)) n++; } return n; }

const COLOUR = ['', 'Yellow', 'White', 'Red', 'Black', 'Beach'], WET = ['Dry', 'Quarter wet', 'Half wet', 'Three-quarters wet', 'Soaked'];
export const wetName = w => WET[Math.round(w * 4)];
export function describe(s, { x, y, z }) {
  const i = at(x, y, z), pack = s.pack[i]; s.weigh();
  return { title: `${COLOUR[s.mat[i]]} sand`, rows: [['Wetness', wetName(s.wet[i])], ['Grain', s.coarse[i] ? 'Coarse' : 'Fine'], ['Packed', pack === DRIP ? 'Dripped' : ['Loose', 'Firm', 'Hard'][pack]], ['Height', z >= GROUND ? `${z - GROUND + 1}` : 'In the beach'], ['Carrying', `${s.load[i]}`], ['State', s.crack[i] > 0 ? 'Cracking' : 'Holding']] };
}
export { N, LOCAL };

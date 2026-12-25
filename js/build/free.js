// The rules of the free plots. Nobody signs in to use them, so there is no telling whose castle is whose: once finished, it is left alone.
// On the Path someone always comes by half an hour after a castle is finished:
// a kid by day, a cat or a dog at night. Everything here follows from the time alone, so that every phone sees the very same visit.
import { W, PLOTS } from '../scene/layout.js';
export const STAYS = 30 * 6e4, CLEAR = 60 * 1000;   // how long a Path castle stands; when its heap is gone and the plot is free again
export const PACE = 62;                             // walking speed, in beach units a second
export const HITS = [[.15, 0, 0], [.6, -11, 6], [1.05, 11, -6], [1.5, -8, -11], [1.95, 9, 11], [2.4, 0, 0]]; // when and where the feet come down
export const FREE = { path: 1, wet: 1 };            // finished castles here belong to nobody and cannot be changed
export const isDry = zone => zone === 'powder' || zone === 'path';
export const half = zone => Math.floor(PLOTS.filter(p => p.zone === zone).length / 2); // from here on it is busy, and everybody has one castle there
export const due = (plot, d) => plot.zone === 'path' ? (d.f || d.t) + STAYS : Infinity;
export const kindFor = (night, at) => !night ? 'kid' : Math.floor(at / 1000) % 2 ? 'cat' : 'dog';
// Where the visitor is, `s` seconds after reaching the castle. They come from the nearer end of the beach and carry on past.
export function visitor(plot, s) {
  const dir = plot.x < W / 2 ? 1 : -1, busy = 2.7; if (s > 0 && s < busy) return { x: plot.x, dir: Math.floor(s / .9) % 2 ? -dir : dir, stomp: s };
  const x = plot.x + dir * (s <= 0 ? s : s - busy) * PACE; return x < -70 || x > W + 70 ? null : { x, dir, stomp: 0 };
}
export const hitsBy = s => HITS.filter(h => h[0] <= s).length;
// The heap that is left, worked out in one go for the beach map.
export function trample(sand, n = HITS.length) { const s = sand.copy(); s.seed = 7; s.quiet = 0; for (let i = 0; i < n; i++) { stamp(s, i); for (let k = 0; k < 5; k++) s.step(); } for (let k = 0; k < 30; k++) s.step(); return s; }
export const stamp = (s, i) => s.stomp(s.mid + HITS[i][1], s.mid + HITS[i][2], 9);

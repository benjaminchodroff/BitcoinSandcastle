// The sea bed, and what is there this hour. No drawing in here: the server uses it too, to check finds.
// The bed is always the same. What lies on it, and who lives there, is dealt again every hour, the same for everyone, from the hour and the beach alone.
import { SEEN, LOST } from './species.js';
import { dice } from '../comb/strand.js';
export const METRE = 45, AIR = 600, DEALT = [.8, .172, .025, .003]; // units in a metre; seconds of air; the odds for each rarity, as on the beach
export const SEAS = {
  mamsha: { long: 5200, boat: 420, wreck: 3750, things: 30, animals: 26 }, // the Gulf: shallow and warm, with corals, seagrass, and an old dhow
  zonte: { long: 5800, boat: 420, trench: 4850, things: 34, animals: 28 }, // the Pacific: black rock and sea fans, then a drop into the dark
};
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// How far down the bed is at x.
export function bed(beach, x) {
  const w = Math.sin(x * .0021 + 1) * 46 + Math.sin(x * .0057) * 26 + Math.sin(x * .0171 + 2) * 9;
  if (beach === 'mamsha') return 470 + 210 * ease((x - 300) / 2600) + w * (.75 - .45 * ease(1 - Math.abs(x - 3750) / 500));
  return 480 + 260 * ease((x - 300) / 2200) + 1150 * ease((x - 3500) / 900) - 480 * ease((x - 5350) / 450) + w * 1.25;
}
export const place = beach => `${beach}-sea`; // how a dive is written in a list of finds
const POOL = ['can', 'bottle', 'silver', 'gold', 'pearl']; // from the beach, but down here too
const deal = (r, odds) => { let u = r(), i = 0; while (i < odds.length - 1 && (u -= odds[i]) > 0) i++; return i; };
const one = (r, list) => { let q = r() * list.reduce((a, [, n]) => a + n, 0); for (const [k, n] of list) if ((q -= n) <= 0) return k; return list[0][0]; };
const lives = (all, beach, rare) => Object.entries(all).filter(([, f]) => f.n && f.rare === rare && (!f.at || f.at === beach)).map(([k, f]) => [k, f.n]);
const EXTRA = { can: 0, bottle: 0, silver: 1, gold: 3, pearl: 3 };
const treasure = (beach, rare) => [...lives(LOST, beach, rare), ...POOL.filter(k => EXTRA[k] === rare && (k !== 'pearl' || beach === 'mamsha')).map(k => [k, 3])];
export function laySea(hour, beach) {
  const S = SEAS[beach], r = dice(hour * 2 + (beach === 'zonte' ? 1 : 0) + 500000003), out = []; for (let i = 0; i < 9; i++) r();
  const clear = (x, gap, list) => !list.some(o => Math.abs(o.x - x) < gap);
  for (let i = 0; i < S.things; i++) { const kind = one(r, treasure(beach, deal(r, DEALT))); let x, k = 0; do x = 160 + r() * (S.long - 320); while (k++ < 20 && !clear(x, 70, out)); out.push({ id: `s${i}`, kind, x, lies: true, a: (r() - .5) * .7 }); }
  // Three chests. Two are where it is dangerous, or by the wreck.
  const far = S.trench || S.wreck; [1100 + r() * 1400, far - 330 + r() * 90, far + 240 + r() * 90].forEach((x, i) => out.push({ id: `c${i}`, kind: one(r, treasure(beach, deal(r, [0, .6, .34, .06]))), x, lies: true, chest: true, a: 0 }));
  for (let i = 0; i < S.animals; i++) { const kind = one(r, lives(SEEN, beach, deal(r, DEALT))), f = SEEN[kind]; out.push({ id: `a${i}`, kind, x: 260 + (i + r()) / S.animals * (S.long - 520), at: f.deep[0] + r() * (f.deep[1] - f.deep[0]), roam: 90 + r() * 160, go: r() * 6.28 }); }
  out.push({ id: 't0', kind: 'freed', x: 1500 + r() * 1500, caught: true }); if (beach === 'zonte') out.push({ id: 'q0', kind: 'squid', x: S.trench, squid: true });
  return out;
}

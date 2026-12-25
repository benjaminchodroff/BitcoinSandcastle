// Where things lay in the first version of diving, on 25 December 2026. Frozen: never change it.
// A phone may still hold finds from then, to be added when its owner signs in, and the server checks them against this.
import { dice } from '../comb/strand.js';
const DEALT = [.8, .172, .025, .003], SEAS = { mamsha: { long: 5200, wreck: 3750, things: 30, animals: 26 }, zonte: { long: 5800, trench: 4850, things: 34, animals: 28 } };
const table = s => Object.fromEntries(s.split(', ').map(l => { const [k, rare, n, at] = l.split(' '); return [k, { rare: +rare, n: +n, at }]; }));
const SEEN = table('sergeant 0 10, parrotfish 0 9, yellowbar 0 9 mamsha, hamour 0 7 mamsha, clownfish 1 5 mamsha, cuttlefish 1 4 mamsha, seasnake 2 3 mamsha, dugong 2 2 mamsha, hawksbill 1 3 mamsha, octopus 1 4, stingray 1 4, seahorse 2 3, kingangel 0 9 zonte, puffer 0 7 zonte, moorish 1 5 zonte, moray 1 4 zonte, ridley 1 3 zonte, eagleray 2 3 zonte, hammerhead 2 2 zonte, whaleshark 3 3, manta 3 3 zonte');
const LOST = table('oyster 0 10, mask 0 5, sinker 0 6, net 0 6, jar 1 5, lantern 1 4, noseclip 2 3 mamsha, jade 2 3 zonte, compass 2 2, goldbar 3 3');
const POOL = ['can', 'bottle', 'silver', 'gold', 'pearl'];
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
  for (let i = 0; i < S.animals; i++) { const kind = one(r, lives(SEEN, beach, deal(r, DEALT))); out.push({ id: `a${i}`, kind, x: 260 + (i + r()) / S.animals * (S.long - 520), at: r(), roam: 90 + r() * 160, go: r() * 6.28 }); }
  out.push({ id: 't0', kind: 'freed', x: 1500 + r() * 1500, caught: true }); if (beach === 'zonte') out.push({ id: 'q0', kind: 'squid', x: S.trench, squid: true });
  return out;
}

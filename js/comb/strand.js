// The stretch of beach you walk along, and what lies on it. No drawing in here.
// It is laid out again every hour, the same for everyone, from the hour and the beach alone.
// Do not change how the dice are rolled lightly: two players with different versions would then see different things.
import { FINDS, ODDS } from './finds.js';
export const LONG = 6000, DEEP = 720, EDGE = 70; // size in steps of sand; where the water's edge is
export const ON_TOP = 84, BELOW = 34, FRESH = 36e5, REACH = 34, HEARS = 150;
export function dice(seed) { let s = (seed * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const hourOf = t => Math.floor(t / FRESH);
export function layOut(hour, beach) {
  const r = dice(hour * 2 + (beach === 'zonte' ? 1 : 0) + 7), out = []; for (let i = 0; i < 9; i++) r();
  const pick = buried => { let u = r(), rare = 0; while (rare < ODDS.length - 1 && (u -= ODDS[rare]) > 0) rare++; const l = Object.entries(FINDS).filter(([, f]) => !!f.buried === buried && f.rare === rare && f.n && !f.under && (!f.at || f.at === beach)); let q = r() * l.reduce((a, [, f]) => a + f.n, 0); for (const [k, f] of l) if ((q -= f.n) <= 0) return k; return l[0][0]; };
  const put = (n, buried) => { for (let i = 0; i < n; i++) { const kind = pick(buried), f = FINDS[kind]; let x, y, k = 0; do { x = 60 + r() * (LONG - 120); y = f.wet && r() < .75 ? 118 + r() * 95 : 120 + r() * (DEEP - 160); } while (k++ < 20 && out.some(o => Math.hypot(o.x - x, o.y - y) < 42)); out.push({ id: `${buried ? 'b' : 's'}${i}`, kind, x, y, a: r() * 6.283, buried }); } };
  put(ON_TOP, false); put(BELOW, true); return out;
}
// How loud the detector is, 0 to 1, for a coil at x, y. It hears metal, not sats or shells apart.
export function signal(items, x, y) { let best = 0, item = null; for (const o of items) if (o.buried) { const v = 1 - Math.hypot(o.x - x, o.y - y) / HEARS; if (v > best) { best = v; item = o; } } return { level: best, item }; }
export const dug = (items, x, y) => { const { level, item } = signal(items, x, y); return item && level > 1 - REACH / HEARS ? item : null; };

// The waves work on every castle they reach, whether or not anybody has it open. On the beach map the same sand runs as in Play, a few castles at a time.
// What was built is never written over from here: the worn castle is kept beside it, so that it goes on from there next time.
import { Sand } from './sand.js';
import { SLOPE } from './grid.js';
import { isDry } from './free.js';
import { wavesFrom } from './flood.js';
import { shoreAt } from '../scene/layout.js';
import { tide } from '../world.js';
export const wadeAt = (shore, p) => (shore - p.y + p.h / 2) / p.h; // where the water's edge crosses a plot on the beach map: 0 its back corner, 1 its front
export const seaAt = u => u < -.8 ? null : Math.min(12, (u - .5) * SLOPE);
export const REACH = -6, MOST = 400, NAP = 3000; // the lowest water whose waves still touch a castle; the most ticks that make up for time away; how long without a tick counts as away
// The waves a castle missed between two moments. Up to MOST ticks do the work of all of them, each at the height the sea had then.
export function owe(p, a, b) {
  if (isDry(p.zone)) return null; a = Math.max(a, b - 36 * 36e5); const each = Math.max(1000, (b - a) / 300), times = []; let ms = 0; for (let t = a; t < b; t += each) { const sea = seaAt(wadeAt(shoreAt(tide(t)), p)); if (sea !== null && sea > REACH) { times.push(t); ms += Math.min(each, b - t); } }
  const all = Math.floor(ms / 100), n = Math.min(MOST, all); return n ? { p, times, n, all: n, rush: all / n, now: 0 } : null;
}
export const upTo = d => d.times[Math.min(d.times.length - 1, Math.floor((1 - d.n / d.all) * d.times.length))]; // the moment it has got to
export function pay(sand, d) { // one tick of it
  const { now, sea } = sand; sand.now = d.now; sand.sea = seaAt(wadeAt(shoreAt(tide(upTo(d))), d.p)); sand.rush = d.rush; const moved = sand.step(100); d.now = sand.now; d.n--; Object.assign(sand, { now, sea, rush: 1 }); return moved;
}
const key = p => `worn:${p.zone}:${p.n}`, mark = d => `${d.t}:${d.s.length}:${d.s.slice(2, 40)}`;
export class Wear {
  constructor(store, clock = () => Date.now()) { this.store = store; this.clock = clock; this.map = new Map(); this.list = []; this.looked = -1e9; this.turn = 0; }
  // The worn castle on a plot, if its waves have started on the one that stands there now.
  of(p, d = this.store.peek(p)) { const w = this.map.get(p); return w && d?.s && w.mark === mark(d) ? w : null; }
  begin(p, d) {
    const now = this.clock(), w = { mark: mark(d), at: wavesFrom(p, d), v: 0, due: 0, debt: null, plot: p }; let kept = null; try { kept = JSON.parse(localStorage.getItem(key(p))); } catch { /* private */ }
    try { if (kept?.mark === w.mark) { w.sand = Sand.load(kept.s, p.zone); w.at = kept.at; } else w.sand = Sand.load(d.s, p.zone); } catch { return null; }
    w.sand.seed = (p.n * 7919 + Math.floor(d.t / 1000)) % 2147483646 + 1; // each crumbles in its own way
    w.debt = owe(p, w.at, now); w.at = now; this.map.set(p, w); return w;
  }
  // Called for every picture of the beach. Returns true when a castle looks different.
  tick(S, dt, spare = 5) {
    const now = this.clock(), start = performance.now(); if (now - this.looked > 2000 || now < this.looked) {
      this.looked = now; this.list = this.store.standing(now).filter(g => !isDry(g.plot.zone)).map(g => g.plot); for (const p of [...this.map.keys()]) if (!this.list.includes(p)) { this.map.delete(p); try { localStorage.removeItem(key(p)); } catch { /* private */ } }
    }
    let changed = false; const seen = p => p.x > S.cam - 60 && p.x < S.cam + S.vw + 60;
    for (const p of this.list) { const d = this.store.peek(p); if (d?.s && !this.of(p, d)) { this.begin(p, d); break; } } // opening one takes a moment, so one at a time
    const work = this.list.map(p => this.of(p)).filter(Boolean); for (const w of work) { if (now < wavesFrom(w.plot, this.store.peek(w.plot) || { t: 0 })) { w.sea = null; w.debt = null; w.due = 0; w.at = now; continue; } const sea = seaAt(wadeAt(S.shore, w.plot)); w.sea = sea !== null && sea > REACH ? sea : null; if (now - w.at > NAP) { w.debt = owe(w.plot, w.debt ? upTo(w.debt) : w.at, now); w.due = 0; } w.due = w.sea === null ? 0 : Math.min(60, w.due + dt * 10); w.at = now; } // the phone slept, or something else was open
    const order = work.sort((a, b) => seen(b.plot) - seen(a.plot)); for (let n = 0, idle = 0; n < 60 && idle < order.length; n++) {
      const w = order[(this.turn = (this.turn + 1) % order.length)], d = w.debt; if (!d && w.due < 1) { idle++; continue; } idle = 0; w.sand.face = 0; if (d) { if (pay(w.sand, d)) w.moved = true; if (!d.n) w.debt = null; } else { const n = w.due > 3 ? Math.floor(w.due) : 1; w.due -= n; w.sand.sea = w.sea; w.sand.rush = n; if (w.sand.step(100)) w.moved = true; w.sand.rush = 1; } // a slow phone takes fewer, stronger ticks, and keeps up
      if (performance.now() - start > (d ? spare * 2 : spare)) break;
    }
    for (const w of work) { if (w.moved && now - (w.shown || 0) > 1500) { w.shown = now; w.moved = false; w.v++; w.unsaved = true; changed = true; } if (w.unsaved && now - (w.savedAt || now - 9e4) > 15000) { this.keep(w); break; } } return changed;
  }
  keep(w) { w.unsaved = false; w.savedAt = this.clock(); try { localStorage.setItem(key(w.plot), JSON.stringify({ mark: w.mark, s: w.sand.save(), at: w.debt ? upTo(w.debt) : w.at })); } catch { /* full: it will be made up for next time */ } }
  // A castle that cannot be saved, because it is finished or somebody else's, was open and has worn down there.
  back(p, sand, debt = null) { const d = this.store.peek(p); if (!d?.s || isDry(p.zone)) return; const w = this.of(p, d) || { mark: mark(d), v: 0, plot: p }; Object.assign(w, { sand, at: this.clock(), due: 0, debt }); w.v++; this.map.set(p, w); this.keep(w); }
}

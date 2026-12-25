// The waves work on every castle they reach, whether or not anybody has it open. On the beach map the same sand runs as in Play, a few castles at a time.
// What was built is never written over from here: the worn castle is kept beside it, so that it goes on from there next time.
import { Sand } from './sand.js';
import { SLOPE } from './grid.js';
import { isDry } from './free.js';
import { shoreAt } from '../scene/layout.js';
import { tide } from '../world.js';
export const wadeAt = (shore, p) => (shore - p.y + p.h / 2) / p.h; // where the water's edge crosses a plot on the beach map: 0 its back corner, 1 its front
export const seaAt = u => u < -.8 ? null : Math.min(12, (u - .5) * SLOPE);
export const REACH = -6, MOST = 900; // the lowest water whose waves still touch a castle; the most ticks of waves made up for after time away, a minute and a half
// How long the waves could reach a plot between two moments, in seconds, and how high they came.
export function soaked(p, a, b) { let secs = 0, high = -99; if (isDry(p.zone)) return { secs, high }; for (let t = Math.max(a, b - 36 * 36e5); t < b; t += 6e5) { const sea = seaAt(wadeAt(shoreAt(tide(t)), p)); if (sea !== null && sea > REACH) { secs += Math.min(6e5, b - t) / 1000; high = Math.max(high, sea); } } return { secs, high }; }
const key = p => `worn:${p.zone}:${p.n}`, mark = d => `${d.t}:${d.s.length}:${d.s.slice(2, 40)}`;
export class Wear {
  constructor(store, clock = () => Date.now()) { this.store = store; this.clock = clock; this.map = new Map(); this.list = []; this.looked = -1e9; this.turn = 0; }
  // The worn castle on a plot, if its waves have started on the one that stands there now.
  of(p, d = this.store.peek(p)) { const w = this.map.get(p); return w && d?.s && w.mark === mark(d) ? w : null; }
  begin(p, d) {
    const now = this.clock(), w = { mark: mark(d), at: d.t, v: 0, due: 0, owed: 0, high: -99, plot: p }; let kept = null; try { kept = JSON.parse(localStorage.getItem(key(p))); } catch { /* private */ }
    try { if (kept?.mark === w.mark) { w.sand = Sand.load(kept.s, p.zone); w.at = kept.at; } else w.sand = Sand.load(d.s, p.zone); } catch { return null; }
    w.sand.seed = (p.n * 7919 + Math.floor(d.t / 1000)) % 2147483646 + 1; // each crumbles in its own way
    const s = soaked(p, w.at, now); w.owed = Math.min(MOST, Math.round(s.secs * 10)); w.high = s.high; w.at = now; this.map.set(p, w); return w;
  }
  // Called for every picture of the beach. Returns true when a castle looks different.
  tick(S, dt, spare = 5) {
    const now = this.clock(), start = performance.now(); if (now - this.looked > 2000 || now < this.looked) {
      this.looked = now; this.list = this.store.standing(now).filter(g => !isDry(g.plot.zone)).map(g => g.plot); for (const p of [...this.map.keys()]) if (!this.list.includes(p)) { this.map.delete(p); try { localStorage.removeItem(key(p)); } catch { /* private */ } }
    }
    let changed = false; const seen = p => p.x > S.cam - 60 && p.x < S.cam + S.vw + 60;
    for (const p of this.list) { const d = this.store.peek(p); if (d?.s && !this.of(p, d)) { this.begin(p, d); break; } } // opening one takes a moment, so one at a time
    const work = this.list.map(p => this.of(p)).filter(Boolean); for (const w of work) { const sea = seaAt(wadeAt(S.shore, w.plot)); w.sea = sea !== null && sea > REACH ? sea : null; w.due = w.sea === null ? 0 : Math.min(3, w.due + dt * 10); w.at = now; }
    const order = work.sort((a, b) => seen(b.plot) - seen(a.plot)); for (let n = 0, idle = 0; n < 60 && idle < order.length; n++) {
      const w = order[(this.turn = (this.turn + 1) % order.length)], owed = w.owed > 0; if (!owed && w.due < 1) { idle++; continue; } idle = 0; w.sand.face = 0; w.sand.sea = owed ? Math.max(w.high, w.sea ?? -99) : w.sea; if (owed) w.owed--; else w.due--; if (w.sand.step(100)) w.moved = true; if (performance.now() - start > spare) break;
    }
    for (const w of work) { if (w.moved && now - (w.shown || 0) > 1500) { w.shown = now; w.moved = false; w.v++; w.unsaved = true; changed = true; } if (w.unsaved && now - (w.savedAt || now - 9e4) > 15000) { this.keep(w); break; } } return changed;
  }
  keep(w) { w.unsaved = false; w.savedAt = this.clock(); try { localStorage.setItem(key(w.plot), JSON.stringify({ mark: w.mark, s: w.sand.save(), at: w.at })); } catch { /* full: it will be made up for next time */ } }
  // A castle that cannot be saved, because it is finished or somebody else's, was open and has worn down there.
  back(p, sand) { const d = this.store.peek(p); if (!d?.s || isDry(p.zone)) return; const w = this.of(p, d) || { mark: mark(d), v: 0, plot: p, high: -99 }; Object.assign(w, { sand, at: this.clock(), due: 0, owed: 0 }); w.v++; this.map.set(p, w); this.keep(w); }
}

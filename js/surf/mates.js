// The others on the wave. Each is a ride of its own here, that goes on by itself between two messages, so that nobody stutters.
import { Ride, pack, unpack, sea, SAID } from './ride.js';
export const OFTEN = .3, ALONE = 4, LOST = 6; // seconds between messages with company, and without; how long somebody may be silent
export class Mate {
  constructor(i, beach) { this.i = i; this.r = new Ride(beach); this.hold = false; this.hi = null; this.wave = 0; this.age = 0; this.dx = this.dy = 0; this.fell = 0; this.fresh = true; }
  take(v, s) {
    const r = this.r, d = r.d + this.dx, h = r.h + this.dy, was = r.over, w = sea(s); r.n = w.n; r.t = w.t; const m = unpack(r, v); this.hold = m.hold; if (this.hi !== null && m.hi !== this.hi) this.wave = 2.2; this.hi = m.hi; this.age = 0;
    if (this.fresh || was && !r.over || Math.hypot(d - r.d, h - r.h) > 260) { this.dx = this.dy = 0; this.fresh = false; } else { this.dx = d - r.d; this.dy = h - r.h; } if (!r.over) this.fell = 0; // a jump is smoothed out
  }
  step(dt) { this.age += dt; this.wave = Math.max(0, this.wave - dt); const k = Math.exp(-dt * 7); this.dx *= k; this.dy *= k; if (this.r.over) { this.fell += dt; return null; } this.r.safe = 0; const news = this.r.step(dt, this.hold); if (this.r.over) { this.r.over = null; this.r.a = 0; return null; } return news; } // only they themselves can say that they fell
  get d() { return this.r.d + this.dx; } get h() { return Math.max(0, this.r.h + this.dy); } get gone() { return this.age > LOST; }
}
// Tells the server about us, and keeps the others.
export class Mates {
  constructor(shared) { this.shared = shared; this.all = new Map(); this.me = -1; this.full = false; shared.onsurf = m => this.take(m); shared.hear((p, why) => { if (this.beach && (why === 'all' || why === 'first')) this.join(this.beach); }); }
  now() { return (this.shared.clock() + this.shared.off) / 1000; } // the server's clock, so that everybody has the same wave
  join(beach) { this.beach = beach; this.me = -1; this.full = false; this.all.clear(); this.since = 9; this.shared.surf({ do: 'in', beach }); }
  leave() { if (this.beach) this.shared.surf({ do: 'out' }); this.beach = null; this.me = -1; this.all.clear(); }
  take(m) {
    if (!this.beach) return; if (m.full) { this.full = true; return; } if (Array.isArray(m.v)) { if (m.v.length !== SAID || m.i === this.me) return; let q = this.all.get(m.i); if (!q) this.all.set(m.i, q = new Mate(m.i, this.beach)); q.take(m.v, this.now()); return; }
    if (m.at === this.beach) { this.me = m.you; this.since = 9; this.onseat?.(); } if (m.left !== undefined) this.all.delete(m.left); if (m.came !== undefined) this.since = 9;
  }
  step(dt, ride, hold, hi) {
    for (const [i, q] of this.all) if (q.gone) this.all.delete(i); if (this.me < 0) return; this.since += dt; const key = `${hold}${!!ride.air}${!!ride.over}${hi}`; if (this.since < (this.all.size ? OFTEN : ALONE) && !(this.all.size && key !== this.key && this.since > .05)) return; this.since = 0; this.key = key; this.shared.surf({ v: pack(ride, hold, hi) });
  }
}

// Turning from one beach to the other. The outgoing beach runs on to full dark, the sign spins,
// then the new beach runs from before its dawn up to the real time. So there is never a jump in the light.
import { BEACHES, sun, nextSun, DAY } from './world.js';
import { clamp, smooth } from './scene/palette.js';
const DARK = -13;
export const REAL = 32000, PEEK = 9000, QUICK = 4000; // how long it takes, in ms
export class Handover {
  constructor(id) { this.snap(id); }
  snap(id) { this.id = this.from = this.to = id; this.k = id === 'zonte' ? 1 : 0; this.p = 1; this.spin = 0; }
  get busy() { return this.p < 1; }
  start(to, t, ms) {
    this.from = this.id; this.to = to; this.ms = ms; this.t0 = t;
    const a = BEACHES[this.from], b = BEACHES[to];
    this.outDark = sun(a, t).alt > DARK ? nextSun(a, t, -1, DARK) : t; this.inLit = sun(b, t).alt > DARK;
    this.inDark = this.inLit ? nextSun(b, t - DAY, 1, DARK) : t;
    this.p = this.outDark === t ? .3 : 0; // already night: go straight to the spin
  }
  // Returns the time each beach should show.
  update(dt, t) {
    if (!this.busy) return { mamsha: t, zonte: t };
    this.p = Math.min(1, this.p + dt * 1000 / this.ms); if (!this.inLit && this.p > .62) this.p = 1;
    const out = smooth(this.p / .38), swap = smooth((this.p - .34) / .22), rise = smooth((this.p - .46) / .54), z = this.to === 'zonte';
    this.k = z ? swap : 1 - swap; this.spin = swap * Math.PI * 5; if (swap >= .5) this.id = this.to;
    const times = { [this.from]: this.t0 + (this.outDark - this.t0) * out, [this.to]: this.inDark + (t - this.inDark) * rise };
    if (this.p >= 1) this.snap(this.to); return times;
  }
}

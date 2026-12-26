// Riding a wave: the board, the wave and the curl that chases it. No drawing in here, so that npm test can ride too.
// Distances are in units: a surfer is about 60 tall. d: how far ahead of the curl. h: how high up the face, from 0 at the bottom. a: the way the board points, up is positive.
export const SESSION = 60, FALLS = 3, BEACH = { mamsha: { tall: 135, fast: 176 }, zonte: { tall: 190, fast: 196 } }; // seconds of surfing; wipeouts until it is over; the waves of the Gulf are small, those of El Zonte are not
export const WAVE = 24, LULL = 4.4, FACE = 430, TUBE = 62, CAUGHT = -78, G = 430, SPIN = 8.6, OUT = .4, LEAN = .82, TURN = 3.7; // seconds on one wave, and between two; how far the good part reaches; where the tube is and where it is over; gravity; how fast a board spins; seconds outside the tube before you have made it out; how steep it steers, and how quickly
export const SET = 6, CYCLE = WAVE + LULL, SEATS = 10; // waves in a set: each bigger than the last, then it starts again; seconds from one wave to the next; most surfers on one beach
export const POINTS = { second: 10, tube: 40, air: 25, spin: 150, tap: 20 }; // tap: for a cloud or a boat
export const MOST = SESSION * 200, NAME = 16; // more points than this cannot be; the longest name on the board
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
// The same wave for everybody: which one of the set, and how far along it is, from the time alone. s: seconds.
export const sea = s => ({ n: Math.floor(s / CYCLE) % SET + 1, t: s % CYCLE });
export class Ride {
  constructor(beach, n = 1, t = LULL) { this.beach = BEACH[beach]; this.n = n; this.t = t; this.up = 0; this.score = 0; this.spins = 0; this.tubed = 0; this.x = 0; this.d = 230; this.h = this.beach.tall * .75; this.v = 250; this.a = -.5; this.air = null; this.over = null; this.size = 1; this.safe = 3; this.tube = 0; this.best = 0; }
  get curl() { return this.beach.fast + (this.n - 1) * 9; } // how fast it breaks along: a little faster with every wave
  get lull() { return this.t > WAVE; }
  tall(d) { return this.beach.tall * (1 + (this.n - 1) * .05) * this.size * (1 - .72 * smooth((d - FACE) / 420)); } // the height of the wave at d
  // One step. hold: is the finger down? Answers with what happened: air, land, tube, wave, fall.
  step(dt, hold) {
    if (this.over) return null; this.t += dt; this.up += dt; this.safe = Math.max(0, this.safe - dt); this.score += POINTS.second * dt; let news = null;
    if (this.t > CYCLE) { this.t -= CYCLE; this.n = this.n % SET + 1; this.safe = 2.6; news = 'wave'; } const q = this.t - WAVE; this.size = q > 0 ? 1 - .72 * smooth(q / (LULL / 2)) : .28 + .72 * smooth(this.t / (LULL / 2));
    const tall = this.tall(this.d); if (this.air) {
      const A = this.air; A.t += dt; A.vy -= G * dt; this.h += A.vy * dt; this.x += A.vx * dt; this.d += (A.vx - this.curl) * dt; if (hold) A.turn += SPIN * dt; else { const to = Math.round(A.turn / 6.2832) * 6.2832; A.turn += clamp(to - A.turn, -4.5 * dt, 4.5 * dt); } A.high = Math.max(A.high, this.h - tall);
      if (this.h <= tall && A.vy < 0) { const n = Math.round(A.turn / 6.2832), off = Math.abs(A.turn - n * 6.2832); this.air = null; this.h = Math.min(tall, Math.max(0, this.h)); if (off > 1.3) return this.fall('spin'); this.spins += n; const won = Math.round(POINTS.air * (A.high > 20) + POINTS.spin * n * (n + 1) / 2); this.score += won; this.won = won; this.a = -.75; this.v = Math.max(170, Math.hypot(A.vx, A.vy) * .82 + 25 * n); return 'land'; }
      return this.d < CAUGHT ? this.fall('curl') : null;
    }
    const want = hold ? -LEAN : LEAN; this.a += clamp(want - this.a, -TURN * dt, TURN * dt); const steep = tall / this.beach.tall, near = Math.exp(-Math.max(0, this.d) / 260);
    this.v += ((this.h < 6 && this.a < 0 ? 0 : -Math.sin(this.a) * 430 * steep) + (this.h < 6 ? 30 : (95 + 130 * near) * this.size) - this.v * this.v * .00115 - (this.d > FACE ? (this.d - FACE) * .5 : 0) - (this.h < 6 ? Math.max(0, this.v - 80) * 1.5 : 0)) * dt; this.v = clamp(this.v, this.lull ? 200 : 60, 520);
    const vx = this.v * Math.cos(this.a), vy = this.v * Math.sin(this.a); this.x += vx * dt; this.d += (vx - this.curl * (.5 + .5 * this.size)) * dt; this.h += vy * dt;
    if (this.h < 0) { this.h = 0; if (this.a < 0) this.a += (0 - this.a) * Math.min(1, dt * 7); }
    if (this.h > tall) { if (vy > 105 && !this.lull && this.d > -20) { this.air = { vx: Math.max(vx, this.curl * .92), vy: vy * 1.2, t: 0, turn: 0, high: 0 }; return news || 'air'; } this.h = tall; if (this.a > 0) { this.a = Math.min(this.a, .1); this.v *= 1 - .9 * dt; } }
    if (this.lull && this.d < 200) this.d += (200 - this.d) * Math.min(1, dt * 1.4); if (this.safe) this.d = Math.max(this.d, 40);
    const inside = this.d < TUBE && this.h < tall * .78 && !this.lull && this.size > .8; if (inside) { if (!this.tube) news ||= 'tube'; this.tube += dt; this.out = 0; this.score += POINTS.tube * dt; } else if (this.tube && (this.out += dt) > OUT) { this.tubed += this.tube; this.tube = 0; } // the time counts once you are out again, still standing
    return this.d < CAUGHT ? this.fall('curl') : news;
  }
  // Keep in step with the shared sea. Small differences are made up slowly, so that nothing jumps.
  sync(s) { const w = sea(s); let off = (w.n - this.n) * CYCLE + w.t - this.t; const all = SET * CYCLE; off -= Math.round(off / all) * all; if (Math.abs(off) > .6) { this.n = w.n; this.t = w.t; this.safe = Math.max(this.safe, 1.5); } else this.t += off * .04; }
  fall(why) { this.over = why; return 'fall'; }
}
// What others need to know to draw a surfer, as whole numbers.
export const SAID = 14;
export function pack(r, hold, hi = 0) { const A = r.air; return [r.d, r.h, r.v, r.a * 100, hold ? 1 : 0, r.score, A ? 1 : 0, A ? A.vx : 0, A ? A.vy : 0, A ? A.turn * 100 : 0, A ? A.high : 0, r.over ? 1 : 0, r.spins, hi].map(Math.round); }
export function unpack(r, v) { r.d = v[0]; r.h = v[1]; r.v = v[2]; r.a = v[3] / 100; r.score = v[5]; r.air = v[6] ? { vx: v[7], vy: v[8], t: 0, turn: v[9] / 100, high: v[10] } : null; r.over = v[11] ? 'curl' : null; r.spins = v[12]; return { hold: !!v[4], hi: v[13] }; }

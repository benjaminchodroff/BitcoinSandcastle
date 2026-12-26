// A minute of surfing as it can be sent: when it began, and what the finger did at which step. The ride itself always goes through here,
// so the server can ride it again from the same tape and count the points itself. Whole numbers only, so that nothing is lost on the way.
import { Ride, sea, SESSION, FALLS, POINTS } from './ride.js';
export const STEP = 1 / 120, BACK = 1.9, TAPS = 60, TAP_GAP = 30, EVENTS = 4000; // seconds of one step; until the next try after a fall; bonus taps that count in a minute, and steps between two; the longest tape
const UP = 0, DOWN = 1, TAP = 2, NUDGE = 3, JUMP = 4, SEAT = 5; // what can happen
const START = [190, 300], ASIDE = 110, EARLY = 5000, LATE = 10 * 6e4, SLACK = 3000; // where a ride may begin; how far a seat moves it; milliseconds: a start before the server heard of it, the longest a minute may take on a slow phone, and clocks that differ
export class Tape {
  constructor(beach) { this.beach = beach; this.rides = []; this.taps = 0; this.seated = false; }
  // at: the time of the shared sea, in milliseconds. d: how far ahead of the curl.
  begin(at, d) { this.at = Math.round(at); const w = sea(this.at / 1000), so = this.ride?.score || 0; this.ride = new Ride(this.beach, w.n, w.t); this.ride.score = so; /* a fall costs time, not points */ this.ride.d = Math.round(d); this.k = 0; this.last = 0; this.down = false; this.tapped = -TAP_GAP; this.moved = 0; this.now = { at: this.at, d: this.ride.d, k: 0, ev: [] }; this.rides.push(this.now); return this.ride; }
  note(what, v = 0) { this.now.ev.push(this.k - this.last, what, v); this.last = this.k; }
  get time() { return this.at + this.k * 1000 * STEP + this.moved; } // of the sea, as this ride has it
  step(hold) { if (hold !== this.down) { this.down = hold; this.note(hold ? DOWN : UP); } this.now.k = ++this.k; return this.ride.step(STEP, hold); }
  // A cloud or a boat. False if it does not count.
  tap() { if (this.ride.over || this.taps >= TAPS || this.k - this.tapped < TAP_GAP) return false; this.taps++; this.tapped = this.k; this.ride.score += POINTS.tap; this.note(TAP); return true; }
  // Given a place in the line-up: side by side, not on top of each other.
  seat(v) { if (this.seated || this.ride.over || this.rides.length > 1 || this.ride.up > 3) return; this.seated = true; this.ride.d += v; this.note(SEAT, v); }
  shift(ms) { this.moved += ms; this.ride.t += ms / 1000; }
  leap(ms) { this.moved += ms; const w = sea(this.time / 1000); this.ride.n = w.n; this.ride.t = w.t; this.ride.safe = Math.max(this.ride.safe, 1.5); }
  // Keep in step with the shared sea. Small differences are made up bit by bit, so that nothing jumps.
  sync(ms) { const off = Math.round(ms - this.time); if (this.ride.over || Math.abs(off) < 25) return; if (Math.abs(off) > 600) { this.leap(off); this.note(JUMP, off); } else if (this.k - (this.synced ?? -99) >= 12 || this.k < this.synced) { this.synced = this.k; const v = Math.round(off * .25); this.shift(v); this.note(NUDGE, v); } }
}
const whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
// Rides a tape again. from, to: when the server gave leave to start, and when the tape came in. Answers { score, up }, or null if it cannot have been so.
export function replay(beach, rides, from, to) {
  if (!Array.isArray(rides) || !rides.length || rides.length > FALLS || rides.some(r => !r || !Array.isArray(r.ev) || r.ev.length % 3 || !whole(r.k, 0, SESSION * 120 + 60)) || rides.reduce((a, r) => a + r.ev.length, 0) > EVENTS * 3) return null;
  const T = new Tape(beach); let secs = 0, free = from - EARLY, score = 0, up = 0, back = 0;
  for (const [i, r] of rides.entries()) {
    if (!whole(r.at, Math.ceil(free), to + SLACK) || !whole(r.d, ...START)) return null; secs += r.k * STEP + (i ? BACK : 0); if (secs > SESSION + .5) return null; const ride = T.begin(r.at, r.d); let j = 0, next = r.ev.length ? r.ev[0] : -1, hold = false, seen = 0;
    for (;;) {
      while (j < r.ev.length && next === T.k) {
        const what = r.ev[j + 1], v = r.ev[j + 2]; if (++seen > EVENTS) return null; if (what === UP || what === DOWN) hold = what === DOWN; else if (what === TAP) { if (!T.tap()) return null; } else if (what === SEAT) { if (T.seated || !whole(v, 0, ASIDE) || i || ride.up > 3) return null; T.seat(v); }
        else if (what === NUDGE || what === JUMP) { if (!Number.isInteger(v) || Math.abs(v) > (what === JUMP ? LATE : 150)) return null; if (v < 0 && (back -= v) > SLACK) return null; if (what === JUMP) T.leap(v); else T.shift(v); } else return null; // time can be put right, but not turned back
        j += 3; if (j < r.ev.length) { if (!whole(r.ev[j], 0, 1e5)) return null; next += r.ev[j]; }
      }
      if (T.k >= r.k) break; if (ride.over) return null; T.step(hold);
    }
    if (j < r.ev.length || i < rides.length - 1 && !ride.over || T.time > to + SLACK) return null; free = T.time + (BACK * 1000 - 500); score = Math.max(score, Math.round(ride.score)); up = Math.max(up, ride.up);
  }
  return to - rides[0].at > LATE ? null : { score, up };
}

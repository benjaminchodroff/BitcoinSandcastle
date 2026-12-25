// Who is surfing, and passing on where they are. At most ten on each beach. Nothing is stored.
// Nothing here is stored: a seat, and where its surfer is on the wave, are only passed on to the others at the same beach.
import { SEATS, SAID } from '../js/surf/ride.js';
export const QUIET = 25000, RATE = 15; // milliseconds of silence before a seat is free again; most messages a second from one phone
const BEACHES = ['mamsha', 'zonte'];
export class Lineup {
  // send(who, message). changed(): the numbers have changed.
  constructor(send, changed) { this.send = send; this.changed = changed; this.seats = { mamsha: new Map(), zonte: new Map() }; this.at = new Map(); }
  get count() { return { mamsha: this.seats.mamsha.size, zonte: this.seats.zonte.size }; }
  sit(who, beach, i, now) { this.seats[beach].set(i, who); this.at.set(who, { beach, i, now, from: now, n: 0 }); } // also after the server has slept
  tell(beach, m, not) { for (const w of this.seats[beach].values()) if (w !== not) this.send(w, { k: 'surf', ...m }); }
  join(who, beach, now) {
    if (!BEACHES.includes(beach)) return null; this.leave(who); for (const [w, a] of [...this.at]) if (now - a.now > QUIET) this.leave(w); const s = this.seats[beach]; let i = 0; while (s.has(i)) i++; if (i >= SEATS) { this.send(who, { k: 'surf', full: true }); return null; }
    this.sit(who, beach, i, now); this.send(who, { k: 'surf', at: beach, you: i }); this.tell(beach, { came: i }, who); this.changed(); return { beach, i };
  }
  leave(who) { const a = this.at.get(who); if (!a) return; this.at.delete(who); this.seats[a.beach].delete(a.i); this.tell(a.beach, { left: a.i }); this.changed(); }
  move(who, v, now) {
    const a = this.at.get(who); if (!a || !Array.isArray(v) || v.length !== SAID || !v.every(n => Number.isFinite(n) && Math.abs(n) < 1e7)) return false; if (now - a.from > 1000) { a.from = now; a.n = 0; } if (++a.n > RATE) return false; a.now = now; this.tell(a.beach, { i: a.i, v: v.map(Math.round) }, who); return true;
  }
}

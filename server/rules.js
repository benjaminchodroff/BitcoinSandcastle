// The rules of the shared beach, with no server in here, so that they can be tested on their own.
// `db` keeps one record per plot: { p, s: the sand, t: last change, f: when it was finished, n: its name, o: who, w: from which network }.
import { PLOTS } from '../js/scene/layout.js';
import { SIZE, N, GROUND, LOCAL } from '../js/build/grid.js';
import { FREE, STAYS, CLEAR, half } from '../js/build/free.js';
import { gone } from '../js/build/flood.js';
import { cleanName } from '../js/build/file.js';
export const FORMAT = '2', EACH = 1, NETWORK = 5, BIGGEST = 7e5, LATE = 5000; // once a zone is half full, how many castles one phone, and one network, may have there; the longest save; milliseconds after a castle is taken down in which its builder's phone may not have heard of it
export const plotOf = id => PLOTS.find(p => `${p.zone}:${p.n}` === id);
// Checks a saved castle without building it, which would take the server too long. Null if it is not a castle.
export function look(text) {
  if (typeof text !== 'string' || text.length > BIGGEST || !/^2[a-z][0-9a-z.,]*$/.test(text)) return null;
  let i = 0, some = false; const ground = N * N * GROUND;
  for (const part of text.slice(2).split(',')) {
    const dot = part.indexOf('.'); if (dot < 0 || dot !== part.lastIndexOf('.')) return null; const n = dot ? parseInt(part.slice(0, dot), 36) : 1, v = parseInt(part.slice(dot + 1), 36), mat = v & 7;
    if (!(n > 0) || !(v >= 0) || v >> 6 > 8 || mat > LOCAL || v && !mat) return null;
    if (i < ground && mat !== LOCAL) some = true; i += n; if (i > SIZE) return null; if (mat && i > ground) some = true;
  }
  return i === SIZE ? { some } : null;
}
export const over = (p, d, now) => p.zone === 'path' ? now > (d.f || d.t) + STAYS + CLEAR : gone(p, d, now); // has the beach taken it back?

export class Beach {
  // rent(plot, now): who has rented it, { o }, or null.
  // villas: who may build on them, see villas.js.
  constructor(db, rent = () => null, villas = null) { this.db = db; this.rent = rent; this.villas = villas; this.fell = new Map(); }
  // The owner of the beach takes it down. What its builder's phone had already sent must not put it back up.
  takeDown(id, now) { const d = this.db.get(id); if (d) this.fell.set(id, { o: d.o, at: now }); this.db.remove(id, now, 'taken down'); }
  // Every castle standing now. Those that are over are put away first. gone: the plots they stood on.
  sweep(now) { const all = [], gone = []; for (const d of this.db.all()) { const p = plotOf(d.p); if (!p || over(p, d, now)) { this.db.remove(d.p, now, 'over'); gone.push(d.p); } else all.push(d); } return { all, gone }; }
  others(id, who, now) { const p = plotOf(id), d = p && this.db.get(id); return !!d && d.o !== who && !over(p, d, now); } // does somebody else have a castle there?
  // Someone's castle, new or changed. Answers { castle }, { empty } or { no: why, castle: the one that is there }.
  put({ p: id, s, n, done, ago = 0 }, who, net, now) {
    const p = plotOf(id), seen = look(s); if (!p) return { no: 'closed' }; if (!seen) return { no: typeof s === 'string' && +s[0] > +FORMAT ? 'newer' : 'bad' };
    const f = this.fell.get(id); if (f && now - f.at > LATE) this.fell.delete(id); else if (f?.o === who && seen.some) return { no: 'removed' };
    const r = p.zone === 'semi' && this.rent(id, now), paid = !!r; if (r && r.o !== who) return { no: 'rented' }; if (!FREE[p.zone]) done = false; // Villas and Beach plots are never finished
    let d = this.db.get(id); if (d && over(p, d, now)) { this.db.remove(id, now, 'over'); d = null; } if (d && paid && d.o !== who) { this.db.remove(id, now, 'over'); d = null; }
    if (d && d.o !== who) return { no: 'taken', castle: d }; if (d?.f) return { no: 'finished', castle: d };
    if (!seen.some) { if (d) this.db.remove(id, now, 'cleared'); return { empty: true }; }
    const t = now - Math.max(0, Math.min(3 * 864e5, +ago || 0)), next = { p: id, s, t, f: done ? t : 0, n: cleanName(n), o: who, w: net }; if (over(p, next, now)) return { no: 'over' };
    if (p.zone === 'powder' && this.villas) { const no = this.villas.may(id, who); if (no) return { no }; }
    if (!d && FREE[p.zone]) { const same = this.sweep(now).all.filter(q => q.p.split(':')[0] === p.zone); if (same.length >= half(p.zone)) { if (same.filter(q => q.o === who).length >= EACH) return { no: 'one' }; if (same.filter(q => q.w === net).length >= NETWORK) return { no: 'network' }; } }
    this.db.put(next); if (p.zone === 'powder') this.villas?.take(id, who, now); return { castle: next };
  }
  // The owner's orders (orders.js) that have not been done yet. Answers what changed, and the last id seen.
  obey(orders, last, now) {
    const changed = []; for (const o of [...orders].sort((a, b) => a.id - b.id)) {
      if (!(o.id > last)) continue; last = o.id; const age = now - Date.parse(o.at), p = plotOf(o.plot); if (!p || !(age < 36e5)) continue; const d = this.db.get(o.plot), right = q => q && (o.name === undefined || q.n === o.name);
      if (o.do === 'remove' && right(d)) { this.takeDown(o.plot, now); changed.push({ p: o.plot }); }
      if (o.do === 'unname' && right(d)) { this.db.put({ ...d, n: '' }); changed.push({ p: o.plot, castle: this.db.get(o.plot) }); }
      if (o.do === 'restore' && !d) { const q = this.db.last(o.plot, o.name); if (q) { this.db.put({ p: q.p, s: q.s, t: now, f: q.f ? now : 0, n: q.n, o: q.o, w: q.w || '' }); changed.push({ p: o.plot, castle: this.db.get(o.plot) }); } }
    } return { changed, last };
  }
}

// What this phone remembers about diving: dives the server has not heard about yet, how clean each sea is, and the best score.
// A dive is written down while it goes on, so closing the game does not lose it.
import * as bag from '../comb/bag.js';
import { hourOf } from '../comb/strand.js';
const V = 1, read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } };
// Saves carry a version. An older one is brought up to date here, never thrown away. What this version does not know is kept as it is.
const NEXT = [v => ({ best: Number.isInteger(v?.best) ? v.best : 0, kg: v?.kg || {}, waiting: Array.isArray(v) ? v : Array.isArray(v?.waiting) ? v.waiting : [] })]; // from 0, a bare list, to 1
export function upgrade(s) { let v = s?.v || 0, d = s; if (v > V) return { best: 0, kg: {}, waiting: [], ...s }; while (v < V) d = { ...NEXT[v++](d) }; return { ...d, v: V }; }
export const load = () => upgrade(read('dives')); const change = f => { const d = load(); f(d); write('dives', { ...d, v: Math.max(V, d.v) }); return d; };
export class Record {
  constructor(G) {
    this.G = G; this.now = null; bag.holdBack(([, place, id]) => typeof place === 'string' && place.endsWith('-dive') && load().waiting.some(w => id.startsWith(w.id + '/')));
    G.shared.hear((k, why) => { if (why === 'all' || why === 'first') this.send(); });
  }
  // Kilograms cleared at a beach, as last heard. Never goes down.
  kg(beach) { const n = this.G.shared.reef?.[beach], d = load(), had = d.kg[beach] || 0; if (n > had) { change(d => { d.kg[beach] = n; }); return n; } return had; }
  get best() { return load().best; }
  // Starts a dive. The server makes it up; without a connection this phone does, and then it does not count for everybody.
  async begin(beach) {
    const late = new Promise(r => setTimeout(r, 2500, { no: 'line' })), r = this.G.shared.online && this.G.isLive ? await Promise.race([this.G.shared.ask('dive', { beach }), late]) : { no: 'line' };
    if (!r.dive) return this.now = { id: '', beach, seed: Math.floor(Math.random() * 2e9), gear: [], notes: [], secs: 0 };
    this.now = { id: r.dive, beach, seed: r.seed, hour: hourOf(r.at), gear: [], notes: [], secs: 0 }; change(d => { d.waiting.push(this.now); }); return this.now;
  }
  save() { const n = this.now; if (n?.id) change(d => { const i = d.waiting.findIndex(w => w.id === n.id); if (i >= 0) d.waiting[i] = n; }); }
  // Written down at once: gear that has gone up, and what was seen or found.
  raised(id, slips, secs) { this.now.gear.push([id, slips]); this.now.secs = secs; this.save(); }
  note(id, kind, secs) { const n = this.now; n.notes.push(id); n.secs = secs; this.save(); return bag.add(kind, n.id ? [n.hour, n.beach + '-dive', `${n.id}/${id}`] : null); }
  end(secs, score) { const n = this.now; if (!n) return; n.secs = secs; this.save(); this.now = null; if (score > this.best) change(d => { d.best = score; }); return this.send(); }
  async send() {
    if (this.busy) return; this.busy = true;
    try { for (const w of load().waiting) { if (w.id === this.now?.id) continue; const r = await this.G.shared.ask('dived', { dive: w.id, gear: w.gear, notes: w.notes, secs: w.secs }); if (r.no === 'line' || r.no === 'slow') return; change(d => { d.waiting = d.waiting.filter(o => o.id !== w.id); }); if (r.reef) this.G.shared.reef = r.reef; } } finally { this.busy = false; }
    this.G.account.send();
  }
}

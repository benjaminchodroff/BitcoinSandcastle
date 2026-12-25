// Dives, and how clean each sea is. The server makes up every dive, so it knows which gear was there and since when.
// It works out the kilograms itself. What a phone says it scored is never used.
import { layDive, doubt, tally, noted } from '../js/dive/rules.js';
import { hourOf } from '../js/comb/strand.js';
import { SEAS } from '../js/dive/sea.js';
export const PER_PHONE = 20, PER_NET = 80, KEPT = 20 * 864e5, LATE = 7 * 864e5; // dives an hour; how long a dive is remembered; how late a result may come in, from a phone that had no connection
// The shape of what is kept. To change it, add a step at the end. Never change or remove one: they run once each, in order, on what is already there.
export const STEPS = [
  q => { q('CREATE TABLE IF NOT EXISTS dives (id TEXT PRIMARY KEY, seed INTEGER, b TEXT, at INTEGER, who TEXT, net TEXT, done TEXT)'); q('CREATE TABLE IF NOT EXISTS reefs (b TEXT PRIMARY KEY, kg INTEGER)'); },
];
const rnd = n => { const a = new Uint32Array(n); crypto.getRandomValues(a); return a; };
export class Dives {
  constructor(q, steps = STEPS) {
    this.q = q; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(this.one("SELECT v FROM facts WHERE k = 'dives'")?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('dives', ?)", String(i + 1)); }
  }
  one(s, ...a) { return this.q(s, ...a)[0]; }
  totals() { const t = Object.fromEntries(Object.keys(SEAS).map(b => [b, 0])); for (const d of this.q('SELECT b, kg FROM reefs')) t[d.b] = d.kg; return t; }
  begin(b, who, net, now) {
    if (typeof b !== 'string' || !Object.hasOwn(SEAS, b)) return { no: 'where' }; this.q('DELETE FROM dives WHERE at < ?', now - KEPT); const n = (k, v) => this.one(`SELECT COUNT(*) AS n FROM dives WHERE ${k} = ? AND at > ?`, v, now - 36e5).n; if (n('who', who) >= PER_PHONE || n('net', net || '') >= PER_NET) return { no: 'often' };
    const id = [...rnd(3)].map(v => v.toString(36)).join(''), seed = rnd(1)[0] % 2147483000; this.q('INSERT INTO dives VALUES (?, ?, ?, ?, ?, ?, ?)', id, seed, b, now, who, net || '', ''); return { dive: id, seed, at: now, reef: this.totals() };
  }
  // A dive is over. Counts once, however often it is sent. Answers { kg, reef }, or { no: why }.
  end(id, who, result, now) {
    const d = this.one('SELECT * FROM dives WHERE id = ?', String(id).slice(0, 40)); if (!d || d.who !== who) return { no: 'unknown' }; if (d.done) return { kg: JSON.parse(d.done).kg, reef: this.totals() }; if (now > d.at + LATE) return { no: 'late' };
    const lay = layDive(d.seed, d.b), why = doubt(lay, result, (now - d.at) / 1000); if (why) return { no: why }; const { kg } = tally(lay, result);
    this.q('UPDATE dives SET done = ? WHERE id = ?', JSON.stringify({ kg, gear: result.gear, notes: result.notes }), d.id); this.q('INSERT INTO reefs VALUES (?1, ?2) ON CONFLICT (b) DO UPDATE SET kg = kg + ?2', d.b, kg); return { kg, reef: this.totals(), fresh: true };
  }
  // For an account: what a note from a dive proves. i: '<dive>/<note>'.
  found(i, b) { const [id, note] = String(i).split('/'), d = this.one('SELECT * FROM dives WHERE id = ? AND b = ?', id, b); if (!d?.done || !JSON.parse(d.done).notes.includes(note)) return null; return { id: i, kind: noted(layDive(d.seed, b), note), hour: hourOf(d.at) }; }
}

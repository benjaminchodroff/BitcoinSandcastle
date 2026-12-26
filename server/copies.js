// Copies of everything the beach keeps, made once a day and kept for 30 days in a second database (vault.js). No server in here, so that it can be tested.
export const DAY = 864e5, KEEP = 30 * DAY, LEAST = 3, PART = 8e5; // how long a copy is kept; how many are kept however old they are; the most characters in one piece
// Not copied: castles that are over, codes and sign-ins, and what is only of use for a moment. After a restore from a copy, people sign in again.
const OUT = ['past', 'codes', 'sessions', 'dares', 'mails', 'runs', 'told', 'moves', 'notes', 'keys'];
const tables = q => q("SELECT name FROM sqlite_master WHERE type = 'table'").map(t => t.name).filter(n => /^[a-z]+$/.test(n) && !OUT.includes(n));
// Everything, in pieces: [{ t: table, rows: '[…]' }]. An empty table gives one empty piece, so that it is emptied again.
export function dump(q) { const out = []; for (const t of tables(q)) { let l = [], n = 0; const cut = () => { out.push({ t, rows: `[${l.join()}]` }); l = []; n = 0; }; for (const r of q(`SELECT * FROM ${t}`)) { const s = JSON.stringify(r); if (n && n + s.length > PART) cut(); l.push(s); n += s.length; } if (n || !out.some(p => p.t === t)) cut(); } return out; }
// Puts a copy back. Tables and columns that are no longer there are passed over; what came later keeps its default. Call it inside a transaction.
export function pour(q, parts) { const here = new Set(tables(q)), done = new Set(); let n = 0; for (const { t, rows } of parts) { if (!here.has(t)) continue; if (!done.has(t)) { q(`DELETE FROM ${t}`); done.add(t); } const cols = q(`SELECT name FROM pragma_table_info('${t}')`).map(c => c.name); for (const r of JSON.parse(rows)) { const k = cols.filter(c => c in r); q(`INSERT OR REPLACE INTO ${t} (${k.join()}) VALUES (${k.map(() => '?').join()})`, ...k.map(c => r[c])); n++; } } return n; }
export class Copies {
  constructor(q) { this.q = q; q('CREATE TABLE IF NOT EXISTS copies (at INTEGER, i INTEGER, t TEXT, body TEXT, PRIMARY KEY (at, i))'); q('CREATE TABLE IF NOT EXISTS whole (at INTEGER PRIMARY KEY, castles INTEGER)'); q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); }
  put(at, i, { t, rows }) { this.q('INSERT OR REPLACE INTO copies VALUES (?, ?, ?, ?)', at, i, t, rows); }
  // The last piece is in. Reads it all back, and only then counts it as a copy. Old ones are thrown away. Answers how many castles are in it.
  done(at, n) { const l = this.read(at, true); if (l.length !== n) throw new Error('a piece is missing'); const castles = l.reduce((a, p) => { const r = JSON.parse(p.rows); return p.t === 'castles' ? a + r.length : a; }, 0); this.q('INSERT OR REPLACE INTO whole VALUES (?, ?)', at, castles); this.q('DELETE FROM whole WHERE at < ? AND at NOT IN (SELECT at FROM whole ORDER BY at DESC LIMIT ?)', at - KEEP, LEAST); this.q('DELETE FROM copies WHERE at NOT IN (SELECT at FROM whole)'); return castles; }
  // The last whole copy made at or before a moment.
  at(t) { return this.q('SELECT at FROM whole WHERE at <= ? ORDER BY at DESC LIMIT 1', t)[0]?.at || 0; }
  read(at) { return this.q('SELECT t, body AS rows FROM copies WHERE at = ? ORDER BY i', at); }
  castle(t, p) { const at = this.at(t); for (const d of this.read(at)) if (d.t === 'castles') { const c = JSON.parse(d.rows).find(c => c.p === p); if (c) return c; } return null; }
  // Small notes that must outlive a rewind of the beach. first: true only once for each order.
  note(k, v) { if (v === undefined) return JSON.parse(this.q('SELECT v FROM facts WHERE k = ?', k)[0]?.v || 'null'); this.q('INSERT OR REPLACE INTO facts VALUES (?, ?)', k, JSON.stringify(v)); return v; }
  first(id) { if (this.note(`order ${id}`)) return false; this.note(`order ${id}`, true); return true; }
  status() { const l = this.q('SELECT * FROM whole ORDER BY at DESC'); return { last: l[0] ? new Date(l[0].at).toISOString() : null, castles: l[0]?.castles || 0, copies: l.length, drill: this.note('drill') || 'not yet', rewound: this.note('rewound') || null }; }
}

// The high scores of surfing. One line for each player: a phone, or an account if the player has signed in.
// Anybody may choose a name. Only a name that belongs to an account is marked as checked, and nobody else can use it.
// The points are counted here: the phone sends what the finger did, and the server rides it again. See js/surf/tape.js.
import { cleanName } from '../js/build/file.js';
import { MOST, NAME, BEACH } from '../js/surf/ride.js';
import { replay } from '../js/surf/tape.js';
import { HIDDEN } from './orders.js';
export const TOP = 10, PER_NET = 20, KEEP = 20 * 6e4; // lines on the board; new phones a day from one place; how long a minute may take to come in
// To change what is kept, add a step at the end. Never change or remove one.
export const STEPS = [
  q => { q('CREATE TABLE IF NOT EXISTS scores (id TEXT PRIMARY KEY, score INTEGER, name TEXT, at INTEGER, made INTEGER, net TEXT)'); q('CREATE TABLE IF NOT EXISTS names (low TEXT PRIMARY KEY, acct TEXT)'); },
  q => q('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, who TEXT, beach TEXT, at INTEGER)'),
];
const low = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''), nice = s => [...cleanName(s)].slice(0, NAME).join('').trim();
export class Scores {
  constructor(q, steps = STEPS) { this.q = q; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(this.one("SELECT v FROM facts WHERE k = 'scores'")?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('scores', ?)", String(i + 1)); } }
  one(s, ...a) { return this.q(s, ...a)[0]; }
  // Somebody starts to surf. Answers a number for this minute, good once.
  begin(who, beach, now) { if (!Object.hasOwn(BEACH, beach)) return { no: 'bad' }; this.q('DELETE FROM runs WHERE at < ?', now - KEEP); const id = [...crypto.getRandomValues(new Uint8Array(12))].map(v => v.toString(16).padStart(2, '0')).join(''); this.q('INSERT INTO runs VALUES (?, ?, ?, ?)', id, who, beach, now); return { run: id }; }
  // The minute is over. The points are kept also without a name, for when there is one. Answers the board.
  rode(who, acct, { run, rides, name }, net, now) {
    const d = this.one('SELECT * FROM runs WHERE id = ? AND who = ?', String(run).slice(0, 40), who); if (!d) return { no: 'bad' }; this.q('DELETE FROM runs WHERE id = ?', d.id); const got = replay(d.beach, rides, d.at, now); if (!got || got.score > MOST) return { no: 'bad' };
    const r = this.put(who, acct, got.score, name, net, now); if (r.no !== 'taken') return r; this.put(who, acct, got.score, '', net, now); return r;
  }
  // A new name for what is there already. Without one, the player is not on the board.
  post(who, acct, { name }, net, now) { return this.put(who, acct, 0, name, net, now); }
  // who: this phone. acct: its account, if signed in. Answers the board, or { no: why }.
  put(who, acct, score, name, net, now) {
    const id = acct ? 'a:' + acct : 'p:' + who, n = typeof name === 'string' ? nice(name) : ''; if (!n && acct) this.q('DELETE FROM names WHERE acct = ?', acct);
    const owner = n && this.one('SELECT acct FROM names WHERE low = ?', low(n))?.acct; if (owner && owner !== acct) return { no: 'taken' };
    let was = this.one('SELECT * FROM scores WHERE id = ?', id); if (acct) { if (n) { this.q('DELETE FROM names WHERE acct = ?', acct); this.q('INSERT INTO names VALUES (?, ?)', low(n), acct); } const phone = this.one('SELECT * FROM scores WHERE id = ?', 'p:' + who); if (phone) { this.q('DELETE FROM scores WHERE id = ?', phone.id); if (!was || phone.score > was.score) was = { ...phone, made: was?.made ?? phone.made }; } } // what this phone did before signing in comes along
    else if (!was && this.one("SELECT COUNT(*) AS n FROM scores WHERE net = ? AND made > ? AND id LIKE 'p:%'", net || '', now - 864e5).n >= PER_NET) return { no: 'often' };
    if (!was && !score) return this.board(who, acct); const better = !was || score > was.score; this.q('INSERT OR REPLACE INTO scores VALUES (?, ?, ?, ?, ?, ?)', id, better ? score : was.score, n, better ? now : was.at, was?.made ?? now, net || ''); return this.board(who, acct);
  }
  // The best, and where this player stands. Never says who anybody is.
  board(who, acct) {
    const id = acct ? 'a:' + acct : 'p:' + who, mine = this.one('SELECT * FROM scores WHERE id = ?', id), say = d => ({ n: HIDDEN.includes(low(d.name)) ? 'Surfer' : d.name, s: d.score, ok: d.id.startsWith('a:'), me: d.id === id });
    return { top: this.q("SELECT * FROM scores WHERE name != '' ORDER BY score DESC, at LIMIT ?", TOP).map(say), all: this.one("SELECT COUNT(*) AS n FROM scores WHERE name != ''").n, ...(mine?.name ? { me: say(mine), rank: this.one("SELECT COUNT(*) AS n FROM scores WHERE name != '' AND (score > ?1 OR score = ?1 AND at < ?2)", mine.score, mine.at).n + 1 } : {}) };
  }
  forget(acct) { this.q('DELETE FROM scores WHERE id = ?', 'a:' + acct); this.q('DELETE FROM names WHERE acct = ?', acct); }
}

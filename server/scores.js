// The high scores of surfing. One line for each player: a phone, or an account if the player has signed in.
// Anybody may choose a name. Only a name that belongs to an account is marked as checked, and nobody else can use it.
// The points are counted on the phone, so they cannot be proved. Impossible ones are turned away.
import { cleanName } from '../js/build/file.js';
import { MOST, NAME } from '../js/surf/ride.js';
import { HIDDEN } from './orders.js';
export const TOP = 10, PER_NET = 20; // lines on the board; new phones a day from one place
// To change what is kept, add a step at the end. Never change or remove one.
export const STEPS = [
  q => { q('CREATE TABLE IF NOT EXISTS scores (id TEXT PRIMARY KEY, score INTEGER, name TEXT, at INTEGER, made INTEGER, net TEXT)'); q('CREATE TABLE IF NOT EXISTS names (low TEXT PRIMARY KEY, acct TEXT)'); },
];
const low = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''), nice = s => [...cleanName(s)].slice(0, NAME).join('').trim();
export class Scores {
  constructor(q, steps = STEPS) { this.q = q; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(this.one("SELECT v FROM facts WHERE k = 'scores'")?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('scores', ?)", String(i + 1)); } }
  one(s, ...a) { return this.q(s, ...a)[0]; }
  // who: this phone. acct: its account, if signed in. Answers the board, or { no: why }. Without a name, the player is taken off it.
  post(who, acct, { score, name }, net, now) {
    const id = acct ? 'a:' + acct : 'p:' + who, n = nice(name); if (typeof name !== 'string' || !Number.isInteger(score) || score < 1 || score > MOST) return { no: 'bad' };
    if (!n) { this.q('DELETE FROM scores WHERE id = ?', id); if (acct) this.q('DELETE FROM names WHERE acct = ?', acct); return this.board(who, acct); }
    const owner = this.one('SELECT acct FROM names WHERE low = ?', low(n))?.acct; if (owner && owner !== acct) return { no: 'taken' };
    let was = this.one('SELECT * FROM scores WHERE id = ?', id); if (acct) { this.q('DELETE FROM names WHERE acct = ?', acct); this.q('INSERT INTO names VALUES (?, ?)', low(n), acct); const phone = this.one('SELECT * FROM scores WHERE id = ?', 'p:' + who); if (phone) { this.q('DELETE FROM scores WHERE id = ?', phone.id); if (!was || phone.score > was.score) was = { ...phone, made: was?.made ?? phone.made }; } } // what this phone did before signing in comes along
    else if (!was && this.one("SELECT COUNT(*) AS n FROM scores WHERE net = ? AND made > ? AND id LIKE 'p:%'", net || '', now - 864e5).n >= PER_NET) return { no: 'often' };
    const better = !was || score > was.score; this.q('INSERT OR REPLACE INTO scores VALUES (?, ?, ?, ?, ?, ?)', id, better ? score : was.score, n, better ? now : was.at, was?.made ?? now, net || ''); return this.board(who, acct);
  }
  // The best, and where this player stands. Never says who anybody is.
  board(who, acct) {
    const id = acct ? 'a:' + acct : 'p:' + who, mine = this.one('SELECT * FROM scores WHERE id = ?', id), say = d => ({ n: HIDDEN.includes(low(d.name)) ? 'Surfer' : d.name, s: d.score, ok: d.id.startsWith('a:'), me: d.id === id });
    return { top: this.q('SELECT * FROM scores ORDER BY score DESC, at LIMIT ?', TOP).map(say), all: this.one('SELECT COUNT(*) AS n FROM scores').n, ...(mine ? { me: say(mine), rank: this.one('SELECT COUNT(*) AS n FROM scores WHERE score > ?1 OR score = ?1 AND at < ?2', mine.score, mine.at).n + 1 } : {}) };
  }
  forget(acct) { this.q('DELETE FROM scores WHERE id = ?', 'a:' + acct); this.q('DELETE FROM names WHERE acct = ?', acct); }
}

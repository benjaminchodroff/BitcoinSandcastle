// Emails to the owner of the beach: what was sold, for how much, and a link that opens it in the game. The address is a secret in Cloudflare, OWNER_MAIL.
// Each one waits in a table until Resend has taken it, so none is lost. After ten in a day the rest come together, every two hours, so that codes for signing in still get through.
import { DAYS } from './ad.js';
export const SITE = 'https://benjaminchodroff.github.io/BitcoinSandcastle/', AT_ONCE = 10, TOGETHER = 2 * 36e5, AGAIN = 10 * 6e4, KEEP = 7 * 864e5; // how many come at once in a day; how often the others; when to try again; how long one waits
export const STEPS = [q => { q('CREATE TABLE IF NOT EXISTS news (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, title TEXT, body TEXT, see TEXT)'); q('CREATE TABLE IF NOT EXISTS told (at INTEGER)'); }];
const sats = n => `${n.toLocaleString('en')} ${n === 1 ? 'sat' : 'sats'}`, when = t => new Date(t).toUTCString().slice(0, 22) + ' UTC', NAMES = { powder: 'Villa', semi: 'Beach', path: 'Path', wet: 'Surf' };
export const nameOf = p => p === 'ad' ? 'The board' : `${NAMES[p.split(':')[0]]} #${p.split(':')[1]}`;
export const link = p => `${SITE}?see=${p}`;
// What to say about a payment. does: 'plot', 'ad', 'renew', 'buy', 'bid', 'keep', 'won', 'back' or 'owed'. until: when it ends, or when a bid is decided.
export function words(does, p, n, until) {
  const it = nameOf(p), s = sats(n);
  return { plot: [`${it} rented for ${s}`, `It is theirs until high tide, ${when(until)}. They may not have built anything yet.`], ad: [`The board rented for ${s}`, `For ${DAYS} days, until ${when(until)}. You get another email when the picture is up.`], renew: [`The board renewed for ${s}`, `It is now theirs until ${when(until)}.`],
    buy: [`${it} sold for ${s}`, 'It was empty, so there may be nothing built on it yet.'], bid: [`${it}: a bid of ${s}`, `Not income yet. The owner has until ${when(until)} to match it. If they do, these sats go back to the bidder, and you earn what the owner pays instead.`], keep: [`${it}: the owner paid ${s} to keep it`, 'The bidder gets their sats back.'], won: [`${it} went to the bidder for ${s}`, 'The owner did not match the bid, so these sats are yours now.'],
    back: [`${it}: ${s} go back`, 'They came too late, or something had changed. The player can take them back in the game. Not income.'], owed: [`${it}: ${s} paid too late`, 'Somebody else had it by then, so the player got nothing for them. The game does not send them back by itself.'] }[does];
}
export class Sales {
  constructor(q, steps = STEPS) { this.q = q; this.later = 0; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(q("SELECT v FROM facts WHERE k = 'sales'")[0]?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('sales', ?)", String(i + 1)); } }
  add(title, body, see, now) { this.q('INSERT INTO news (at, title, body, see) VALUES (?, ?, ?, ?)', now, title, body, see); }
  waiting(now) { this.q('DELETE FROM news WHERE at < ?', now - KEEP); return this.q('SELECT * FROM news ORDER BY id LIMIT 50'); }
  // When the next email may go. 0 if nothing waits.
  next(now) { if (!this.waiting(now).length) return 0; const l = this.q('SELECT at FROM told WHERE at > ? ORDER BY at DESC', now - 864e5); return Math.max(now, this.later, l.length >= AT_ONCE ? l[0].at + TOGETHER : 0); }
  // The email to send now, with everything that waits; or null.
  mail(now, income) {
    const t = this.next(now); if (!t || t > now) return null; const l = this.waiting(now);
    return { ids: l.map(d => d.id), subject: l.length === 1 ? l[0].title : `${l.length} things happened on the beach`, text: `${l.map(d => `${l.length > 1 ? `${when(d.at)}\n` : ''}${d.title}.\n${d.body}\n\nSee it: ${link(d.see)}`).join('\n\n\n')}\n\n\nIncome so far: ${sats(income)}.\n\nTo take something down, open its link, sign in with this email address, and choose Take down.\n` };
  }
  sent({ ids }, ok, now) { if (!ok) { this.later = now + AGAIN; return; } this.later = 0; for (const id of ids) this.q('DELETE FROM news WHERE id = ?', id); this.q('DELETE FROM told WHERE at < ?', now - 864e5); this.q('INSERT INTO told VALUES (?)', now); }
}

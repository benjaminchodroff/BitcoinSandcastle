// Selling finds. A tenth of what the game takes in goes into a treasury. Players sell finds for points, and every Monday the sats of the week are shared out by points,
// so the treasury can never run dry. What a player has earned waits in their purse, and goes out once a week, through the same captcha and wallet link as hidden sats (hoard.js).
import { worth } from '../js/comb/worth.js';
import { hourOf } from '../js/comb/strand.js';
import { beachAt } from '../js/world.js';
export const PART = 10, WEEKS = 4, MOST = 20, LEAST = 100, AN_HOUR = 40, A_DAY = 150, NETS = 3; // percent of income; a week gives out this fraction of the treasury; percent of it for one player at most; smallest payout, in sats; finds that can be sold, from one hour and one day; payouts a week to one network
const DAY = 864e5, WEEK = 7 * DAY, MONDAY = 4 * DAY; // 1 January 1970 was a Thursday
export const weekOf = t => Math.floor((t - MONDAY) / WEEK), startOf = w => w * WEEK + MONDAY; // Monday 00:00 UTC
export const STEPS = [q => { q('CREATE TABLE IF NOT EXISTS goods (acct TEXT, kind TEXT, n INTEGER, PRIMARY KEY (acct, kind))'); q('CREATE TABLE IF NOT EXISTS picked (acct TEXT, h INTEGER, n INTEGER, PRIMARY KEY (acct, h))'); q('CREATE TABLE IF NOT EXISTS sales (acct TEXT PRIMARY KEY, points INTEGER)'); q('CREATE TABLE IF NOT EXISTS purses (acct TEXT PRIMARY KEY, sats INTEGER)'); }];
export class Market {
  // took(): sats that came in, ever. accounts: where finds are kept. hoard: pays out.
  constructor(q, { took, accounts, hoard, steps = STEPS }) { Object.assign(this, { q, took, accounts, hoard }); const at = this.fact('market'); for (let i = at; i < steps.length; i++) { steps[i](q); this.fact('market', i + 1); } }
  fact(k, v) { if (v !== undefined) this.q('INSERT OR REPLACE INTO facts VALUES (?, ?)', k, String(v)); return +(this.q('SELECT v FROM facts WHERE k = ?', k)[0]?.v || 0); }
  one(s, ...a) { return this.q(s, ...a)[0]; }
  get ready() { return this.hoard.ready; }
  // A find that the server has just checked. Only what was picked up within the hour, on the beach that was up, and no more than somebody can carry, can be sold.
  picked(acct, h, b, kind, now) {
    if (!worth(kind) || h > hourOf(now) || h < hourOf(now) - 1 || ![beachAt(h * 36e5), beachAt((h + 1) * 36e5)].includes(b)) return; const had = this.one('SELECT n FROM picked WHERE acct = ? AND h = ?', acct, h)?.n || 0; if (had >= AN_HOUR || this.one('SELECT COALESCE(SUM(n), 0) AS n FROM picked WHERE acct = ? AND h > ?', acct, h - 24).n >= A_DAY) return;
    this.q('DELETE FROM picked WHERE h < ?', h - 48); this.q('INSERT OR REPLACE INTO picked VALUES (?, ?, ?)', acct, h, had + 1); this.q('INSERT INTO goods VALUES (?, ?, 1) ON CONFLICT (acct, kind) DO UPDATE SET n = n + 1', acct, kind);
  }
  // Sats in the treasury that belong to nobody yet, and how many of them this week gives out.
  free() { return Math.max(0, Math.floor(this.took() * PART / 100) + this.fact('market gift') - this.fact('market given')); }
  pot() { return Math.floor(this.free() / WEEKS); }
  gift(n) { if (Number.isInteger(n) && n > 0 && n <= 1e5) this.fact('market gift', this.fact('market gift') + n); } // from the owner of the beach
  // On Monday: shares out the sats of the week. If there were none, or too few for somebody, their points count next week.
  tick(now) {
    const w = weekOf(now), last = this.fact('market week'); if (last === w) return; this.fact('market week', w); if (!last) return; const all = this.q('SELECT * FROM sales'), pot = this.pot(), points = all.reduce((a, d) => a + d.points, 0); if (!points || !pot) return;
    for (const d of all) { const n = Math.min(Math.floor(pot * d.points / points), Math.floor(pot * MOST / 100)); if (n < 1) continue; this.credit(d.acct, n); this.fact('market given', this.fact('market given') + n); this.q('DELETE FROM sales WHERE acct = ?', d.acct); }
  }
  credit(acct, n) { this.q('INSERT INTO purses VALUES (?1, ?2) ON CONFLICT (acct) DO UPDATE SET sats = sats + ?2', acct, n); }
  goods(acct, keep) { return this.q('SELECT g.kind, MIN(g.n, f.n - ?2) AS n FROM goods g JOIN finds f ON f.acct = g.acct AND f.kind = g.kind WHERE g.acct = ?1', acct, keep ? 1 : 0).filter(d => d.n > 0 && worth(d.kind)); }
  value(l) { return { n: l.reduce((a, d) => a + d.n, 0), points: l.reduce((a, d) => a + d.n * worth(d.kind), 0) }; }
  // Sells everything that can be sold, or all but one of each kind.
  sell(acct, keep, now) {
    if (!this.ready) return { no: 'closed' }; this.tick(now); const l = this.goods(acct, keep), { points } = this.value(l); if (!points) return { no: 'none' };
    for (const d of l) { this.q('UPDATE goods SET n = n - ? WHERE acct = ? AND kind = ?', d.n, acct, d.kind); this.q('UPDATE finds SET n = n - ? WHERE acct = ? AND kind = ?', d.n, acct, d.kind); } this.q('DELETE FROM goods WHERE acct = ? AND n <= 0', acct); this.q('DELETE FROM finds WHERE acct = ? AND n <= 0', acct);
    this.q('INSERT INTO sales VALUES (?1, ?2) ON CONFLICT (acct) DO UPDATE SET points = points + ?2', acct, points); return { sold: points };
  }
  paidOut(k, v, now) { return this.one(`SELECT COUNT(*) AS n FROM sats WHERE b = 'market' AND state != 'back' AND ${k} = ? AND at >= ?`, v, startOf(weekOf(now))).n; }
  // Everything the player sees of it.
  say(acct, now) {
    this.tick(now); const mine = this.one('SELECT points FROM sales WHERE acct = ?', acct)?.points || 0, all = this.one('SELECT COALESCE(SUM(points), 0) AS n FROM sales').n, pot = this.pot(), purse = this.one('SELECT sats FROM purses WHERE acct = ?', acct)?.sats || 0;
    return { open: this.ready, all: this.value(this.goods(acct, false)), spare: this.value(this.goods(acct, true)), points: mine, total: all, pot, about: all ? Math.min(Math.floor(pot * mine / all), Math.floor(pot * MOST / 100)) : 0, ends: startOf(weekOf(now) + 1), purse, least: LEAST, wait: this.paidOut('acct', acct, now) > 0 };
  }
  // Takes the purse out. It becomes a find like any other, which waits for the captcha.
  cash(acct, net, now) {
    if (!this.ready) return { no: 'closed' }; this.tick(now); const n = this.one('SELECT sats FROM purses WHERE acct = ?', acct)?.sats || 0; if (n < LEAST) return { no: 'little' }; if (this.paidOut('acct', acct, now)) return { no: 'week' }; if (this.paidOut('net', net || '', now) >= NETS) return { no: 'net' };
    this.q('DELETE FROM purses WHERE acct = ?', acct); return { find: this.hoard.owe(acct, net, n, now) };
  }
  forget(acct) { for (const t of ['goods', 'picked', 'sales', 'purses']) this.q(`DELETE FROM ${t} WHERE acct = ?`, acct); }
  status() { return { treasury: this.free(), week: this.pot(), points: this.one('SELECT COALESCE(SUM(points), 0) AS n FROM sales').n, earned: this.fact('market given') }; }
}

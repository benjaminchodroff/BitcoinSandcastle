// Who owns which Villa, and the bids for them. Every player gets one empty Villa for free. More are bought, and any Villa can be bid for.
// A bid is paid first. The owner then has a day to pay the difference and keep the Villa. If they do, the bidder gets the sats back; if not, the bidder gets the Villa.
import { PLOTS } from '../js/scene/layout.js';
export const START = 100, RAISE = 10, ANSWER = 864e5, LATE = 15 * 6e4, BACK = 30 * 864e5, MOST = 1e7; // sats for a Villa beyond the free one; percent a bid must be above the last price; how long the owner has, and between two bids; no matching this shortly before the end, since a payment takes time; how long a link for sats that go back is good; the highest bid
const HELD = "('standing', 'back', 'open', 'sent', 'paid')"; // paid by a bidder, but not the game's: undecided, or going back
export const STEPS = [q => { q('CREATE TABLE IF NOT EXISTS villas (p TEXT PRIMARY KEY, o TEXT, price INTEGER, at INTEGER, bid INTEGER)'); q('CREATE TABLE IF NOT EXISTS bids (id TEXT PRIMARY KEY, p TEXT, who TEXT, sats INTEGER, at INTEGER, until INTEGER, state TEXT, pull TEXT, link TEXT, good INTEGER)'); q('CREATE TABLE IF NOT EXISTS alerts (o TEXT PRIMARY KEY, mail TEXT)'); }];
export const villaAt = id => typeof id === 'string' && PLOTS.find(p => p.zone === 'powder' && `powder:${p.n}` === id) || null;
export const above = price => Math.max(START, Math.ceil(price * (100 + RAISE) / 100));
export class Villas {
  // q: runs SQL and answers rows. api: BTCPay. The castles table must be there already.
  constructor(q, api, steps = STEPS) { this.q = q; this.api = api; this.making = new Set(); q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(q("SELECT v FROM facts WHERE k = 'villas'")[0]?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('villas', ?)", String(i + 1)); } }
  one(s, ...a) { return this.q(s, ...a)[0] || null; }
  get(p) { return this.one('SELECT * FROM villas WHERE p = ?', p); }
  bid(p) { return this.one("SELECT * FROM bids WHERE p = ? AND state = 'standing'", p); }
  has(who) { return this.one('SELECT COUNT(*) AS n FROM villas WHERE o = ?', who).n; }
  held() { return this.one(`SELECT COALESCE(SUM(sats), 0) AS n FROM bids WHERE state IN ${HELD}`).n; }
  // Puts things in order. A castle on a Villa that nobody owns makes its builder the owner, as it always was. A free Villa that is empty again is free for others. Answers the Villas that have changed hands.
  tick(now) {
    this.q("INSERT OR IGNORE INTO villas SELECT p, o, 0, ?, 0 FROM castles WHERE p LIKE 'powder:%'", now); this.q("DELETE FROM villas WHERE price = 0 AND p NOT IN (SELECT p FROM castles) AND p NOT IN (SELECT p FROM bids WHERE state = 'standing')");
    const moved = []; if (this.wait?.()) return moved; /* payments are down, so the owner cannot answer: see guard.js */ for (const b of this.q("SELECT * FROM bids WHERE state = 'standing' AND until <= ?", now)) {
      const v = this.get(b.p); if (v && this.one("SELECT 1 AS y FROM pays WHERE ref = ? AND who = ? AND state IN ('making', 'new') AND due + 600000 > ?", b.p, v.o, now)) continue; // the owner's payment may still come in
      this.q("UPDATE bids SET state = 'won' WHERE id = ?", b.id); this.q('INSERT OR REPLACE INTO villas VALUES (?, ?, ?, ?, ?)', b.p, b.who, b.sats, now, v?.bid || b.at); if (v?.o !== b.who) moved.push({ p: b.p, from: v?.o || '', to: b.who });
    } return moved;
  }
  // Payments were down from then until now. Bids that were waiting get that time back.
  longer(from, now) { this.q("UPDATE bids SET until = until + ?1 - MAX(?2, at) WHERE state = 'standing' AND until > ?2", now, from); }
  // Taken back by the owner of the beach. If there is a bid, the bidder has won: tick gives it to them.
  lose(p, now) { const b = this.bid(p); this.q('DELETE FROM villas WHERE p = ?', p); if (b) this.q('UPDATE bids SET until = ? WHERE id = ?', now, b.id); }
  next(now) { if (this.wait?.()) return 0; const b = this.one("SELECT MIN(until) AS t FROM bids WHERE state = 'standing'"); return b?.t ? Math.max(b.t, now) + 1000 : 0; } // when to look again
  // May they build here? Null if so. The first castle on an empty Villa takes it.
  may(p, who) { const v = this.get(p); if (v) return v.o === who ? null : 'owned'; return !String(who).startsWith('u:') ? 'signin' : this.has(who) ? 'villa' : null; }
  take(p, who, now) { if (this.get(p)) return; this.fresh = true; this.q('INSERT OR IGNORE INTO villas VALUES (?, ?, 0, ?, 0)', p, who, now); }
  // What paying for this Villa would mean now: 'keep' it, 'buy' it, or 'bid' for it. Answers { does, least } or { no }.
  offer(p, who, now) {
    const v = this.get(p), b = this.bid(p); if (v && v.o === who) return !b ? { no: 'yours' } : b.until - now < LATE ? { no: 'late' } : { does: 'keep', least: b.sats - v.price, exact: true };
    if (!String(who).startsWith('u:')) return { no: 'out' }; if (!v) return { does: 'buy', least: START }; if (!this.api.pays) return { no: 'soon' }; if (b) return { no: 'bid' }; if (v.bid + ANSWER > now) return { no: 'wait' }; return { does: 'bid', least: above(v.price) };
  }
  // For an invoice. Answers { sats, text } or { no }.
  order(p, who, sats, now) { const o = this.offer(p, who, now), n = villaAt(p)?.n; if (o.no) return o; if (o.exact) return { sats: o.least, text: `Villa #${n}: keep it` }; if (!Number.isInteger(sats) || sats < o.least || sats > MOST) return { no: 'least', least: o.least }; return { sats, text: o.does === 'buy' ? `Villa #${n}` : `Bid for Villa #${n}` }; }
  // It is paid. Things may have changed since the invoice was made: then the sats go back. Nothing is ever kept for nothing.
  grant({ id, ref: p, who, sats }, now) {
    const v = this.get(p), b = this.bid(p), put = (state, until = 0) => this.q("INSERT INTO bids VALUES (?, ?, ?, ?, ?, ?, ?, '', '', 0)", id, p, who, sats, now, until, state);
    if (!v) { put('won'); this.q('INSERT INTO villas VALUES (?, ?, ?, ?, 0)', p, who, sats, now); return 'buy'; }
    if (v.o === who) { if (b && sats === b.sats - v.price) { put('won'); this.q('UPDATE villas SET price = ? WHERE p = ?', b.sats, p); this.q("UPDATE bids SET state = 'back' WHERE id = ?", b.id); return 'keep'; } put('back'); return 'back'; }
    if (b || sats < above(v.price)) { put('back'); return 'back'; } put('standing', now + ANSWER); this.q('UPDATE villas SET bid = ? WHERE p = ?', now, p); return 'bid';
  }
  // Sats that go back to a bidder: a link for their wallet, made when they ask for it. If it ran out unused, a new one.
  async refund(id, who, now) {
    let d = this.one('SELECT * FROM bids WHERE id = ? AND who = ?', String(id).slice(0, 40), who); if (!d || !['back', 'open'].includes(d.state)) return { no: 'gone' }; if (!this.api.pays) return { no: 'soon' }; if (this.making.has(d.id)) return { no: 'wait' }; this.making.add(d.id);
    try {
      if (d.state === 'open') { if (d.good > now + 6e4) return { refund: this.owed(d) }; const s = await this.api.given(d.pull); if (s !== 'none') { this.settle(d.id, s); return { no: s === 'down' ? 'down' : 'gone' }; } if (!await this.api.close(d.pull)) return { no: 'down' }; const t = await this.api.given(d.pull); if (t !== 'none') { this.settle(d.id, t); return { no: t === 'down' ? 'down' : 'gone' }; } this.q("UPDATE bids SET state = 'back' WHERE id = ?", d.id); }
      const r = await this.api.give({ sats: d.sats, id: d.id, until: now + BACK, name: 'Bid returned', text: `Your bid for Villa #${villaAt(d.p)?.n} in Bitcoin Sandcastle` }); if (r.no) return { no: 'down' }; this.q("UPDATE bids SET state = 'open', pull = ?, link = ?, good = ? WHERE id = ?", r.pull, r.link, now + BACK, d.id); d = this.one('SELECT * FROM bids WHERE id = ?', d.id); return { refund: this.owed(d) };
    } finally { this.making.delete(d.id); }
  }
  settle(id, s) { if (s === 'paid' || s === 'sent') this.q('UPDATE bids SET state = ? WHERE id = ?', s, id); }
  async refunded(id, who) { const d = this.one('SELECT * FROM bids WHERE id = ? AND who = ?', String(id).slice(0, 40), who); if (!d) return { state: 'gone' }; if (d.state === 'open' || d.state === 'sent') this.settle(d.id, await this.api.given(d.pull)); const s = this.one('SELECT state FROM bids WHERE id = ?', d.id).state; return { state: s === 'sent' ? 'sending' : s }; }
  owed(d) { return { id: d.id, p: d.p, n: d.sats, link: d.state === 'open' && d.good ? d.link : '', until: d.good || 0 }; }
  // What one player may know. Never who owns what, or who has bid.
  say(who, now) {
    const bids = new Map(this.q("SELECT * FROM bids WHERE state = 'standing'").map(b => [b.p, b])), list = this.q('SELECT * FROM villas').map(v => { const b = bids.get(v.p), mine = v.o === who; return { p: v.p, mine, price: v.price, least: above(v.price), after: v.bid + ANSWER > now ? v.bid + ANSWER : 0, ...(b ? { bid: { sats: b.sats, until: b.until, mine: b.who === who, ...(mine ? { pay: b.sats - v.price, late: b.until - LATE } : {}) } } : {}) }; });
    return { start: START, raise: RAISE, bids: !!this.api.pays, free: String(who).startsWith('u:') && !this.has(who), list, back: this.q("SELECT * FROM bids WHERE who = ? AND state IN ('back', 'open')", who).map(d => this.owed(d)), alert: !!this.one('SELECT 1 AS y FROM alerts WHERE o = ?', who) };
  }
  alert(who, mail) { if (mail) this.q('INSERT OR REPLACE INTO alerts VALUES (?, ?)', who, mail); else this.q('DELETE FROM alerts WHERE o = ?', who); }
  mailOf(p) { return this.one('SELECT a.mail FROM alerts a JOIN villas v ON v.o = a.o WHERE v.p = ?', p)?.mail || ''; }
  // Somebody signs in, or their account is deleted: what they have moves with them.
  claim(from, to) { this.q('UPDATE villas SET o = ? WHERE o = ?', to, from); this.q('UPDATE bids SET who = ? WHERE who = ?', to, from); }
  status() { return { owned: this.one('SELECT COUNT(*) AS n FROM villas').n, bids: this.one("SELECT COUNT(*) AS n FROM bids WHERE state = 'standing'").n, held: this.held() - this.one("SELECT COALESCE(SUM(sats), 0) AS n FROM bids WHERE state IN ('sent', 'paid')").n }; }
}

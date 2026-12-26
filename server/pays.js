// What people pay for, and what they get for it: a Beach plot, until high tide, the board, for a month, and Villas (villas.js).
// The server sets the price and makes the invoice. Only BTCPay's own answer counts as paid, and each payment counts once.
import { PLOTS } from '../js/scene/layout.js';
import { plotLevel } from '../js/build/flood.js';
import { tide } from '../js/world.js';
import { PRICE, DAYS } from './ad.js';
import { villaAt } from './villas.js';
export const MINUTES = 5, GRACE = 6e4, SOON = 30 * 6e4, STEP = 6e4; // how long an invoice is good; how much longer its plot is held; no renting this shortly before the water comes; the tide is looked at on every whole minute, so that everybody gets the same answer
export const PER_PHONE = 10, PER_NET = 40, OPEN = 3, EVERY = 2000; // invoices an hour; unpaid ones at once; milliseconds between two questions to BTCPay about one payment
const BEACH = PLOTS.filter(p => p.zone === 'semi'), wet = (p, t) => tide(t) > plotLevel(p.y) + .05;
export const plotAt = id => BEACH.find(p => `semi:${p.n}` === id);
// When the sea next takes a plot. If it is there now: the time after.
export function until(p, now) { let t = Math.ceil(now / STEP) * STEP; while (wet(p, t)) t += STEP; while (!wet(p, t) && t - now < 36 * 36e5) t += STEP; return t; } // at small tides the sea may stay away; then a day and a half
// 1 sat while fewer than half the plots are rented. Then it doubles with each one more.
export const priceFor = taken => 2 ** Math.max(0, taken - Math.floor(BEACH.length / 2) + 1);
// The shape of what is kept. To change it, add a step at the end. They run once each, on what is already there.
export const STEPS = [q => { q('CREATE TABLE IF NOT EXISTS pays (id TEXT PRIMARY KEY, inv TEXT, who TEXT, net TEXT, what TEXT, ref TEXT, sats INTEGER, at INTEGER, due INTEGER, state TEXT, req TEXT, paid INTEGER)'); q('CREATE TABLE IF NOT EXISTS rents (p TEXT PRIMARY KEY, o TEXT, at INTEGER, until INTEGER, pay TEXT)'); }];
export class Pays {
  // q: runs SQL and answers rows. api: BTCPay. id(): a new number.
  // ad: the board, see ad.js. villas: see villas.js.
  constructor(q, api, id = () => crypto.randomUUID().replaceAll('-', ''), steps = STEPS, ad = null, villas = null) {
    Object.assign(this, { q, api, id, ad, villas }); this.asked = new Map(); this.sold = () => {}; /* hears of every payment: (it, what it did) */ q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = +(q("SELECT v FROM facts WHERE k = 'pays'")[0]?.v || 0); for (let i = at; i < steps.length; i++) { steps[i](q); q("INSERT OR REPLACE INTO facts VALUES ('pays', ?)", String(i + 1)); }
  }
  rent(p, now) { return this.q('SELECT * FROM rents WHERE p = ? AND until > ?', p, now)[0] || null; }
  rents(now) { return this.q('SELECT * FROM rents WHERE until > ?', now); }
  price(now) { return priceFor(this.rents(now).length); }
  // Somebody wants a plot. Answers { pay, request, sats, due }, or { no: why }.
  // bid: for a Villa, how much they offer.
  async order(ref, who, net, now, bid) {
    const ad = ref === 'ad' && this.ad, home = this.villas && villaAt(ref), p = !ad && !home && typeof ref === 'string' && plotAt(ref); if (!p && !ad && !home) return { no: 'what' }; if (!this.api.ready) return { no: 'closed' };
    let deal = null; if (home) { deal = this.villas.order(ref, who, bid, now); if (deal.no) return deal; } else if (ad) { const no = ad.may(who, now); if (no) return { no }; } else if (this.rent(ref, now)) return { no: 'taken' }; else if (wet(p, now) || until(p, now) - now < SOON) return { no: 'tide' };
    const open = this.q("SELECT * FROM pays WHERE state IN ('making', 'new') AND due > ?", now), same = open.find(o => o.ref === ref); if (same) return same.who === who && same.state === 'new' && same.due - GRACE - now > 6e4 ? this.show(same) : { no: 'held' };
    const n = (k, v) => this.q(`SELECT COUNT(*) AS n FROM pays WHERE ${k} = ? AND at > ? AND state != 'failed'`, v, now - 36e5)[0].n; if (open.filter(o => o.who === who).length >= OPEN || n('who', who) >= PER_PHONE || n('net', net || '') >= PER_NET) return { no: 'often' };
    const id = this.id(), sats = deal ? deal.sats : ad ? PRICE : this.price(now), d = { id, inv: '', who, net: net || '', what: deal ? 'villa' : ad ? 'ad' : 'plot', ref, sats, at: now, due: now + MINUTES * 6e4 + GRACE, state: 'making', req: '', paid: 0 }; this.q('INSERT INTO pays VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', ...Object.values(d)); // written down first, so that nobody else gets this plot meanwhile
    const r = await this.api.invoice({ sats, id, text: deal ? deal.text : ad ? `The board on the beach, ${DAYS} days` : `Beach #${p.n}, until high tide`, minutes: MINUTES }); if (r.no) { this.q("UPDATE pays SET state = 'failed' WHERE id = ?", id); return r; } this.q("UPDATE pays SET state = 'new', inv = ?, req = ? WHERE id = ?", r.inv, r.request, id); return this.show({ ...d, req: r.request });
  }
  show(d) { return { pay: d.id, request: d.req, sats: d.sats, due: d.due - GRACE }; }
  // Has it been paid? by: { id } from the phone, { inv } from BTCPay. Answers { state, fresh: the plot, just now }.
  async check(by, now, who) {
    let d = by.id ? this.q('SELECT * FROM pays WHERE id = ?', String(by.id).slice(0, 40))[0] : this.q("SELECT * FROM pays WHERE inv = ? AND inv != ''", String(by.inv).slice(0, 80))[0]; if (!d || who && d.who !== who) return { state: 'unknown' }; if (d.state !== 'new') return { state: d.state };
    if (who) { if (now - (this.asked.get(d.id) || 0) < EVERY) return { state: 'new' }; this.asked.set(d.id, now); if (this.asked.size > 500) this.asked.clear(); }
    const s = await this.api.state(d.inv, d); d = this.q('SELECT * FROM pays WHERE id = ?', d.id)[0]; if (d.state !== 'new') return { state: d.state }; // somebody else asked at the same moment
    if (s === 'paid') return this.grant(d, now); if (s === 'over' && now > d.due) this.q("UPDATE pays SET state = 'over' WHERE id = ?", d.id); return { state: s === 'down' ? 'down' : s === 'over' && now > d.due ? 'over' : 'new' };
  }
  // Paid. If the plot has gone to somebody else meanwhile, which can only happen long after the invoice was over, the sats are owed back.
  grant(d, now) {
    if (d.what === 'villa') { const does = this.villas.grant(d, now); this.q("UPDATE pays SET state = 'paid', paid = ? WHERE id = ?", now, d.id); this.sold(d, does); return { state: does === 'back' ? 'back' : 'paid', fresh: d.ref, does }; } // sats that came too late go back by themselves
    const ad = d.what === 'ad', p = !ad && plotAt(d.ref), again = ad && !!this.ad?.now(now); if (ad ? !this.ad?.grant(d.who, now) : !p || this.rent(d.ref, now)) { this.q("UPDATE pays SET state = 'owed', paid = ? WHERE id = ?", now, d.id); console.log('btcpay: owed back', d.id, d.inv, d.sats); this.sold(d, 'owed'); return { state: 'owed' }; }
    if (!ad) this.q('INSERT OR REPLACE INTO rents VALUES (?, ?, ?, ?, ?)', d.ref, d.who, now, until(p, now), d.id); this.q("UPDATE pays SET state = 'paid', paid = ? WHERE id = ?", now, d.id); this.sold(d, ad ? again ? 'renew' : 'ad' : 'plot'); return { state: 'paid', fresh: d.ref };
  }
  // Taken back by the owner of the beach.
  end(p) { this.q('DELETE FROM rents WHERE p = ?', p); }
  // Payments of the last day that nobody has heard the end of: the phone was closed, or a message got lost.
  waiting(who, now) { return this.q("SELECT id FROM pays WHERE who = ? AND state = 'new' AND at > ?", who, now - 864e5); }
  // What is the game's own: all that was paid, less the bids that are undecided or go back.
  income() { return Math.max(0, this.book().sats - (this.villas?.held() || 0)); }
  book() { const t = Object.fromEntries(this.q('SELECT state, COUNT(*) AS n, SUM(sats) AS sats FROM pays GROUP BY state').map(r => [r.state, r])); return { paid: t.paid?.n || 0, sats: t.paid?.sats || 0, owed: t.owed?.n || 0 }; }
}

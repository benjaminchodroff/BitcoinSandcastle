// The sats hidden on the beach: real bitcoin, to be found with the metal detector. Only the server knows where they lie.
// 2% of what the game takes in goes into a pool (js/comb/pool.js). Every hour some of it may be buried. Who digs it up, and is a person, gets a link to take it with a Lightning wallet.
import { bury, SHARE } from '../js/comb/pool.js';
import { LONG, DEEP, REACH, HEARS, hourOf } from '../js/comb/strand.js';
export const A_DAY = 3, NET_DAY = 6, HOLDS = 864e5, GIFT = 1e5; // finds a day for one player, and from one network; how long a find waits to be taken; the most the owner can add at once
const QUICK = 170, ROOM = 170, MUTE = 2e4, GAP = 200, MAKING = 6e4; // sand a detector can cover in a second, and at once; how long it is silent after going faster; between two questions; how long making a link may take
export const STEPS = [q => { q('CREATE TABLE IF NOT EXISTS sats (id TEXT PRIMARY KEY, b TEXT, x INTEGER, y INTEGER, n INTEGER, at INTEGER, state TEXT, acct TEXT, net TEXT, dug INTEGER, pull TEXT, link TEXT)'); }];
const secure = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296, HELD = "('buried', 'dug', 'making', 'open')", OUT = "('sending', 'paid')"; // buried, dug up, and being given: still in the pool's books. Sent: gone
export class Hoard {
  // q: runs SQL and answers rows. took(): sats that came in, ever. api: BTCPay. captcha: see captcha.js.
  constructor(q, { took, api, captcha, won = () => {}, returned = () => {}, r = secure, id = () => crypto.randomUUID().replaceAll('-', ''), steps = STEPS }) { Object.assign(this, { q, took, api, captcha, won, returned, r, id }); this.near = new Map(); q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); const at = this.fact('sats'); for (let i = at; i < steps.length; i++) { steps[i](q); this.fact('sats', i + 1); } }
  fact(k, v) { if (v !== undefined) this.q('INSERT OR REPLACE INTO facts VALUES (?, ?)', k, String(v)); return +(this.q('SELECT v FROM facts WHERE k = ?', k)[0]?.v || 0); }
  one(s, ...a) { return this.q(s, ...a)[0]; }
  sum(states) { return this.one(`SELECT COALESCE(SUM(n), 0) AS n FROM sats WHERE b != 'market' AND state IN ${states}`).n; }
  // Is it all set up? Until then nothing is buried, and nothing is heard.
  get ready() { return this.api.pays && this.captcha.ready; }
  // What the pool holds and has not buried: 2% of what came in, and what the owner gave, less what is out and what lies there.
  free() { return Math.max(0, Math.floor(this.took() * SHARE / 100) + this.fact('gift') - this.sum(OUT) - this.sum(HELD)); }
  gift(n) { if (Number.isInteger(n) && n > 0 && n <= GIFT) this.fact('gift', this.fact('gift') + n); } // from the owner of the beach, on top of the 2%
  // Buries what is due: once for every hour that has gone by.
  tick(now) {
    if (!this.ready) return; const h = hourOf(now); let last = this.fact('sats hour') || h - 1; if (last >= h) return; last = Math.max(last, h - 48);
    for (; last < h; last++) for (const n of bury({ received: this.free() * 100 / SHARE, given: 0, buried: 0 }, this.r)) this.q("INSERT INTO sats VALUES (?, ?, ?, ?, ?, ?, 'buried', '', '', 0, '', '')", this.id(), this.r() < .5 ? 'mamsha' : 'zonte', Math.round(60 + this.r() * (LONG - 120)), Math.round(130 + this.r() * (DEEP - 170)), n, now); this.fact('sats hour', h);
  }
  // Has this player, or this network, had enough for today?
  enough(acct, net, now) { const n = (k, v) => this.one(`SELECT COUNT(*) AS n FROM sats WHERE ${k} = ? AND dug > ? AND state != 'buried' AND b != 'market'`, v, now - 864e5).n; return n('acct', acct) >= A_DAY || n('net', net || '') >= NET_DAY; }
  closest(b, x, y) { let best = null, far = HEARS; for (const o of this.q("SELECT * FROM sats WHERE b = ? AND state = 'buried' AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?", b, x - HEARS, x + HEARS, y - HEARS, y + HEARS)) { const d = Math.hypot(o.x - x, o.y - y); if (d < far) { far = d; best = o; } } return { o: best, far }; }
  // A detector is somewhere. Answers how loud it is, 0 to 1, or null if there is nothing to say. One that goes faster than a person can walk hears nothing for a while.
  hear(acct, net, { b, x, y }, live, now) {
    if (!this.ready || !acct || b !== live || !(x >= 0 && x <= LONG && y >= 0 && y <= DEEP)) return null; let p = this.near.get(acct); if (p && now - p.t > 6e4) p = null; if (p && now - p.t < GAP) return null; if (!p || p.b !== b) p = { b, x, y, t: now, room: ROOM, mute: p ? now + MUTE : 0 };
    p.room = Math.min(ROOM, p.room + (now - p.t) / 1000 * QUICK) - Math.hypot(x - p.x, y - p.y); if (p.room < 0) { p.mute = now + MUTE; p.room = ROOM; } Object.assign(p, { x, y, t: now }); this.near.delete(acct); this.near.set(acct, p); if (this.near.size > 600) this.near.delete(this.near.keys().next().value);
    this.tick(now); if (now < p.mute || this.enough(acct, net, now)) return 0; return Math.round((1 - this.closest(b, x, y).far / HEARS) * 50) / 50;
  }
  // Sats from selling finds (market.js), to be taken in the same way. They are not from the pool.
  owe(acct, net, n, now) { const id = this.id(); this.q("INSERT INTO sats VALUES (?, 'market', 0, 0, ?, ?, 'dug', ?, ?, ?, '', '')", id, n, now, acct, net || '', now); return this.say(this.get(id)); }
  back(d) { this.q("UPDATE sats SET state = 'back' WHERE id = ?", d.id); if (d.b === 'market' && d.acct) this.returned(d.acct, d.n); }
  say(d) { return { id: d.id, n: d.n, ...(d.b === 'market' ? { sold: true } : {}), until: d.dug + HOLDS, link: d.state === 'open' ? d.link : '', state: d.state === 'making' ? 'dug' : d.state }; }
  dig(acct, net, { b, x, y }, live, now) {
    const p = this.near.get(acct); if (!this.ready || b !== live || !p || p.b !== b || now < p.mute || now - p.t > 5000 || !(Math.hypot(x - p.x, y - p.y) < 90) || this.enough(acct, net, now)) return {}; const { o, far } = this.closest(b, x, y); if (!o || far > REACH + 8) return {};
    this.q("UPDATE sats SET state = 'dug', acct = ?, net = ?, dug = ? WHERE id = ?", acct, net || '', now, o.id); return { find: this.say(this.get(o.id)) };
  }
  get(id) { return this.one('SELECT * FROM sats WHERE id = ?', String(id).slice(0, 40)); }
  // What this player has found and not taken yet.
  mine(acct, now) { return this.q("SELECT * FROM sats WHERE acct = ? AND state IN ('dug', 'making', 'open') AND dug > ? ORDER BY dug", acct, now - HOLDS).map(d => this.say(d)); }
  own(id, acct, now) { const d = this.get(id); return d && acct && d.acct === acct && now < d.dug + HOLDS ? d : null; }
  // The finder says they are a person. If Cloudflare agrees, they get a link that takes these sats, once.
  async claim(id, token, acct, now) {
    let d = this.own(id, acct, now); if (!d) return { no: 'gone' }; if (!this.ready) return { no: 'closed' }; if (d.state === 'open') return { find: this.say(d) }; if (d.state === 'making' && now - (this.began?.get(d.id) || 0) < MAKING) return { no: 'wait' }; if (!['dug', 'making'].includes(d.state)) return { no: 'gone' };
    const is = await this.captcha.person(token, d.id); if (is !== 'yes') return { no: is === 'down' ? 'down' : 'person' }; d = this.own(id, acct, now); if (!d) return { no: 'gone' }; if (d.state === 'open') return { find: this.say(d) }; if (d.state === 'making' && this.began?.has(d.id)) return { no: 'wait' }; // asked twice at the same moment: only one link is ever made
    (this.began ||= new Map()).set(d.id, now); this.q("UPDATE sats SET state = 'making' WHERE id = ?", d.id); let r; try { r = await this.api.give({ sats: d.n, id: d.id, until: d.dug + HOLDS }); } catch { r = { no: 'down' }; } this.began.delete(d.id);
    if (r.no) { this.q("UPDATE sats SET state = 'dug' WHERE id = ? AND state = 'making'", d.id); return { no: 'down' }; } this.q("UPDATE sats SET state = 'open', pull = ?, link = ? WHERE id = ?", r.pull, r.link, d.id); return { find: this.say(this.get(d.id)) };
  }
  // Have they been taken? Only BTCPay's answer counts. fresh: just now.
  async look(d) {
    if (!['open', 'sending'].includes(d?.state)) return { state: d?.state || 'gone' }; const s = await this.api.given(d.pull); if (s === 'down' || s === 'none') return { state: d.state }; const now = this.get(d.id); if (now.state !== d.state) return { state: now.state };
    const to = s === 'paid' ? 'paid' : 'sending'; if (to !== d.state) this.q('UPDATE sats SET state = ? WHERE id = ?', to, d.id); const fresh = d.state === 'open'; if (fresh && now.acct && now.b !== 'market') this.won(now.acct); return { state: to, fresh };
  }
  // Finds that nobody took within a day go back into the pool. A link is closed first, and only then looked at, so that sats are never counted twice.
  async sweep(now) {
    for (const d of this.q("SELECT * FROM sats WHERE state IN ('dug', 'making') AND dug <= ?", now - HOLDS - 2 * MAKING)) this.back(d);
    for (const d of this.q("SELECT * FROM sats WHERE state = 'open' AND dug <= ? LIMIT 10", now - HOLDS)) { const s = await this.api.given(d.pull); if (s === 'down') return; if (s !== 'none') { await this.look(d); continue; } if (!await this.api.close(d.pull)) return; const after = await this.api.given(d.pull); if (after === 'none') { if (this.get(d.id).state === 'open') this.back(d); } else if (after !== 'down') await this.look(d); }
    for (const d of this.q("SELECT * FROM sats WHERE state = 'sending' LIMIT 10")) await this.look(d);
  }
  forget(acct) { this.q("UPDATE sats SET acct = '' WHERE acct = ?", acct); }
  status() { return { found: this.one("SELECT COUNT(*) AS n FROM sats WHERE state = 'paid' AND b != 'market'").n, given: this.sum(OUT), pool: this.free() + this.sum(HELD) }; }
}

// The shared beach: a Cloudflare Worker with one Durable Object that keeps every castle and passes changes on.
// Messages are described in server/README.md; the rules are in rules.js.
import { DurableObject } from 'cloudflare:workers';
import { Beach as Rules } from './rules.js';
import { ORDERS } from './orders.js';
import { Accounts, sendCode, sendMail, mailOf } from './accounts.js';
import { Villas, villaAt } from './villas.js';
import { Dives } from './dives.js';
import { where, PARTY } from '../js/dive/mates.js';
import { Lineup } from './surf.js';
import { BTCPay } from './btcpay.js';
import { Pays } from './pays.js';
import { Scores } from './scores.js';
import { Ad } from './ad.js';
import { Relay, SUBS, wants } from './relay.js';
import { Hoard } from './hoard.js';
import { Captcha } from './captcha.js';
import { Market } from './market.js';
import { dump, pour, DAY } from './copies.js';
export { Vault } from './vault.js';
import { Guard } from './guard.js';
import { Sales, words, nameOf, SITE } from './sales.js';
import { Moves, MOST } from './moves.js';
import { beachAt } from '../js/world.js';
const hexed = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const OLD = 'https://benjaminchodroff.github.io';
const GREAT = ['drill', 'rewind', 'restore copy', 'restore castle'];
const LIVE = 1, PAST = 1000, CROWD = 500, LINES = 150; // version of the messages; castles kept after they are over; most phones at once; most lines to the relay
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), hash = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin'), beach = env.BEACH.getByName('beach');
    if (url.pathname === '/live') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 }); if (!env.ALLOWED_ORIGINS.split(',').includes(from)) return new Response('Not from here', { status: 403 }); return beach.fetch(req); }
    if (url.pathname === '/btcpay' && req.method === 'POST') { if (+req.headers.get('Content-Length') > 65536) return new Response('Too long', { status: 413 }); const text = await req.text(); return new Response(null, { status: text.length > 65536 ? 413 : await beach.hook(text, req.headers.get('BTCPay-Sig')) }); }
    if (url.pathname === '/relay') return req.headers.get('Upgrade') === 'websocket' ? beach.fetch(req) : Response.json({ name: 'Bitcoin Sandcastle', description: 'Only for signing in to the game with Nostr Connect', supported_nips: [1, 11, 46], software: 'https://github.com/benjaminchodroff/BitcoinSandcastle' }, { headers: { 'Content-Type': 'application/nostr+json', 'Access-Control-Allow-Origin': '*' } }); // signer apps come from anywhere
    { const m = /^\/ad\/([0-9a-f]{16})\.jpg$/.exec(url.pathname); if (m && req.method === 'GET') { const b = await beach.ad_(m[1]); return new Response(b, { status: b ? 200 : 404, headers: { 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff', ...(b ? { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' } : {}) } }); } }
    // From the old address to the new one, see moves.js.
    if (url.pathname === '/move' && req.method === 'POST') { const CORS = { 'Access-Control-Allow-Origin': OLD, Vary: 'Origin' }; if (from !== OLD) return new Response('Not from here', { status: 403 }); if (+req.headers.get('Content-Length') > MOST * 3) return new Response('Too long', { status: 413, headers: CORS }); const id = await beach.move(await req.text(), req.headers.get('CF-Connecting-IP') || ''); return new Response(id || 'No', { status: id ? 200 : 400, headers: CORS }); }
    { const m = /^\/move\/([0-9a-f]{32})$/.exec(url.pathname); if (m && req.method === 'GET') { const t = await beach.moved(m[1]); return new Response(t, { status: t ? 200 : 404, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' } }); } }
    if (url.pathname === '/' && url.hostname === new URL(SITE).hostname) { const a = await env.ASSETS.fetch(req), r = new Response(a.body, a); if (env.VERSION?.timestamp) r.headers.set('Last-Modified', new Date(env.VERSION.timestamp).toUTCString()); return r; } // open pages look at this to see whether there is a newer version
    if (url.pathname === '/' || url.pathname === '/status') return Response.json(await beach.status()); return new Response('Not found', { status: 404 });
  },
};

export class Beach extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const q = this.sql = ctx.storage.sql;
    q.exec('CREATE TABLE IF NOT EXISTS castles (p TEXT PRIMARY KEY, s TEXT, t INTEGER, f INTEGER, n TEXT, o TEXT, w TEXT)'); q.exec('CREATE TABLE IF NOT EXISTS past (id INTEGER PRIMARY KEY, p TEXT, s TEXT, t INTEGER, f INTEGER, n TEXT, o TEXT, at INTEGER, why TEXT)');
    q.exec('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); this.salt = q.exec("SELECT v FROM facts WHERE k = 'salt'").toArray()[0]?.v; if (!this.salt) q.exec("INSERT INTO facts VALUES ('salt', ?)", this.salt = crypto.randomUUID());
    const rows = (s, ...a) => q.exec(s, ...a).toArray(); this.btcpay = new BTCPay(env); this.ad = new Ad(rows); this.relay = new Relay(rows); this.villas = new Villas(rows, this.btcpay); this.pays = new Pays(rows, this.btcpay, undefined, undefined, this.ad, this.villas); this.captcha = new Captcha(env); this.hoard = new Hoard(rows, { took: () => this.pays.income(), api: this.btcpay, captcha: this.captcha, won: acct => this.accounts.add(acct, 'sats', 1), returned: (acct, n) => this.market.credit(acct, n) });
    this.rules = new Rules({
      all: () => q.exec('SELECT * FROM castles').toArray(), get: p => q.exec('SELECT * FROM castles WHERE p = ?', p).toArray()[0] || null,
      last: (p, n) => q.exec('SELECT * FROM past WHERE p = ?1 AND (?2 IS NULL OR n = ?2) ORDER BY id DESC LIMIT 1', p, n ?? null).toArray()[0] || null,
      put: d => q.exec('INSERT OR REPLACE INTO castles VALUES (?, ?, ?, ?, ?, ?, ?)', d.p, d.s, d.t, d.f, d.n, d.o, d.w),
      remove: (p, at, why) => ctx.storage.transactionSync(() => { q.exec('INSERT INTO past (p, s, t, f, n, o, at, why) SELECT p, s, t, f, n, o, ?, ? FROM castles WHERE p = ?', at, why, p); q.exec('DELETE FROM castles WHERE p = ?', p); q.exec('DELETE FROM past WHERE id <= (SELECT MAX(id) FROM past) - ?', PAST); }),
    }, (p, now) => this.pays.rent(p, now), this.villas);
    this.scores = new Scores(rows); this.dives = new Dives(rows); this.accounts = new Accounts(rows, this.salt, (i, b) => this.dives.found(i, b), (...a) => this.market.picked(...a)); this.market = new Market(rows, { took: () => this.pays.income(), accounts: this.accounts, hoard: this.hoard }); this.env = env; this.moves = new Moves(rows); this.guard = new Guard(rows, this.btcpay, this.villas); this.sales = new Sales(rows); this.pays.sold = (d, does) => this.sold(does, d.ref, d.sats, Date.now());
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answers without waking up
    this.lineup = new Lineup((w, m) => this.send(w, m), () => this.people()); for (const w of ctx.getWebSockets()) { const s = w.deserializeAttachment()?.surf; if (s) this.lineup.sit(w, s.beach, s.i, Date.now()); } // awake again: who was surfing?
    this.orders(); ctx.blockConcurrencyWhile(async () => { const to = mailOf(env.OWNER_MAIL); this.owner = to && await this.accounts.hide('mail:' + to); this.hands(Date.now()); }); ctx.waitUntil(this.great());
  }
  async fetch(req) {
    if (new URL(req.url).pathname === '/relay') { if (this.ctx.getWebSockets('relay').length >= LINES) return new Response('Busy', { status: 503 }); const [mine, theirs] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(theirs, ['relay']); theirs.serializeAttachment({ relay: {} }); return new Response(null, { status: 101, webSocket: mine }); }
    if (this.ctx.getWebSockets().length >= CROWD) return new Response('The beach is full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ net: (await hash(this.salt + (req.headers.get('CF-Connecting-IP') || ''))).slice(0, 24) });
    return new Response(null, { status: 101, webSocket: client });
  }
  async move(text, ip) { const id = hexed(16); return this.moves.put(id, text, (await hash(this.salt + ip)).slice(0, 24), Date.now()) ? id : ''; }
  moved(id) { return this.moves.take(id, Date.now()); }
  here() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()?.who); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* just left */ } }
  tell(m, not) { for (const w of this.here()) if (w !== not) this.send(w, m); }
  say(d, who) { return { p: d.p, s: d.s, t: d.t, f: d.f, n: d.n, mine: d.o === who }; } // never says whose it is
  me(a) { return a?.acct ? 'u:' + a.acct : a?.who; } // who somebody is: their account if they are signed in, and otherwise their browser
  // What this browser made before signing in goes to the account; when the account is deleted, it comes back.
  claim(from, to) { for (const [t, k] of [['castles', 'o'], ['rents', 'o'], ['pays', 'who']]) this.sql.exec(`UPDATE ${t} SET ${k} = ? WHERE ${k} = ?`, to, from); this.villas.claim(from, to); }
  // Villas whose bids have run out go to the bidder. What stood there is put away; its builder keeps a copy on the phone.
  hands(now) {
    const moved = this.villas.tick(now); if (moved.length) this.rental(moved[0].p); for (const { p } of moved) this.sold('won', p, this.villas.get(p).price, now); for (const { p } of moved) if (this.rules.db.get(p)) { this.rules.db.remove(p, now, 'sold'); for (const w of this.here()) this.send(w, { k: 'gone', p }); }
    this.wake(now); return moved;
  }
  // The clock rings for the next Villa to be decided, or the next email to the owner of the beach.
  wake(now) { const t = [this.villas.next(now), this.owner ? this.sales.next(now) : 0, this.guard.next(this.here().length, this.villas.status().bids), this.fact('copy next') || 1].filter(Boolean); if (t.length) this.ctx.storage.setAlarm(Math.max(now + 500, Math.min(...t))); }
  async alarm() { await this.duty(); this.hands(Date.now()); await this.post(); await this.copy(Date.now()); }
  fact(k, v) { if (v === undefined) return +(this.sql.exec('SELECT v FROM facts WHERE k = ?', k).toArray()[0]?.v || 0); this.sql.exec('INSERT OR REPLACE INTO facts VALUES (?, ?)', k, String(v)); return v; }
  get vault() { return this.env.VAULT.getByName('vault'); }
  // Once a day, a copy of everything goes to the second database. If that fails, again in an hour.
  async copy(now, must) {
    if (this.copying || !must && now < this.fact('copy next')) return false; this.copying = true;
    try { const parts = dump((s, ...a) => this.sql.exec(s, ...a).toArray()), v = this.vault; for (const [i, p] of parts.entries()) await v.put(now, i, p); const n = await v.done(now, parts.length); this.fact('copy next', now + DAY); console.log('copied:', n, 'castles'); return true; }
    catch (e) { console.log('copy failed:', String(e?.message || e)); this.fact('copy next', now + 36e5); return false; } finally { this.copying = false; this.wake(Date.now()); }
  }
  // The great orders, see orders.js. Each is done once, however often the server starts: that is written down in the second database, because a rewind makes this one forget.
  async great() {
    const now = Date.now(), l = ORDERS.filter(o => GREAT.includes(o.do) && now - Date.parse(o.at) < 36e5); if (!l.length) return; const v = this.vault, news = await v.note('news'); if (news) { await v.note('news', null); this.sales.add(...news, 'ad', now); this.wake(now); }
    for (const o of l) if (await v.first(o.id)) try { console.log('great order', o.id, o.do); await this.obey(o, v, now); } catch (e) { console.log('great order failed:', o.id, String(e?.message || e)); await v.note('rewound', `order ${o.id} failed: ${String(e?.message || e).slice(0, 200)}`).catch(() => {}); }
  }
  async obey(o, v, now) {
    if (o.do === 'drill') { const d = () => this.env.VAULT.getByName('drill'); try { await d().drill(); } catch { /* it stops itself on purpose */ } const got = await d().note('drill'); await v.note('drill', got === 'first' ? `worked on ${new Date(now).toISOString().slice(0, 10)}` : `did not work: ${got}`); return; }
    const from = Date.parse(o.from); if (!(from < now && from > now - 30 * DAY)) throw new Error('from must be a time in the last 30 days');
    if (o.do === 'restore castle') { const c = await v.castle(from, o.plot), w = c && villaAt(c.p) && this.villas.get(c.p); if (!c) throw new Error('no such castle in that copy'); if (w && w.o !== c.o) throw new Error('that Villa has another owner now'); if (this.rules.db.get(c.p)) this.rules.db.remove(c.p, now, 'replaced'); this.rules.db.put({ ...c, t: now, f: c.f ? now : 0 }); this.hands(now); for (const w of this.here()) this.send(w, { k: 'castle', now, castle: this.say(this.rules.db.get(c.p), this.me(w.deserializeAttachment())) }); return; }
    for (let i = 0; this.copying && i < 100; i++) await new Promise(d => setTimeout(d, 200)); if (!await this.copy(now, true)) throw new Error('no copy could be made first'); // so that this can be taken back
    const paid = this.sql.exec("SELECT what, ref, sats, paid FROM pays WHERE state = 'paid' AND paid > ?", from).toArray(), when = t => new Date(t).toUTCString().slice(5, 22) + ' UTC', tell = to => v.note('news', [`The beach is back as it was on ${when(to)}`, `${paid.length ? `The game has forgotten these payments, made after that:\n${paid.map(d => `${when(d.paid)}: ${d.sats} sats, ${d.ref}`).join('\n')}` : 'Nobody had paid for anything after that.'}\nEverything as it was before is in the copy of ${when(now)}.`]);
    if (o.do === 'rewind') { const mark = await this.ctx.storage.getBookmarkForTime(from), undo = await this.ctx.storage.onNextSessionRestoreBookmark(mark); await v.note('undo', undo); await tell(from); await v.note('rewound', `to ${new Date(from).toISOString()}`); this.ctx.abort('rewind'); return; }
    const at = await v.at(from); if (!at) throw new Error('no copy that old'); const parts = []; for (let i = 0, n = await v.many(at); i < n; i++) parts.push(await v.piece(at, i));
    this.ctx.storage.transactionSync(() => pour((s, ...a) => this.sql.exec(s, ...a).toArray(), parts)); this.fact('copy next', now + DAY); await this.ctx.storage.sync(); await tell(at); await v.note('rewound', `from the copy of ${new Date(at).toISOString()}`); this.ctx.abort('restored');
  }
  // Is BTCPay there? Looks if it is time to, or at once if something has just failed. Tells everybody when it changes.
  async duty(now) { const t = this.guard.next(this.here().length, this.villas.status().bids); if (!now && !(t && t <= Date.now() + 500)) return; const news = await this.guard.look(); if (news) { console.log('lifeguard', this.guard.off ? 'off duty: BTCPay does not answer' : 'back'); this.tell({ k: 'guard', duty: !this.guard.off }); this.hands(Date.now()); this.rental(); } else this.wake(Date.now()); }
  async post() {
    const to = mailOf(this.env.OWNER_MAIL), m = to && this.env.RESEND_KEY && !this.posting && this.sales.mail(Date.now(), this.pays.income()); if (!m) return; this.posting = true;
    try { this.sales.sent(m, await sendMail(this.env, to, m.subject, m.text), Date.now()); } finally { this.posting = false; } this.wake(Date.now());
  }
  // Something was paid for. until: the end of the rent, or when the bid is decided.
  sold(does, p, sats, now) { const until = p === 'ad' ? this.ad.now(now)?.until : does === 'bid' ? this.villas.bid(p)?.until : this.pays.rent(p, now)?.until, [title, body] = words(does, p, sats, until || now); this.sales.add(title, body, p, now); this.wake(now); }
  // The owner of the beach is whoever signs in with the address in OWNER_MAIL. The code sent there proves it.
  boss(a) { return this.accounts.is(a?.acct, this.owner); }
  // Takes something down. all: whoever has it loses it too. Nothing is paid back.
  down(p, all, now) {
    if (p === 'ad') { if (!this.ad.now(now)) return { no: 'gone' }; if (all) this.ad.end(); else this.ad.clear(now); this.board(); return { ok: true }; }
    const d = this.rules.db.get(p), v = villaAt(p) && this.villas.get(p), r = this.pays.rent(p, now); if (!d && !(all && (v || r))) return { no: 'gone' }; if (d) { this.rules.takeDown(p, now); for (const w of this.here()) this.send(w, { k: 'gone', p, down: true }); }
    if (all && v) this.villas.lose(p, now); if (all && r) this.pays.end(p); this.hands(now); this.rental(p); return { ok: true };
  }
  // Everything as it is now, for one phone: when it comes, and when it signs in or out.
  greet(ws, a, now) { this.hands(now); const me = this.me(a), { all } = this.rules.sweep(now); this.send(ws, { k: 'all', v: LIVE, now, castles: all.map(d => this.say(d, me)), people: this.here().length, surf: this.lineup.count, reef: this.dives.totals(), ad: this.ad.say(me, now), ...this.rented(me, now), mail: !!this.env.RESEND_KEY, boss: this.boss(a), duty: !this.guard.off, sats: this.sats(a, now), me: a.acct ? this.accounts.bag(a.acct, now) : null }); }
  // Hidden sats: whether there can be any, what the captcha needs, and what this player has not taken yet. Never where they are, or how many.
  sats(a, now) { return { open: this.hoard.ready, site: this.captcha.site, mine: a.acct ? this.hoard.mine(a.acct, now) : [] }; }
  // Once a minute at most, when somebody asks for something.
  tidy(now) { if (now - (this.tidied || 0) < 6e4 || !this.btcpay.pays) return; this.tidied = now; this.ctx.waitUntil(this.hoard.sweep(now)); }
  ad_(ver) { return this.ad.picture(ver, Date.now()); }
  board() { const now = Date.now(); for (const w of this.here()) this.send(w, { k: 'ad', now, ad: this.ad.say(this.me(w.deserializeAttachment()), now) }); }
  people() { this.tell({ k: 'people', n: this.here().length, surf: this.lineup.count }); }
  // One line to the relay, in the language of Nostr (NIP-01).
  async nostr(ws, text, a) {
    const now = Date.now(), say = m => { try { ws.send(JSON.stringify(m)); } catch { /* gone */ } }; let m; try { m = JSON.parse(text); } catch { m = null; } if (!Array.isArray(m) || typeof text !== 'string') return say(['NOTICE', 'not understood']); if (!(now - a.mark < 6e4)) { a.mark = now; a.n = 0; } if (++a.n > 120) return ws.close(1008, 'slow down'); const id = String(m[1]).slice(0, 64);
    if (m[0] === 'CLOSE') { delete a.relay[id]; ws.serializeAttachment(a); return; }
    if (m[0] === 'REQ') { const fs = m.slice(2, 5).map(f => this.relay.filter(f)).filter(Boolean); if (!fs.length || !(id in a.relay) && Object.keys(a.relay).length >= SUBS) return say(['CLOSED', id, 'blocked: only for signing in']); a.relay[id] = fs; ws.serializeAttachment(a); for (const f of fs) for (const e of this.relay.kept(f, now)) say(['EVENT', id, e]); return say(['EOSE', id]); }
    ws.serializeAttachment(a); if (m[0] !== 'EVENT') return say(['NOTICE', 'not understood']); const e = m[1], why = await this.relay.take(e, now); say(['OK', String(e?.id).slice(0, 64), !why, why]); if (why) return;
    for (const w of this.ctx.getWebSockets('relay')) for (const [k, fs] of Object.entries(w.deserializeAttachment()?.relay || {})) if (fs.some(f => wants(f, e))) try { w.send(JSON.stringify(['EVENT', k, e])); } catch { /* just left */ }
  }
  async webSocketMessage(ws, text) {
    { const r = ws.deserializeAttachment(); if (r?.relay) return this.nostr(ws, text, r); }
    let m; try { m = JSON.parse(text); } catch { m = null; } const now = Date.now(), a = ws.deserializeAttachment() || {}; if (!m || typeof text !== 'string' || typeof m !== 'object') return ws.close(1008, 'bad message');
    if (m.k === 'hello') {
      if (typeof m.key !== 'string' || !/^[0-9a-f]{32,64}$/.test(m.key)) return ws.close(1008, 'bad key'); a.who = (await hash(this.salt + m.key)).slice(0, 32); a.acct = m.session ? await this.accounts.who(m.session, now) : null; ws.serializeAttachment(a); if (a.acct) this.claim(a.who, this.me(a)); this.greet(ws, a, now); this.people(); this.ctx.waitUntil(this.duty());
      this.ctx.waitUntil((async () => { for (const { id } of this.pays.waiting(this.me(a), now)) this.granted(await this.pays.check({ id }, Date.now(), this.me(a))); })()); return;
    }
    if (!a.who) return ws.close(1008, 'say hello first');
    if (m.k === 'surf') { if (m.v) return void this.lineup.move(ws, m.v, now); const s = m.do === 'in' ? this.lineup.join(ws, m.beach, now) : (this.lineup.leave(ws), null), b = ws.deserializeAttachment(); b.surf = s; ws.serializeAttachment(b); return; }
    if (m.k === 'swim') return this.swim(ws, m, a, now);
    if (m.k === 'coil') { const v = this.hoard.hear(a.acct, a.net, m, beachAt(now), now); if (v !== null && (v || a.loud)) this.send(ws, { k: 'coil', v }); if (v !== null && !!v !== !!a.loud) { a.loud = !!v; ws.serializeAttachment(a); } return; }
    if (m.k === 'ask') return this.ask(ws, m, now);
    if (m.k === 'put') {
      const id = String(m.id).slice(0, 20), quick = a.mark && now - a.mark < 6e4; a.mark = quick ? a.mark : now; a.puts = quick ? a.puts + 1 : 1; ws.serializeAttachment(a); if (a.puts > 40) return this.send(ws, { k: 'no', id, p: String(m.p), why: 'slow' });
      const r = this.rules.put(m, this.me(a), a.net, now); if (r.no) return this.send(ws, { k: 'no', id, p: String(m.p).slice(0, 20), why: r.no, now, castle: r.castle && this.say(r.castle, this.me(a)) });
      if (villaAt(m.p) && (r.empty || this.villas.fresh)) { this.villas.fresh = false; this.hands(now); this.rental(m.p); }
      this.send(ws, { k: 'ok', id, p: m.p, now, t: r.castle?.t, f: r.castle?.f }); for (const w of this.here()) if (w !== ws) this.send(w, r.empty ? { k: 'gone', p: m.p, own: this.me(w.deserializeAttachment()) === this.me(a) } : { k: 'castle', now, castle: this.say(r.castle, this.me(w.deserializeAttachment())) });
    }
  }
  // Where a diver is, for the others in the water. Up to PARTY see each other; the next ones have a party of their own. Nothing of this is kept.
  swim(ws, m, a, now) {
    if (m.out) return this.ashore(ws, a); const p = where(m); if (!p || now - (a.swam || 0) < 600 && !m.up) return; a.swam = now; if (a.sea?.b !== m.b) { this.ashore(ws, a); const n = {}; for (const w of this.here()) { const s = w.deserializeAttachment().sea; if (s?.b === m.b) n[s.n] = (n[s.n] || 0) + 1; } let i = 0; while (n[i] >= PARTY) i++; a.sea = { b: m.b, n: i, i: hexed(4) }; }
    ws.serializeAttachment(a); this.party(ws, a.sea, { k: 'swim', i: a.sea.i, ...p });
  }
  party(ws, sea, m) { for (const w of this.here()) { const s = w !== ws && w.deserializeAttachment().sea; if (s && s.b === sea.b && s.n === sea.n) this.send(w, m); } }
  ashore(ws, a) { if (!a?.sea) return; this.party(ws, a.sea, { k: 'swim', i: a.sea.i, gone: 1 }); a.sea = null; try { ws.serializeAttachment(a); } catch { /* closed */ } }
  // Questions about an account or a dive. Each gets one answer, with the same id.
  async ask(ws, m, now) {
    const A = this.accounts, a = ws.deserializeAttachment(), id = String(m.id).slice(0, 20), say = r => this.send(ws, { k: 'said', id, ...r }), quick = a.askMark && now - a.askMark < 6e4; a.askMark = quick ? a.askMark : now; a.asks = quick ? a.asks + 1 : 1; ws.serializeAttachment(a); if (a.asks > 40) return say({ no: 'slow' });
    const enter = r => { if (r.no) return say(r); const b = ws.deserializeAttachment(); b.acct = r.acct; ws.serializeAttachment(b); this.claim(b.who, this.me(b)); say({ session: r.session, me: A.bag(r.acct, now) }); this.greet(ws, b, now); };
    if (m.do === 'code') { if (!this.env.RESEND_KEY) return say({ no: 'closed' }); const r = await A.start(m.mail, a.net, now); return say(r.no ? r : await sendCode(this.env, r.to, r.code) ? { sent: true } : { no: 'unsent' }); }
    if (m.do === 'enter') return enter(await A.finish(m.mail, m.code, now, a.acct));
    if (m.do === 'link') return say(this.relay.open(m.pub, now)); if (m.do === 'dare') return say({ dare: A.dare(now) });
    if (m.do === 'nostr') return enter(await A.nostr(m.event, A.dared(m.event, now), now, a.acct));
    if (m.do === 'dive') return say(this.dives.begin(m.beach, a.who, a.net, now)); // no account needed
    if (m.do === 'dived') { const r = this.dives.end(m.dive, a.who, m, now); say(r); if (r.fresh) this.tell({ k: 'reef', reef: this.dives.totals() }); return; }
    if (m.do === 'board') return say(this.scores.board(a.who, a.acct)); if (m.do === 'ride') return say(this.scores.begin(a.who, m.beach, now)); if (m.do === 'rode') return say(this.scores.rode(a.who, a.acct, m, a.net, now)); if (m.do === 'score') return say(this.scores.post(a.who, a.acct, m, a.net, now)); // no account needed either
    if (m.do === 'ad') { const look = () => { const d = this.ad.now(now); return d ? [d.ver, d.name, d.link].join('\n') : ''; }, was = look(), r = this.ad.change(this.me(a), m, now); say(r); if (r.ok) { this.board(); const d = this.ad.now(now); if (look() !== was) { this.sales.add(`The board shows something new${d.name ? `: ${d.name}` : ''}`, d.link ? `Its link goes to ${d.link}` : 'It has no link.', 'ad', now); this.wake(now); } } return; }
    if (m.do === 'rent') { const home = villaAt(m.p); if (home) this.hands(now); else if (this.rules.others(m.p, this.me(a), now)) return say({ no: 'built' }); const r = await this.pays.order(m.p, this.me(a), a.net, now, home ? m.sats : undefined); if (r.no === 'down') this.ctx.waitUntil(this.duty(true)); return say(r); }
    if (m.do === 'paid') { const r = await this.pays.check({ id: m.pay }, now, this.me(a)); this.granted(r); return say({ state: r.state }); }
    if (m.do === 'refund') { const r = await this.villas.refund(m.bid, this.me(a), now); return say(r); }
    if (m.do === 'refunded') { const r = await this.villas.refunded(m.bid, this.me(a)); say(r); if (r.state !== 'open') this.rental(); return; }
    if (!a.acct) return say({ no: 'out' });
    if (m.do === 'down') { if (!this.boss(a)) return say({ no: 'what' }); const r = this.down(String(m.p).slice(0, 20), !!m.all, now); if (r.ok) console.log('taken down:', nameOf(String(m.p)), !!m.all); return say(r); }
    if (m.do === 'alert') { const to = m.mail ? await A.theirs(a.acct, m.mail) : ''; if (m.mail && !to) return say({ no: 'mail' }); this.villas.alert(this.me(a), to); say({ ok: true }); return this.rental(); }
    if (m.do === 'dig') { this.tidy(now); return say(this.hoard.dig(a.acct, a.net, m, beachAt(now), now)); }
    if (m.do === 'mine') { this.tidy(now); return say({ sats: this.sats(a, now), market: this.market.say(a.acct, now) }); }
    if (m.do === 'sell') { const r = this.market.sell(a.acct, !!m.keep, now); return say({ ...r, market: this.market.say(a.acct, now), me: A.bag(a.acct, now) }); }
    if (m.do === 'cash') { const r = this.market.cash(a.acct, a.net, now); return say({ ...r, sats: this.sats(a, now), market: this.market.say(a.acct, now) }); }
    if (m.do === 'claim') return say(await this.hoard.claim(m.find, m.token, a.acct, now));
    if (m.do === 'took') { const d = this.hoard.own(m.find, a.acct, now); if (!d) return say({ state: 'gone' }); const r = await this.hoard.look(d); return say({ state: r.state, ...(r.fresh ? { me: A.bag(a.acct, now) } : {}) }); }
    if (m.do === 'save') { const brought = A.bring(a.acct, m.old, a.who.slice(0, 12)); A.save(a.acct, m.items, now); return say({ brought, me: A.bag(a.acct, now) }); }
    if (m.do === 'out' || m.do === 'forget') { if (m.do === 'forget') { this.ad.forget(this.me(a)); this.villas.alert(this.me(a), ''); this.claim(this.me(a), a.who); A.forget(a.acct); this.hoard.forget(a.acct); this.market.forget(a.acct); this.board(); this.scores.forget(a.acct); for (const w of this.ctx.getWebSockets()) { const b = w.deserializeAttachment(); if (b?.acct === a.acct && w !== ws) { b.acct = null; w.serializeAttachment(b); } } } else await A.out(m.session); a.acct = null; ws.serializeAttachment(a); say({ out: true }); this.greet(ws, a, now); return; }
    say({ no: 'what' });
  }
  // Which Beach plots are rented, whether one can be rented now, and for how much. Never who has them.
  rented(who, now) { return { pay: this.btcpay.ready, price: this.pays.price(now), rents: this.pays.rents(now).map(r => ({ p: r.p, until: r.until, mine: r.o === who })), villas: this.villas.say(who, now) }; }
  rental(p) { const now = Date.now(); for (const w of this.here()) this.send(w, { k: 'rents', now, p, ...this.rented(this.me(w.deserializeAttachment()), now) }); }
  granted(r) { if (!r.fresh) return; if (r.fresh === 'ad') return this.board(); if (r.does === 'bid') { this.hands(Date.now()); this.warn(r.fresh); } this.rental(r.fresh); }
  // Tells the owner, if they asked for it.
  warn(p) { const to = this.villas.mailOf(p), v = this.villas.get(p), b = this.villas.bid(p); if (!to || !v || !b || !this.env.RESEND_KEY) return; const n = villaAt(p).n, need = (b.sats - v.price).toLocaleString('en'); this.ctx.waitUntil(sendMail(this.env, to, `Somebody has bid for your Villa #${n}`, `Somebody has bid ${b.sats.toLocaleString('en')} sats for your Villa #${n} in Bitcoin Sandcastle.\n\nTo keep it, pay ${need} sats before ${new Date(b.until).toUTCString().slice(0, 22)} UTC. Open the game and tap your Villa:\n${SITE}\n\nIf you do nothing, the Villa goes to the bidder.\n\nYou asked for this email. To stop it, tap one of your Villas and choose Alerts.\n`)); }
  // BTCPay says that something happened to an invoice. It is asked again before anything is given. 503 makes it try later.
  async hook(text, sig) { if (!await this.btcpay.signed(text, sig)) return 401; let m; try { m = JSON.parse(text); } catch { return 400; } if (typeof m?.invoiceId !== 'string') return 200; const r = await this.pays.check({ inv: m.invoiceId }, Date.now()); this.granted(r); return r.state === 'down' ? 503 : 200; }
  webSocketClose(ws) { if (ws.deserializeAttachment()?.relay) return; this.lineup.leave(ws); this.ashore(ws, ws.deserializeAttachment()); this.people(); }
  webSocketError(ws) { if (ws.deserializeAttachment()?.relay) return; this.lineup.leave(ws); this.ashore(ws, ws.deserializeAttachment()); this.people(); }
  async status() { const now = Date.now(), { all } = this.rules.sweep(now); if (!(now - this.seen < 6e4)) { this.seen = now; this.health = await this.btcpay.health(); const p = await this.btcpay.purse(); this.saved = await this.vault.status().catch(() => 'cannot be reached'); this.purse = !this.btcpay.payout && !this.captcha.site && !this.captcha.secret ? 'off' : p !== 'on' ? p : this.captcha.ready ? 'on' : 'TURNSTILE_SITE or TURNSTILE_SECRET is missing'; } return { beach: 'open', payments: this.health, lifeguard: this.guard.off ? `off duty since ${new Date(this.guard.since).toISOString()}` : 'on duty', emails: !this.env.RESEND_KEY ? 'off' : this.owner ? 'on' : this.env.OWNER_MAIL ? 'OWNER_MAIL is not an address' : 'OWNER_MAIL is missing, so nobody hears of sales', ...(this.btcpay.ready ? { rented: this.pays.rents(now).length, taken: { ...this.pays.book(), income: this.pays.income() } } : {}), version: LIVE, backup: this.saved, hidden: { sats: this.purse, ...this.hoard.status() }, market: this.market.status(), villas: this.villas.status(), people: this.here().length, surfing: this.lineup.count, reef: this.dives.totals(), castles: all.map(d => ({ plot: d.p, name: d.n, finished: !!d.f })), board: (d => ({ until: d.until ? new Date(d.until).toISOString().slice(0, 10) : null, name: d.name, link: d.link, picture: d.ver ? `/ad/${d.ver}.jpg` : null }))(this.ad.say('', now)), orders: +(this.sql.exec("SELECT v FROM facts WHERE k = 'orders'").toArray()[0]?.v || 0) }; }
  // Done once each, when a new version of the server starts.
  orders() { // the board: before the rules, which move the mark
    { const last = +(this.sql.exec("SELECT v FROM facts WHERE k = 'orders'").toArray()[0]?.v || 0); for (const o of ORDERS) if (o.do === 'clear board' && o.id > last && Date.now() - Date.parse(o.at) < 36e5) this.ad.clear(Date.now()); else if (o.do === 'hide sats' && o.id > last && Date.now() - Date.parse(o.at) < 36e5) this.hoard.gift(o.sats); else if (o.do === 'fill treasury' && o.id > last && Date.now() - Date.parse(o.at) < 36e5) this.market.gift(o.sats); }
    const q = this.sql, last = +(q.exec("SELECT v FROM facts WHERE k = 'orders'").toArray()[0]?.v || 0), r = this.rules.obey(ORDERS, last, Date.now()); if (r.last > last) q.exec("INSERT OR REPLACE INTO facts VALUES ('orders', ?)", String(r.last));
    for (const { p, castle } of r.changed) for (const w of this.here()) this.send(w, castle ? { k: 'castle', now: Date.now(), castle: this.say(castle, this.me(w.deserializeAttachment())) } : { k: 'gone', p, down: true });
  }
}

// The shared beach: a Cloudflare Worker with one Durable Object that keeps every castle on the free plots and passes changes on.
// Messages are described in server/README.md; the rules are in rules.js.
import { DurableObject } from 'cloudflare:workers';
import { Beach as Rules, plotOf } from './rules.js';
const LIVE = 1, PAST = 1000, CROWD = 500; // version of the messages; castles kept after they are over; most phones at once
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), hash = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin'), beach = env.BEACH.getByName('beach');
    if (url.pathname === '/live') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 }); if (!env.ALLOWED_ORIGINS.split(',').includes(from)) return new Response('Not from here', { status: 403 }); return beach.fetch(req); }
    if (url.pathname === '/castle' && req.method === 'DELETE') { // for the owner of the beach only: wrangler secret put ADMIN
      const key = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!env.ADMIN || !same(await hash(key), await hash(env.ADMIN))) return new Response('No', { status: 403 });
      return Response.json(await beach.takeDown(url.searchParams.get('plot') || ''));
    }
    if (url.pathname === '/') return Response.json(await beach.status()); return new Response('Not found', { status: 404 });
  },
};

export class Beach extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const q = this.sql = ctx.storage.sql;
    q.exec('CREATE TABLE IF NOT EXISTS castles (p TEXT PRIMARY KEY, s TEXT, t INTEGER, f INTEGER, n TEXT, o TEXT, w TEXT)'); q.exec('CREATE TABLE IF NOT EXISTS past (id INTEGER PRIMARY KEY, p TEXT, s TEXT, t INTEGER, f INTEGER, n TEXT, o TEXT, at INTEGER, why TEXT)');
    q.exec('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); this.salt = q.exec("SELECT v FROM facts WHERE k = 'salt'").toArray()[0]?.v; if (!this.salt) q.exec("INSERT INTO facts VALUES ('salt', ?)", this.salt = crypto.randomUUID());
    this.rules = new Rules({
      all: () => q.exec('SELECT * FROM castles').toArray(), get: p => q.exec('SELECT * FROM castles WHERE p = ?', p).toArray()[0] || null,
      put: d => q.exec('INSERT OR REPLACE INTO castles VALUES (?, ?, ?, ?, ?, ?, ?)', d.p, d.s, d.t, d.f, d.n, d.o, d.w),
      remove: (p, at, why) => ctx.storage.transactionSync(() => { q.exec('INSERT INTO past (p, s, t, f, n, o, at, why) SELECT p, s, t, f, n, o, ?, ? FROM castles WHERE p = ?', at, why, p); q.exec('DELETE FROM castles WHERE p = ?', p); q.exec('DELETE FROM past WHERE id <= (SELECT MAX(id) FROM past) - ?', PAST); }),
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answers without waking up
  }
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= CROWD) return new Response('The beach is full', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ net: (await hash(this.salt + (req.headers.get('CF-Connecting-IP') || ''))).slice(0, 24) });
    return new Response(null, { status: 101, webSocket: client });
  }
  here() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()?.who); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* just left */ } }
  tell(m, not) { for (const w of this.here()) if (w !== not) this.send(w, m); }
  say(d, who) { return { p: d.p, s: d.s, t: d.t, f: d.f, n: d.n, mine: d.o === who }; } // never says whose it is
  people() { this.tell({ k: 'people', n: this.here().length }); }
  async webSocketMessage(ws, text) {
    let m; try { m = JSON.parse(text); } catch { m = null; } const now = Date.now(), a = ws.deserializeAttachment() || {}; if (!m || typeof text !== 'string' || typeof m !== 'object') return ws.close(1008, 'bad message');
    if (m.k === 'hello') {
      if (typeof m.key !== 'string' || !/^[0-9a-f]{32,64}$/.test(m.key)) return ws.close(1008, 'bad key'); a.who = (await hash(this.salt + m.key)).slice(0, 32); ws.serializeAttachment(a);
      const { all } = this.rules.sweep(now); this.send(ws, { k: 'all', v: LIVE, now, castles: all.map(d => this.say(d, a.who)), people: this.here().length }); this.people(); return;
    }
    if (!a.who) return ws.close(1008, 'say hello first');
    if (m.k === 'put') {
      const id = String(m.id).slice(0, 20), quick = a.mark && now - a.mark < 6e4; a.mark = quick ? a.mark : now; a.puts = quick ? a.puts + 1 : 1; ws.serializeAttachment(a); if (a.puts > 40) return this.send(ws, { k: 'no', id, p: String(m.p), why: 'slow' });
      const r = this.rules.put(m, a.who, a.net, now); if (r.no) return this.send(ws, { k: 'no', id, p: String(m.p).slice(0, 20), why: r.no, now, castle: r.castle && this.say(r.castle, a.who) });
      this.send(ws, { k: 'ok', id, p: m.p, now, t: r.castle?.t, f: r.castle?.f }); for (const w of this.here()) if (w !== ws) this.send(w, r.empty ? { k: 'gone', p: m.p } : { k: 'castle', now, castle: this.say(r.castle, w.deserializeAttachment().who) });
    }
  }
  webSocketClose() { this.people(); }
  webSocketError() { this.people(); }
  status() { const { all } = this.rules.sweep(Date.now()); return { beach: 'open', version: LIVE, people: this.here().length, castles: all.map(d => ({ plot: d.p, name: d.n, finished: !!d.f })) }; }
  takeDown(p) { if (!plotOf(p) || !this.sql.exec('SELECT p FROM castles WHERE p = ?', p).toArray().length) return { removed: false }; this.rules.db.remove(p, Date.now(), 'taken down'); this.tell({ k: 'gone', p }); return { removed: true }; }
}

// The shared beach, as this phone knows it: every castle on the beach, kept in step with the server.
// Until the server has answered once, the game plays alone, exactly as before. If the line drops, changes wait here and go when it is back.
import { FREE, half } from '../build/free.js';
export const id = p => `${p.zone}:${p.n}`;
const GAP = 7000;   // a castle being built is sent at most this often
export class Shared {
  // keep: get and set small texts on the phone. Socket and clock can be swapped for tests.
  constructor({ url, keep, Socket = globalThis.WebSocket, clock = () => Date.now() }) {
    Object.assign(this, { url, keep, Socket, clock }); this.known = false; this.online = false; this.people = 0; this.surfing = {}; this.map = new Map(); this.wait = new Map(); this.sent = new Map(); this.ears = []; this.tries = 0; this.serial = 0; this.off = 0; this.duty = true; this.asks = new Map(); this.mail = false; this.boss = false; this.sats = { open: false, site: '', mine: [] }; this.reef = null; this.payable = false; this.price = 1; this.rents = new Map(); this.villas = { list: new Map(), start: 100, bids: false, free: false, back: [], alert: false }; this.session = keep?.get?.('session') || '';
  }
  on() { return this.known; }   // are castles shared? All of them are, once the server has answered
  // A Villa that somebody owns: { mine, price, least, after, bid }, or null.
  villa(p) { return this.villas.list.get(id(p)) || null; }
  rented(p) { if (p.zone === 'powder') { const v = this.villa(p); return v && { until: Infinity, mine: v.mine }; } const r = this.rents.get(id(p)); return r && r.until > this.clock() ? r : null; }   // { until, mine }
  lease(m) { if (!m.rents) return; this.payable = !!m.pay; this.price = m.price || 1; this.rents = new Map(m.rents.map(r => [r.p, { until: r.until - this.off, mine: r.mine }])); if (m.villas) this.villas = { ...m.villas, list: new Map(m.villas.list.map(v => [v.p, v])) }; }
  get(p) { return this.map.get(id(p)) || null; }          // { s, t, f, n, mine }, with times by this phone's clock
  hear(f) { this.ears.push(f); }
  shout(p, why) { for (const f of this.ears) f(p, why); } // why: 'all', 'castle', 'gone', or the reason a castle of ours was turned away
  // Once a zone is half full, it is one castle each. Where is ours, if that stops us from building here?
  elsewhere(p) { if (!this.on(p) || !FREE[p.zone] || this.get(p) || [...this.map.keys()].filter(k => k.startsWith(p.zone + ':')).length < half(p.zone)) return ''; for (const [k, d] of this.map) if (d.mine && k !== id(p) && k.startsWith(p.zone + ':')) return k; return ''; }
  key() { let k = this.me || this.keep.get('me'); if (!/^[0-9a-f]{32}$/.test(k || '')) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(v => v.toString(16).padStart(2, '0')).join(''); this.keep.set('me', k); } return this.me = k; }

  open() {
    if (!this.url || this.ws || this.asleep) return; clearTimeout(this.again); let ws; try { ws = this.ws = new this.Socket(this.url + '/live'); } catch { this.ws = null; this.later(); return; }
    ws.onopen = () => ws.send(JSON.stringify({ k: 'hello', key: this.key(), session: this.session || undefined })); ws.onmessage = e => { if (ws !== this.ws || e.data === 'pong') { this.beat = this.clock(); return; } let m; try { m = JSON.parse(e.data); } catch { return; } this.beat = this.clock(); this.take(m); };
    ws.onclose = () => { if (ws === this.ws) { this.ws = null; this.online = false; for (const w of this.wait.values()) w.id = 0; for (const f of this.asks.values()) f({ no: 'line' }); this.later(); } }; ws.onerror = () => {}; this.beat = this.clock(); clearInterval(this.pulse); this.pulse = setInterval(() => this.tick(), 1000); this.pulse?.unref?.();
  }
  later() { clearInterval(this.pulse); clearTimeout(this.again); if (this.asleep) return; this.again = setTimeout(() => this.open(), Math.min(60000, 1500 * 2 ** Math.min(6, this.tries++)) * (.7 + Math.random() * .6)); this.again?.unref?.(); }
  drop() { const ws = this.ws; if (!ws) return; ws.onclose(); try { ws.close(); } catch { /* already */ } }
  sleep() { this.flush(true); this.asleep = true; clearTimeout(this.again); this.rest = setTimeout(() => this.drop(), 15000); this.rest?.unref?.(); } // the phone is put away
  wake() { clearTimeout(this.rest); this.asleep = false; this.tries = 0; if (this.ws && this.clock() - this.beat > 40000) this.drop(); this.open(); }
  tick() { const now = this.clock(); if (now - this.beat > 45000) { this.drop(); return; } if (now - (this.pinged || 0) > 20000 && this.ws?.readyState === 1) { this.pinged = now; this.ws.send('ping'); } this.flush(); }

  // A question about the account or a dive. Always answers: { no: 'line' } if the server cannot be reached.
  ask(what, more = {}) { return new Promise(done => { if (!this.online || this.ws?.readyState !== 1) { done({ no: 'line' }); return; } const id = `a${++this.serial}`, end = r => { clearTimeout(late); this.asks.delete(id); done(r); }, late = setTimeout(() => end({ no: 'line' }), 20000); this.asks.set(id, end); this.ws.send(JSON.stringify({ k: 'ask', id, do: what, ...more })); }); }
  tellNow(m) { if (this.online && this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); } // passed on to others, not kept, and no matter if it is lost
  guard(m) { this.duty = m.duty !== false; this.onduty?.(this.duty); }
  surf(m) { this.tellNow({ k: 'surf', ...m }); } // see surf/mates.js
  mine(d) { return { ...d, t: d.t - this.off, f: d.f ? d.f - this.off : 0 }; } // the server's times, by our clock
  take(m) {
    if (m.now) this.off = m.now - this.clock(); if (m.ad) this.onad?.(m.ad); if (m.k === 'ad') return; // the board
    if (m.reef) this.reef = m.reef; if (m.k === 'reef') return; if (m.k === 'swim') { this.onswim?.(m); return; } // kilograms of gear cleared from each sea, by everybody
    if (m.k === 'all') {
      this.lease(m);      const waiting = [...this.wait.keys()].map(k => [k, this.map.get(k)]); this.map = new Map(m.castles.map(d => [d.p, this.mine(d)])); this.people = m.people; this.surfing = m.surf || {};
      for (const [k, d] of waiting) { const there = this.map.get(k); if (!there || there.mine && !there.f) { if (d) this.map.set(k, d); else this.map.delete(k); } } // ours is newer
      this.mail = !!m.mail; this.boss = !!m.boss; this.guard(m); if (m.sats) this.sats = m.sats; this.online = true; this.tries = 0; this.onme?.(m.me || null); const first = !this.known; this.known = true; this.shout(null, first ? 'first' : 'all'); this.flush(); return;
    }
    if (m.k === 'rents') { this.lease(m); this.shout(null, 'rent'); return; } // somebody has rented a Beach plot
    if (m.k === 'guard') { this.guard(m); return; } // payments are down, or work again
    if (m.k === 'coil') { this.oncoil?.(m.v); return; } // how loud the server says the detector is
    if (m.k === 'said') { this.asks.get(String(m.id))?.(m); return; }
    if (m.k === 'people') { this.people = m.n; this.surfing = m.surf || {}; return; }
    if (m.k === 'surf') { this.onsurf?.(m); return; }
    if (m.k === 'castle') { const k = m.castle.p; if (m.castle.mine && this.wait.has(k)) return; this.map.set(k, this.mine(m.castle)); this.shout(k, 'castle'); return; }
    if (m.k === 'gone') { if (m.down) this.wait.delete(m.p); /* taken down, whatever was on its way */ const d = this.map.get(m.p); if (d?.mine && this.wait.has(m.p)) return; this.map.delete(m.p); this.shout(m.p, m.own ? 'cleared' : d?.mine ? 'removed' : 'gone'); return; } // own: we cleared it ourselves, on another phone
    const w = this.wait.get(m.p); if (!w || String(w.id) !== String(m.id)) { if (m.k === 'ok') this.shout(m.p, 'step'); return; } // answered, but it has changed since
    if (m.k === 'ok') { this.wait.delete(m.p); const d = this.map.get(m.p); if (d && m.t) { d.t = m.t - this.off; d.f = m.f ? m.f - this.off : 0; } this.shout(m.p, 'kept'); return; }
    if (m.k === 'no') {
      if (m.why === 'slow' || m.why === 'newer' || m.why === 'bad') { w.id = 0; this.sent.set(m.p, this.clock() + (m.why === 'slow' ? 10000 : 120000)); return; } // it stays on the phone, and is tried again
      this.wait.delete(m.p); if (m.why === 'finished' && m.castle?.mine) { this.map.set(m.p, this.mine(m.castle)); this.shout(m.p, 'kept'); return; } // we finished it, but never heard back
      if (m.castle) this.map.set(m.p, this.mine(m.castle)); else this.map.delete(m.p); this.shout(m.p, m.why);
    }
  }
  // Our castle, as it is now. Empty sand clears the plot.
  put(p, s, { done = 0, name = '', t = this.clock(), empty = false } = {}) {
    const k = id(p), was = this.map.get(k); if (empty) this.map.delete(k); else this.map.set(k, { p: k, s, t, f: done, n: name, mine: true });
    this.wait.set(k, { p: k, s, n: name, done: !!done, t, id: 0 }); if (!was || done || empty) this.sent.delete(k); this.flush(this.asleep);
  }
  forget(p) { this.map.delete(id(p)); } // the tide or a visitor had it; the server knows that by itself
  flush(now = false) {
    if (!this.online || this.ws?.readyState !== 1) return; const t = this.clock();
    for (const w of this.wait.values()) { if (w.id || !now && t < (this.sent.get(w.p) || 0) + GAP) continue; w.id = ++this.serial; this.sent.set(w.p, t); this.ws.send(JSON.stringify({ k: 'put', id: w.id, p: w.p, s: w.s, n: w.n, done: w.done, ago: Math.max(0, t - w.t) })); }
  }
}

// Nostr Connect (NIP-46): signing in with an app that holds the player's key, on this phone or another one. The key never comes here.
// The game and the app write to each other through relays, encrypted. One of them is our own server, which keeps a message for a few minutes: on an iPhone only one of the two is awake at a time.
import { between, lock, unlock, fresh, pubOf, sign, real, hex, random } from './nip44.js';
export const KIND = 24133, SIGNS = 22242, LASTS = 10 * 6e4, OTHERS = ['wss://relay.nsec.app', 'wss://relay.primal.net'];
const relayOk = u => { try { const r = new URL(u); return r.protocol === 'wss:' || r.protocol === 'ws:' && /^(localhost|127\.0\.0\.1)$/.test(r.hostname); } catch { return false; } };
// Reads a bunker:// link. Null if it is not one.
export function bunker(text) { const m = /^bunker:\/\/([0-9a-f]{64})\?(.+)$/i.exec(String(text).trim()); if (!m) return null; const q = new URLSearchParams(m[2]), relays = q.getAll('relay').filter(relayOk).slice(0, 5); return relays.length ? { signer: m[1].toLowerCase(), relays, secret: q.get('secret') || '' } : null; }
export class Connect {
  // was: a session to go on with, from saved(). from: what bunker() read. Without either, a new link is made for the player to open in the app.
  constructor({ relays, was, from, Socket = globalThis.WebSocket, clock = () => Date.now() }) {
    this.Socket = Socket; this.clock = clock; const k = was ? { secret: was.key, pub: pubOf(was.key) } : fresh(); this.key = k.secret; this.pub = k.pub; this.at = was?.at || clock(); this.relays = was?.relays || (from ? from.relays : relays); this.secret = was?.secret ?? (from ? from.secret : hex(random(16))); this.signer = was?.signer || from?.signer || ''; this.met = !!was?.met; this.asks = !!from;
    this.seen = new Set(); this.wait = new Map(); this.lines = new Map(); this.ready = new Promise((yes, no) => { this.yes = yes; this.stop = no; }); this.ready.catch(() => {}); if (this.met) this.yes();
  }
  saved() { return { key: this.key, at: this.at, relays: this.relays, secret: this.secret, signer: this.signer, met: this.met }; }
  get over() { return this.closed || this.clock() - this.at > LASTS; }
  link(site) { return `nostrconnect://${this.pub}?${this.relays.map(r => `relay=${encodeURIComponent(r)}`).join('&')}&secret=${this.secret}&perms=${encodeURIComponent(`sign_event:${SIGNS}`)}&name=${encodeURIComponent('Bitcoin Sandcastle')}&url=${encodeURIComponent(site)}`; }
  open() { for (const r of this.relays) this.line(r); if (this.asks && !this.met) this.ask('connect', [this.signer, this.secret, `sign_event:${SIGNS}`]).then(r => { if (r === 'ack' || this.secret && r === this.secret) this.meet(this.signer); else this.end('refused'); }, () => this.end('refused')); this.beat = setInterval(() => { if (this.over) this.end('late'); else for (const r of this.relays) this.line(r); }, 2500); this.beat?.unref?.(); }
  // Keeps a line to every relay. What was not answered yet is said again on a new line; the app knows it by its number.
  line(r) {
    const old = this.lines.get(r); if (this.closed || old && old.readyState < 2) return; let ws; try { ws = new this.Socket(r); } catch { return; } this.lines.set(r, ws);
    ws.onopen = () => { ws.send(JSON.stringify(['REQ', 'app', { kinds: [KIND], '#p': [this.pub], since: Math.floor(this.at / 1000) - 30 }])); for (const w of this.wait.values()) if (w.event) ws.send(JSON.stringify(['EVENT', w.event])); };
    ws.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'EVENT') this.hear(d[2]); } catch { /* not for us */ } }; ws.onerror = () => {};
  }
  meet(who) { if (this.met) return; this.signer = who; this.met = true; this.onmet?.(); this.yes(); }
  async hear(e) {
    if (this.closed || e?.kind !== KIND || this.seen.has(e.id) || this.signer && e.pubkey !== this.signer || !await real(e) || this.seen.has(e.id)) return; this.seen.add(e.id); let m; try { m = JSON.parse(await unlock(await between(this.key, e.pubkey), e.content)); } catch { return; }
    if (!this.met && !this.asks && m.result === this.secret) { this.meet(e.pubkey); return; } if (e.pubkey !== this.signer) return; const w = this.wait.get(m.id); if (!w) return; // only who knew the secret is listened to
    if (m.result === 'auth_url') { if (/^https:\/\//.test(m.error || '')) this.onurl?.(m.error); return; } this.wait.delete(m.id); if (m.error) w.no(new Error(m.error)); else w.yes(m.result);
  }
  ask(method, params) {
    const id = hex(random(8)); return new Promise((yes, no) => { const w = { yes, no }; this.wait.set(id, w); (async () => { const content = await lock(await between(this.key, this.signer), JSON.stringify({ id, method, params })); w.event = await sign(this.key, { kind: KIND, created_at: Math.floor(this.clock() / 1000), tags: [['p', this.signer]], content }); for (const ws of this.lines.values()) if (ws.readyState === 1) ws.send(JSON.stringify(['EVENT', w.event])); })().catch(no); });
  }
  async sign(event) { const e = JSON.parse(await this.ask('sign_event', [JSON.stringify(event)])); if (!await real(e)) throw new Error('not signed'); return e; }
  end(why = 'stopped') { if (this.closed) return; this.closed = true; clearInterval(this.beat); const e = new Error(why); this.stop(e); for (const w of this.wait.values()) w.no(e); this.wait.clear(); for (const ws of this.lines.values()) try { ws.close(); } catch { /* already */ } }
}

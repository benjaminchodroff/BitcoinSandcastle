// Your account, as this phone knows it: whether you are signed in, and your finds on their way to safety.
// Anything found while signed out, or without a connection, waits on the phone and is added later. Nothing is thrown away before the server has it.
import * as bag from '../comb/bag.js';
export class Account {
  constructor(shared, keep) {
    Object.assign(this, { shared, keep }); this.finds = null; this.ways = []; this.ears = [];
    shared.onme = me => { if (me) { this.learn(me); this.send(); } else if (shared.session) this.leave(); /* the server no longer knows this sign-in */ else this.tell(); };
  }
  get in() { return !!this.shared.session; }
  hear(f) { this.ears.push(f); } tell() { for (const f of this.ears) f(); }
  learn(me) { this.finds = me.finds; this.ways = me.ways; bag.kept(me.finds); for (const [h, b, i] of me.got) bag.gone(h, b, i); this.tell(); }
  leave() { this.shared.session = ''; this.keep.set('session', ''); this.finds = null; this.ways = []; bag.kept(null); this.tell(); }
  enter(r) { if (r.session) { this.shared.session = r.session; this.keep.set('session', r.session); this.learn(r.me); this.send(); } return r; }
  code(mail) { return this.shared.ask('code', { mail }); }
  async finish(mail, code) { return this.enter(await this.shared.ask('enter', { mail, code })); }
  get canNostr() { return typeof globalThis.nostr?.signEvent === 'function'; }
  async nostr() {
    const d = await this.shared.ask('dare'); if (d.no) return d; let event; try { event = await globalThis.nostr.signEvent({ kind: 22242, created_at: Math.floor((Date.now() + this.shared.off) / 1000), tags: [['relay', this.shared.url], ['challenge', d.dare]], content: 'Sign in to Bitcoin Sandcastle' }); } catch { return { no: 'unsigned' }; }
    return this.enter(await this.shared.ask('nostr', { event }));
  }
  async out() { const r = await this.shared.ask('out', { session: this.shared.session }); this.leave(); return r; }
  async forget() { const r = await this.shared.ask('forget'); if (r.out) this.leave(); return r; }
  // Sends what is waiting. Only what the server has answered for is taken off the list.
  async send() {
    if (!this.in || this.busy || !this.shared.online) return; const { items, old } = bag.waiting(); if (!items.length && !old) return; this.busy = true;
    const r = await this.shared.ask('save', { items: items.slice(0, 200), old }); this.busy = false; if (r.no === 'out') { this.leave(); return; } if (r.no) return; bag.sent(items.slice(0, 200), old, r.brought); this.learn(r.me); if (bag.waiting().items.length) this.send();
  }
}

// A phone can keep a page open for days. When a newer version of the game is on the website, load it, but only while nothing is going on.
// How it knows: the website says when the page was last published (Last-Modified). It looks every five minutes, and when the game is opened again.
// It reloads once for each version. Castles, finds and dives are saved as they change, so a reload loses nothing.
export const AGE = 11 * 6e4; // browsers may keep old files for ten minutes, so wait until all of them have the new ones
export class Fresh {
  // look: asks the website when the page was last published. idle: may we reload now?
  constructor({ look, idle, reload, clock = () => Date.now() }) { Object.assign(this, { look, idle, reload, clock }); this.first = 0; this.last = 0; this.next = 0; }
  async check() {
    const now = this.clock(); if (this.busy || now < this.next && !this.newer) return; if (now >= this.next) { this.busy = true; this.next = now + 5 * 6e4; try { const at = await this.look(); if (at) { this.first ||= at; if (at > this.first) this.newer = at; } } catch { /* no connection */ } this.busy = false; }
    if (this.newer && this.clock() - this.newer > AGE && this.idle()) { this.reload(); this.first = this.newer; this.newer = 0; }
  }
}
export function keepFresh(G) {
  const f = new Fresh({ look: async () => Date.parse((await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })).headers.get('Last-Modified')) || 0, idle: () => !(G.yard.open || G.walk.open || G.dive.open || G.surf.open || G.ui.open || document.activeElement?.tagName === 'INPUT' || G.shared.wait.size), reload: () => { const v = String(f.newer); try { if (sessionStorage.getItem('fresh') === v) return; sessionStorage.setItem('fresh', v); } catch { return; } location.reload(); } }); // once for each version, never in circles
  f.first = Date.parse(document.lastModified) || 0; f.check(); setInterval(() => f.check(), 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) f.check(); }); return f;
}

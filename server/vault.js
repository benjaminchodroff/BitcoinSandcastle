// The second database, for copies of the beach. It has nothing to do with the first one, so that a mistake there cannot reach it. See copies.js, and "If something is lost" in README.md.
import { DurableObject } from 'cloudflare:workers';
import { Copies } from './copies.js';
export class Vault extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.c = new Copies((s, ...a) => ctx.storage.sql.exec(s, ...a).toArray()); }
  put(...a) { this.c.put(...a); } done(...a) { return this.c.done(...a); } at(t) { return this.c.at(t); } castle(t, p) { return this.c.castle(t, p); } note(k, v) { return this.c.note(k, v); } first(id) { return this.c.first(id); } status() { return this.c.status(); }
  many(at) { return this.c.q('SELECT COUNT(*) AS n FROM copies WHERE at = ?', at)[0].n; }
  piece(at, i) { return this.c.q('SELECT t, body AS rows FROM copies WHERE at = ? AND i = ?', at, i)[0]; }
  // The drill for rewinding: writes one thing, then another, and goes back to the first. In an object of its own, never on the beach.
  async drill() { this.c.note('drill', 'first'); await this.ctx.storage.sync(); const mark = await this.ctx.storage.getCurrentBookmark(); this.c.note('drill', 'second'); await this.ctx.storage.sync(); await this.ctx.storage.onNextSessionRestoreBookmark(mark); this.ctx.abort('drill'); }
}

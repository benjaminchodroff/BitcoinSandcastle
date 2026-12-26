// The beach has moved to an address of its own. What a browser had saved at the old one is held here for a few minutes, while it goes from one page to the other. Fetched once, then gone. Never copied (copies.js).
export const WAIT = 10 * 6e4, MOST = 12e6, PART = 5e5, PER_NET = 20; // how long it waits; the most characters; in one row; moves an hour from one network
export class Moves {
  constructor(q) { this.q = q; q('CREATE TABLE IF NOT EXISTS moves (id TEXT, i INTEGER, at INTEGER, net TEXT, body TEXT, PRIMARY KEY (id, i))'); }
  tidy(now) { this.q("UPDATE moves SET body = '' WHERE at < ? AND body != ''", now - WAIT); this.q('DELETE FROM moves WHERE at < ?', now - 36e5); }
  put(id, text, net, now) {
    this.tidy(now); if (typeof text !== 'string' || !text || text.length > MOST) return false; let d; try { d = JSON.parse(text); } catch { return false; } if (!d || typeof d !== 'object' || Array.isArray(d) || Object.values(d).some(v => typeof v !== 'string')) return false;
    if (this.q('SELECT COUNT(DISTINCT id) AS n FROM moves WHERE net = ?', net)[0].n >= PER_NET) return false; for (let i = 0; i * PART < text.length; i++) this.q('INSERT INTO moves VALUES (?, ?, ?, ?, ?)', id, i, now, net, text.slice(i * PART, (i + 1) * PART)); return true;
  }
  take(id, now) { this.tidy(now); const t = this.q('SELECT body FROM moves WHERE id = ? ORDER BY i', String(id)).map(r => r.body).join(''); this.q("UPDATE moves SET body = '' WHERE id = ?", String(id)); return t; }
}

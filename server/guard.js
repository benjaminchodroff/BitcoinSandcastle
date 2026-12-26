// Is BTCPay there? If not, the lifeguard is off duty: the beach says so, and bids for Villas wait, because nobody could answer them.
// Two looks in a row must fail, so that one lost message does not bring a storm. One good look ends it.
export const CALM = 3 * 6e4, SOON = 2e4, STORM = 6e4, ALONE = 10 * 6e4; // between two looks: with players here, after the first failure, while it is down, and when only a bid waits
export class Guard {
  // api: BTCPay. villas: see villas.js. Everything is written down, because Cloudflare puts the server to sleep between two messages, and it then forgets.
  constructor(q, api, villas = null) { this.q = q; this.api = api; this.villas = villas; q('CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT)'); this.since = this.fact('guard off'); this.good = this.fact('guard good'); this.fails = this.fact('guard fails'); this.at = this.fact('guard at'); if (villas) villas.wait = () => this.fails > 0; }
  fact(k, v) { if (v === undefined) return +(this.q('SELECT v FROM facts WHERE k = ?', k)[0]?.v || 0); this.q('INSERT OR REPLACE INTO facts VALUES (?, ?)', k, String(v)); return v; }
  get off() { return this.since > 0; }
  // When to look next. 0: no need to.
  next(people, bids) { if (!this.api.ready || !people && !bids) return 0; return this.at + (this.fails === 1 ? SOON : people ? this.off ? STORM : CALM : ALONE); }
  // Asks BTCPay. True if the lifeguard has just gone, or has just come back.
  async look(clock = Date.now) {
    if (!this.api.ready || this.busy) return false; this.busy = true; const was = this.off;
    try {
      const up = await this.api.awake(), now = this.at = this.fact('guard at', clock()); if (up) { if (this.fails) this.villas?.longer(this.good || this.since || now, now); if (this.fails) this.fails = this.fact('guard fails', 0); if (this.since) this.since = this.fact('guard off', 0); this.good = this.fact('guard good', now); }
      else { if (this.fails < 2) this.fact('guard fails', ++this.fails); if (this.fails >= 2 && !this.since) this.since = this.fact('guard off', now); }
    } finally { this.busy = false; } return this.off !== was;
  }
}

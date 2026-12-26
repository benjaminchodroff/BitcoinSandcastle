// Talking to the owner's BTCPay Server, with its Greenfield API. The key and the address are secrets in Cloudflare: see BTCPAY.md.
// BTCPAY_KEY can only make invoices and look at them. Only give() lets sats go out, with a key of its own, BTCPAY_PAYOUT_KEY: a link to take a few hidden sats, once. See HIDDEN-SATS.md.
const KINDS = ['BTC-LN', 'BTC-LightningNetwork']; // what BTCPay calls Lightning: version 2, and before
const enc = new TextEncoder(), wait = 8000;
export class BTCPay {
  constructor(env, get = (...a) => fetch(...a)) {
    this.url = String(env.BTCPAY_URL || '').trim().replace(/\/+$/, ''); this.store = String(env.BTCPAY_STORE || '').trim(); this.key = String(env.BTCPAY_KEY || '').trim(); this.secret = String(env.BTCPAY_HOOK || '').trim(); this.get = get; this.payout = String(env.BTCPAY_PAYOUT_KEY || '').trim();
  }
  // Is it set up? Without all of these nothing is ever charged.
  get ready() { return /^https:\/\/[^/]+|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(this.url) && !!this.store && !!this.key; }
  get pays() { return this.ready && !!this.payout; }
  // Asks again once if BTCPay is slow or has just woken up. Not for giving sats away: that must never happen twice.
  async call(path, body, how = {}) { const first = Date.now(), r = await this.once(path, body, how); if (how.key || ![0, 502, 503, 504].includes(r.status) || Date.now() - first > 6000) return r; await new Promise(d => setTimeout(d, this.rest ?? 400)); return this.once(path, body, how); }
  // Answers { ok, status, body }. status 0: it could not be reached.
  async once(path, body, { method = body ? 'POST' : 'GET', key = this.key } = {}) {
    try { const r = await this.get(`${this.url}/api/v1/${path}`, { method, headers: { Authorization: `token ${key}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual', signal: AbortSignal.timeout(wait) }); let d = null; try { d = await r.json(); } catch { /* not from the API */ } return { ok: r.ok && !!d, status: r.status, body: d }; }
    catch (e) { return { ok: false, status: 0, body: null, why: String(e?.message || e) }; }
  }
  // Does it answer, and let us in? Being told to slow down counts as an answer.
  async awake() { const r = await this.once(`stores/${encodeURIComponent(this.store)}/invoices?take=1`); return r.ok || r.status === 429; }
  // Newer versions leave the store out of the path of a single invoice.
  async one(inv, more = '') { const id = encodeURIComponent(inv), r = await this.call(`invoices/${id}${more}`); return r.status === 404 ? this.call(`stores/${encodeURIComponent(this.store)}/invoices/${id}${more}`) : r; }
  // A Lightning invoice. Answers { inv, request }, or { no: why }.
  async invoice({ sats, id, text, minutes }) {
    const r = await this.call(`stores/${encodeURIComponent(this.store)}/invoices`, { amount: String(sats), currency: 'SATS', metadata: { orderId: id, itemDesc: text }, checkout: { paymentMethods: ['BTC-LN'], expirationMinutes: minutes, paymentTolerance: 0 } }); if (!r.ok || !r.body.id) return this.fail('invoice', r);
    const m = await this.one(r.body.id, '/payment-methods'), ln = m.ok && Array.isArray(m.body) && m.body.find(o => KINDS.includes(o.paymentMethodId || o.paymentMethod)), request = String(ln?.destination || '').toLowerCase(); if (!/^ln(bc|tb|bcrt|tbs)[0-9a-z]{50,1500}$/.test(request)) return m.ok ? this.fail('no Lightning in this store', m) : this.fail('payment method', m); return { inv: r.body.id, request };
  }
  // Is it paid? Asks BTCPay itself, and compares everything. 'paid', 'open', 'over', or 'down' if we cannot know.
  async state(inv, { id, sats }) {
    const r = await this.one(inv), d = r.body; if (!r.ok) return 'down'; if (d.id !== inv || d.storeId !== this.store || d.metadata?.orderId !== id || String(d.currency).toUpperCase() !== 'SATS' || Number(d.amount) !== sats) { this.fail('an invoice that is not ours', r); return 'over'; }
    return d.status === 'Settled' ? 'paid' : d.status === 'New' || d.status === 'Processing' ? 'open' : 'over';
  }
  // Sats to give away: a pull payment in BTCPay, which pays out once, up to this much. Answers { pull, link }, a link for wallets (LNURL-withdraw), or { no }.
  async give({ sats, id, until, name = 'Hidden sats', text = 'Found on the beach in Bitcoin Sandcastle' }) {
    const key = this.payout, r = await this.call(`stores/${encodeURIComponent(this.store)}/pull-payments`, { name: `${name} ${id.slice(0, 8)}`, description: text, amount: String(sats), currency: 'SATS', autoApproveClaims: true, expiresAt: Math.floor(until / 1000), payoutMethods: ['BTC-LN'] }, { key }); if (!r.ok || !r.body.id) return this.fail('pull payment', r);
    const l = await this.call(`pull-payments/${encodeURIComponent(r.body.id)}/lnurl`), link = String(l.body?.lnurlBech32 || '').toLowerCase().replace(/^lightning:/, ''); if (!l.ok || !/^lnurl1[0-9a-z]{30,600}$/.test(link)) { await this.close(r.body.id); return this.fail('no link for wallets', l); } return { pull: r.body.id, link };
  }
  // What has become of it: 'none' has taken it, it is on its way ('sent'), 'paid', or 'down' if we cannot know.
  async given(pull) { const r = await this.call(`pull-payments/${encodeURIComponent(pull)}/payouts`); if (!r.ok || !Array.isArray(r.body)) return 'down'; const l = r.body.filter(p => p.state !== 'Cancelled'); return !l.length ? 'none' : l.every(p => p.state === 'Completed') ? 'paid' : 'sent'; }
  // Nobody can take it any more. True if BTCPay says so.
  async close(pull) { const r = await this.call(`pull-payments/${encodeURIComponent(pull)}`, null, { method: 'DELETE', key: this.payout }); return r.status >= 200 && r.status < 300; }
  // Is the second key right? BTCPay tells every key what it may do.
  async purse() { if (!this.payout) return 'BTCPAY_PAYOUT_KEY is missing'; const r = await this.call('api-keys/current', null, { key: this.payout }); if (!r.ok) return r.status === 401 ? 'the payout key is wrong' : 'BTCPay cannot be reached'; const may = (r.body.permissions || []).map(String), has = p => may.some(m => m === p || m === `${p}:${this.store}`); return has('btcpay.store.cancreatepullpayments') && has('btcpay.store.canarchivepullpayments') ? 'on' : 'the payout key needs two permissions: create, and archive pull payments'; }
  fail(what, r) { console.log('btcpay:', what, r.status, r.why || r.body?.code || ''); return { no: 'down' }; }
  // For the owner, to see whether it is set up right: 'off', 'on', or what is wrong.
  async health() { if (!this.url && !this.store && !this.key) return 'off'; if (!this.ready) return 'something is missing: BTCPAY_URL, BTCPAY_STORE and BTCPAY_KEY are all needed, and the address starts with https://'; const r = await this.call(`stores/${encodeURIComponent(this.store)}/invoices?take=1`); return r.ok ? this.secret ? 'on' : 'on, but BTCPAY_HOOK is missing' : r.status === 401 ? 'the key is wrong' : r.status === 403 ? 'the key may not see this store' : r.status === 404 ? 'no such store or address' : r.status ? `BTCPay answers ${r.status}` : 'BTCPay cannot be reached'; }
  // Did BTCPay really send this? sig: the BTCPay-Sig header.
  async signed(text, sig) { const m = /^sha256=([0-9a-f]{64})$/i.exec(sig || ''); if (!m || !this.secret) return false; const key = await crypto.subtle.importKey('raw', enc.encode(this.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']); return crypto.subtle.verify('HMAC', key, Uint8Array.from(m[1].match(/../g), h => parseInt(h, 16)), enc.encode(text)); }
}

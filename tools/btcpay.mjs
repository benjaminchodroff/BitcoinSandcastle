// A pretend BTCPay Server for the tests. It answers like the Greenfield API does, and no money exists here.
// down: it does not answer. last(): the newest invoice. pay(): somebody has paid it. tell(): sends the webhook, signed like BTCPay does.
import { createServer } from 'node:http'; import { createHmac, randomUUID } from 'node:crypto';
export async function pretend(port, { store, key, secret, hook, payout }) {
  const all = new Map(), pulls = new Map(), me = { all, pulls, down: false, made: 0 };
  const json = (r, code, d) => { r.writeHead(code, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(d)); };
  const server = createServer((q, r) => { let t = ''; q.on('data', d => { t += d; }); q.on('end', () => {
    if (me.down) { r.writeHead(502); r.end('down'); return; } const as = q.headers.authorization; if (as !== `token ${key}` && as !== `token ${payout}`) return json(r, 401, { code: 'unauthenticated' }); const path = q.url.split('?')[0]; let m;
    if (path === '/api/v1/api-keys/current') return json(r, 200, { permissions: as === `token ${payout}` ? [`btcpay.store.cancreatepullpayments:${store}`, `btcpay.store.canarchivepullpayments:${store}`] : [] });
    if (path === `/api/v1/stores/${store}/pull-payments` && q.method === 'POST') { if (as !== `token ${payout}`) return json(r, 403, { code: 'missing-permission' }); const id = randomUUID().replaceAll('-', ''), d = { id, ...JSON.parse(t), archived: false, payouts: [] }; pulls.set(id, d); return json(r, 200, d); }
    if ((m = /^\/api\/v1\/pull-payments\/(\w+)(\/lnurl|\/payouts)?$/.exec(path)) && pulls.has(m[1])) { const d = pulls.get(m[1]); if (q.method === 'DELETE') { d.archived = true; r.writeHead(200); r.end(); return; } return json(r, 200, m[2] === '/lnurl' ? { lnurlBech32: 'lightning:LNURL1' + 'QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L'.repeat(3), lnurlUri: 'lnurlw://x' } : m[2] ? d.payouts : d); }
    if (path === `/api/v1/stores/${store}/invoices`) { if (q.method === 'GET') return json(r, 200, []); const b = JSON.parse(t), id = randomUUID().replaceAll('-', '').slice(0, 22); me.made++; const d = { id, storeId: store, amount: b.amount, currency: b.currency, metadata: b.metadata, status: 'New', additionalStatus: 'None', asked: b }; all.set(id, d); return json(r, 200, d); }
    if ((m = /^\/api\/v1\/invoices\/(\w+)(\/payment-methods)?$/.exec(path)) && all.has(m[1])) return json(r, 200, m[2] ? [{ paymentMethodId: 'BTC-LN', destination: 'lnbcrt10n1' + 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.repeat(8) }] : all.get(m[1])); json(r, 404, { code: 'invoice-not-found' });
  }); }); await new Promise(d => server.listen(port, d));
  me.collect = (d = [...pulls.values()].at(-1), state = 'Completed') => { d.payouts = [{ id: 'p', state }]; return d; }; // a wallet has taken it
  me.sign = text => 'sha256=' + createHmac('sha256', secret).update(text).digest('hex'); me.last = () => [...all.values()].at(-1);
  me.tell = (d, sig) => { const text = JSON.stringify({ type: 'InvoiceSettled', storeId: store, invoiceId: d.id }); return fetch(hook, { method: 'POST', headers: { 'BTCPay-Sig': sig || me.sign(text) }, body: text }).then(r => r.status); };
  me.pay = (d = me.last()) => { d.status = 'Settled'; return d; }; me.close = () => server.close(); return me;
}

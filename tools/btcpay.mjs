// A pretend BTCPay Server for the tests. It answers like the Greenfield API does, and no money exists here.
// down: it does not answer. last(): the newest invoice. pay(): somebody has paid it. tell(): sends the webhook, signed like BTCPay does.
import { createServer } from 'node:http'; import { createHmac, randomUUID } from 'node:crypto';
export async function pretend(port, { store, key, secret, hook }) {
  const all = new Map(), me = { all, down: false, made: 0 };
  const json = (r, code, d) => { r.writeHead(code, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(d)); };
  const server = createServer((q, r) => { let t = ''; q.on('data', d => { t += d; }); q.on('end', () => {
    if (me.down) { r.writeHead(502); r.end('down'); return; } if (q.headers.authorization !== `token ${key}`) return json(r, 401, { code: 'unauthenticated' }); const path = q.url.split('?')[0]; let m;
    if (path === `/api/v1/stores/${store}/invoices`) { if (q.method === 'GET') return json(r, 200, []); const b = JSON.parse(t), id = randomUUID().replaceAll('-', '').slice(0, 22); me.made++; const d = { id, storeId: store, amount: b.amount, currency: b.currency, metadata: b.metadata, status: 'New', additionalStatus: 'None', asked: b }; all.set(id, d); return json(r, 200, d); }
    if ((m = /^\/api\/v1\/invoices\/(\w+)(\/payment-methods)?$/.exec(path)) && all.has(m[1])) return json(r, 200, m[2] ? [{ paymentMethodId: 'BTC-LN', destination: 'lnbcrt10n1' + 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.repeat(8) }] : all.get(m[1])); json(r, 404, { code: 'invoice-not-found' });
  }); }); await new Promise(d => server.listen(port, d));
  me.sign = text => 'sha256=' + createHmac('sha256', secret).update(text).digest('hex'); me.last = () => [...all.values()].at(-1);
  me.tell = (d, sig) => { const text = JSON.stringify({ type: 'InvoiceSettled', storeId: store, invoiceId: d.id }); return fetch(hook, { method: 'POST', headers: { 'BTCPay-Sig': sig || me.sign(text) }, body: text }).then(r => r.status); };
  me.pay = (d = me.last()) => { d.status = 'Settled'; return d; }; me.close = () => server.close(); return me;
}

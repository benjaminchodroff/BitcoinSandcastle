// Where paying will happen. The buttons and the sheet are in place; nothing is wired yet, and no sats move.
// To wire it: make `ready` true, and have `invoice` ask the server for a Lightning invoice. The rest of the game only calls ask().
import { icon, pic } from '../build/icons.js';
export const ready = false;
async function invoice() { throw new Error('Payments are not open yet.'); } // (order) => { request, id }: from the server, which talks to BTCPay
export const BOLT = '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 14h6l-1 8 9-12h-6z"/></svg>';
let el;
// order: { what, note, sats, bid }. bid: the player types the amount, `sats` or more.
export function ask(order) {
  el ||= document.body.appendChild(Object.assign(document.createElement('section'), { id: 'pay', className: 'panel', hidden: true })); const b = order.bid;
  el.innerHTML = `<button class="x" data-pay="close" aria-label="Close">×</button><h2></h2><p class="note"></p><label ${b ? '' : 'hidden'}>Your bid, in sats<input type="number" inputmode="numeric" step="1"></label><div class="sats" ${b ? 'hidden' : ''}></div><button class="go" data-pay="pay" aria-label="Pay with Lightning" title="Pay with Lightning">${BOLT}${icon('done')}</button><button class="plain" data-pay="wallet" ${pic('wallet', 'Connect wallet')}</button><p class="said" role="status"></p>`;
  const $ = q => el.querySelector(q), sats = $('input'), say = t => { $('.said').textContent = t; }; $('h2').textContent = order.what; $('.note').textContent = order.note || ''; $('.sats').textContent = order.sats ? `${order.sats.toLocaleString('en')} ${order.sats === 1 ? 'sat' : 'sats'}` : ''; sats.min = sats.value = order.sats || 1;
  el.onclick = async e => { const k = e.target.closest('[data-pay]')?.dataset.pay; if (k === 'close') el.hidden = true; else if (k === 'wallet') say('Wallets are not open yet.'); else if (k === 'pay') { if (b && !(Number.isInteger(+sats.value) && +sats.value >= +sats.min)) { say(`At least ${sats.min}, in whole sats.`); return; } try { await invoice({ ...order, sats: b ? +sats.value : order.sats }); } catch (err) { say(err.message); } } };
  el.hidden = false;
}
export const close = () => { if (el) el.hidden = true; };

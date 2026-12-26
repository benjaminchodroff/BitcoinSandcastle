// The sheet for paying. The server makes the Lightning invoice, through the owner's BTCPay Server, and says when it is paid.
// Renting a Beach plot and the board work like this. Bids are not open yet.
import { icon, pic } from '../build/icons.js';
import { picture } from './qr.js';
export const BOLT = '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 14h6l-1 8 9-12h-6z"/></svg>', POLL = 3000;
const SAID = { closed: 'Not open yet.', down: 'Lifeguard off duty: payments are down. Nothing was charged.', line: 'No connection. Nothing was charged.', taken: 'Somebody has just rented it.', held: 'Somebody is paying for it right now. Try again in a few minutes.', rented: 'Somebody has already rented it.', early: 'It is too early to renew.', out: 'Sign in first.', built: 'Somebody has a castle there.', tide: 'The water comes too soon. Try again after high tide.', often: 'Too many invoices. Try again later.' };
let el, turn = 0;
// order: { what, note, sats, bid, buy, paid }. bid: the player types the amount, `sats` or more.
// soon: why it cannot be paid for yet. buy(): asks the server for an invoice, { pay, request, sats, due } or { no }. look(pay): { state }. paid(): it is ours.
export function ask(order) {
  const mine = ++turn; el ||= document.body.appendChild(Object.assign(document.createElement('section'), { id: 'pay', className: 'panel', hidden: true })); const b = order.bid, show = n => `${n.toLocaleString('en')} ${n === 1 ? 'sat' : 'sats'}`;
  el.innerHTML = `<button class="x" data-pay="close" aria-label="Close">×</button><h2></h2><label ${b ? '' : 'hidden'}><span>sats</span><input aria-label="Your bid, in sats" type="number" inputmode="numeric" step="1"></label><div class="sats" ${b ? 'hidden' : ''}></div><p class="why"></p><div class="bill"></div><button class="go" data-pay="pay">${BOLT} Pay with Lightning</button><p class="said" role="status"></p>`;
  const $ = q => el.querySelector(q), sats = $('input'), say = t => { $('.said').textContent = t; }; $('h2').textContent = order.what; $('.why').textContent = order.note || ''; $('.sats').textContent = order.sats ? show(order.sats) : ''; sats.min = sats.value = order.sats || 1; let bill = null;
  const busy = on => { const go = $('.go'); go.disabled = on; go.classList.toggle('busy', on); go.setAttribute('aria-busy', on); go.innerHTML = on ? '<i class="spin" aria-hidden="true"></i> Loading…' : `${BOLT} Pay with Lightning`; };
  const pay = async () => {
    if ($('.go').disabled) return; // one invoice at a time, however often it is pressed
    if (b && !(Number.isInteger(+sats.value) && +sats.value >= +sats.min)) { say(`At least ${show(+sats.min)}.`); return; } if (!order.buy) { say(order.soon || SAID.closed); return; } const go = $('.go'); busy(true); say('Getting your invoice. This can take a few seconds.'); const r = await order.buy().catch(() => ({ no: 'line' })); if (mine !== turn) return; busy(false); if (r.no) { say(SAID[r.no] || SAID.down); return; }
    bill = r; $('.sats').textContent = show(r.sats); $('.bill').innerHTML = `<a class="wallet go" href="lightning:${r.request}" ${pic('wallet', 'Open wallet')}</a><button class="plain" data-pay="copy" ${pic('copy', 'Copy')}</button>${picture(r.request)}`; go.hidden = true; watch(r);
  };
  const watch = async r => {
    const left = () => Math.max(0, Math.ceil((r.due - (order.clock?.() ?? Date.now())) / 1000)), tick = setInterval(() => { if (mine !== turn || bill !== r) return; say(left() ? `Waiting for your payment. ${Math.floor(left() / 60)}:${String(left() % 60).padStart(2, '0')} left` : 'Checking…'); }, 500); if (globalThis.webln) try { await webln.enable(); await webln.sendPayment(r.request); } catch { /* another way, then */ }
    for (let after = 0; after < 25;) { await new Promise(done => setTimeout(done, POLL)); const s = (await order.look(r.pay)).state; if (s === 'paid') { clearInterval(tick); if (mine === turn && !el.hidden) { $('.bill').innerHTML = '<div class="paid" role="img" aria-label="Paid">✓</div>'; say('Paid. It is yours!'); setTimeout(() => { if (mine === turn && !el.hidden) { el.hidden = true; order.paid?.(); } }, 1400); } return; } if (s === 'owed') { clearInterval(tick); if (mine === turn) say(`Paid too late: somebody else has it. The owner of the beach owes you ${show(r.sats)}. Payment ${r.pay.slice(0, 8)}.`); return; } if (s === 'over' || !left()) { after++; if (s === 'over') break; } } // it goes on looking for a while, also when the sheet is closed
    clearInterval(tick); if (mine === turn && bill === r) { bill = null; $('.bill').innerHTML = ''; $('.go').hidden = false; busy(false); $('.sats').textContent = order.sats ? show(order.sats) : ''; say('The invoice has run out. Nothing was charged.'); }
  };
  el.onclick = async e => { const k = e.target.closest('[data-pay]')?.dataset.pay; if (k === 'close') el.hidden = true; else if (k === 'pay') pay(); else if (k === 'copy' && bill) try { await navigator.clipboard.writeText(bill.request); e.target.closest('button').textContent = 'Copied'; } catch { /* the QR code is there */ } };
  if (order.soon) say(order.soon); el.hidden = false; // what cannot be paid for yet says so at once
}
export const close = () => { if (el) el.hidden = true; };

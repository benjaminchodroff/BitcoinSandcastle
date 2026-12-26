// Villas: what their card says, what can be paid for, and the sats that come back. The rules are on the server (server/villas.js).
import { ask } from '../pay/pay.js';
import { line, pic } from '../build/icons.js';
import { collect } from '../comb/claim.js';
const sats = n => `${n.toLocaleString('en')} ${n === 1 ? 'sat' : 'sats'}`, id = p => `powder:${p.n}`, clock = G => Date.now() + G.shared.off;
const left = (t, G) => { const m = Math.max(0, Math.round((t - clock(G)) / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const refund = (p, G) => G.shared.villas.back.find(b => b.p === id(p));
// The lines about who owns it and what it costs.
export function lines(p, G) {
  const S = G.shared, V = S.villas, v = S.villa(p), b = v?.bid, back = refund(p, G); if (!S.known) return line('bid', 'Highest bidder owns it');
  const own = !v ? G.account.in ? V.free ? line('key', 'Free', 'your first Villa') : line('bid', 'One Villa is free. This one costs', `from ${sats(V.start)}`) : line('key', 'Free', 'sign in first') : v.mine ? line('key', 'Yours', v.price ? sats(v.price) : 'free') : line('key', 'Somebody owns it', v.price ? sats(v.price) : '');
  return own + (b ? b.mine ? line('bid', `Your bid: ${sats(b.sats)}. Decided in`, left(b.until, G)) : v.mine ? line('bid', `Somebody has bid ${sats(b.sats)}. ${b.late > clock(G) ? `Pay ${sats(b.pay)} to keep it. Time left` : 'It goes to them in'}`, left(b.late > clock(G) ? b.late : b.until, G)) : line('bid', `Bid of ${sats(b.sats)}. Decided in`, left(b.until, G)) : v && !v.mine && V.bids ? v.after > clock(G) ? line('clock', 'Next bid in', left(v.after, G)) : line('bid', 'Next bid', `from ${sats(v.least)}`) : '') + (back ? line('wallet', 'Your bid comes back', sats(back.n)) : '');
}
// The button for paying, or null if there is nothing to pay for now.
export function payFor(p, G) {
  const S = G.shared, V = S.villas, v = S.villa(p), b = v?.bid, back = refund(p, G); if (!S.known) return null; if (back) return { icon: 'wallet', text: `Get ${sats(back.n)}`, plain: true, run: () => collect(G, { id: back.id, n: back.n, link: back.link, until: back.until, refund: true }) };
  if (v?.mine) return b && b.late > clock(G) ? { icon: 'key', text: 'Keep it', run: () => pay(p, G, { what: `Keep Villa #${p.n}`, note: 'You pay the difference to the bid. The bidder gets their sats back.', sats: b.pay }) } : !b && S.mail && G.account.in ? { icon: 'mail', text: 'Alerts', plain: true, run: () => alerts(G) } : null;
  if (!v) return V.free || !G.account.in ? null : { icon: 'bid', text: 'Get it', run: () => pay(p, G, { what: `Villa #${p.n}`, note: `At least ${sats(V.start)}. The more you pay, the more others must bid.`, sats: V.start, bid: true }) };
  if (!V.bids || b || v.after > clock(G)) return null; return { icon: 'bid', text: 'Bid', run: () => !G.account.in ? G.signIn.open({}) : pay(p, G, { what: `Bid for Villa #${p.n}`, note: `At least ${sats(v.least)}. The owner has 24 hours to match it. If they do, you get your sats back. If not, the Villa is yours.`, sats: v.least, bid: true }) };
}
const pay = (p, G, more) => ask({ ...more, ...(G.shared.payable ? { clock: () => clock(G), buy: n => G.shared.ask('rent', { p: id(p), sats: n }), look: d => G.shared.ask('paid', { pay: d }), done: /^Bid/.test(more.what) ? 'Paid. Your bid stands for 24 hours.' : undefined, paid: () => { if (!/^Bid/.test(more.what) && !G.yard.open) G.yard.enter(p); } } : {}) });
export const bid = (p, G) => payFor(p, G)?.run();
// An email when somebody bids, for owners who want one.
function alerts(G) {
  document.getElementById('alerts')?.remove(); const el = document.createElement('section'), on = G.shared.villas.alert; el.id = 'alerts'; el.className = 'panel'; el.setAttribute('role', 'dialog');
  el.innerHTML = `<button class="x" aria-label="Close">×</button><h2>Alerts</h2><p>${on ? 'You get an email when somebody bids for one of your Villas.' : 'Get an email when somebody bids for one of your Villas. You then have 24 hours to keep it. Your address is kept only for this.'}</p><form>${on ? '' : '<input type="email" autocomplete="email" required aria-label="Email" placeholder="The address you sign in with">'}<button class="go" ${pic('mail', on ? 'Stop the emails' : 'Email me')}</button></form><p class="said" role="status"></p>`; document.body.append(el);
  const say = t => { el.querySelector('.said').textContent = t; }; el.querySelector('.x').onclick = () => el.remove(); el.querySelector('form').onsubmit = async e => { e.preventDefault(); const r = await G.shared.ask('alert', { mail: on ? '' : el.querySelector('input').value }); if (r.ok) { el.querySelector('form').remove(); say(on ? 'Stopped.' : 'Done. We will email you.'); } else say(r.no === 'mail' ? 'Use the address you sign in with. If you use Nostr, add your email under Account first.' : 'That did not work. Try again.'); };
}
// When the game opens: is there a Villa that needs its owner, or a bid that comes back?
export const urgent = G => { const V = G.shared.villas; for (const v of V.list.values()) if (v.mine && v.bid && v.bid.late > clock(G)) return v.p; return V.back[0]?.p || ''; };

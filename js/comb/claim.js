// Taking the sats you have dug up: first Cloudflare makes sure that you are a person, then your wallet collects them. The server decides both (server/hoard.js).
import { icon, pic } from '../build/icons.js';
import { picture } from '../pay/qr.js';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', PRETEND = '1x00000000000000000000AA', POLL = 3000; // Cloudflare's key for testing: it always says yes, and proves nothing
const WHY = { person: 'That did not work. Try again.', down: 'The sats cannot be sent right now. They wait for you under Finds.', line: 'No connection. They wait for you under Finds.', gone: 'These are no longer here.', closed: 'Not open yet.', wait: 'One moment. Try again.', slow: 'Slow down a little.', out: 'You were signed out. Sign in again to take them.', script: 'The check did not load. A blocker may stop it. They wait for you under Finds.' };
const sats = n => `${n.toLocaleString('en')} ${n === 1 ? 'sat' : 'sats'}`;
let coming; const turnstile = () => coming ||= new Promise((yes, no) => { if (globalThis.turnstile) { yes(globalThis.turnstile); return; } const s = document.createElement('script'), late = setTimeout(() => fail(), 15000), fail = () => { clearTimeout(late); coming = null; s.remove(); no(new Error('script')); }; s.src = SCRIPT; s.async = true; s.onerror = fail; s.onload = () => { clearTimeout(late); if (globalThis.turnstile) yes(globalThis.turnstile); else fail(); }; document.head.append(s); });
let turn = 0;
// find: { id, n, until, link }. test: a pretend one from the testing panel; nothing is asked of the server. Answers when the sheet is closed: true if the sats are on their way.
export function collect(G, find, test = false) {
  document.getElementById('claim')?.remove(); const mine = ++turn, el = document.createElement('section'); el.id = 'claim'; el.className = 'panel'; el.setAttribute('role', 'dialog'); document.body.append(el); let widget = null, won = false, end; const done = new Promise(r => { end = r; }), alive = () => mine === turn && el.isConnected;
  el.innerHTML = `<button class="x" aria-label="Close">×</button><h2>${find.refund ? `Your ${sats(find.n)} back` : find.sold ? `Your ${sats(find.n)}` : `You found ${sats(find.n)}!`}</h2><p class="why"></p><div class="ask"></div><div class="bill"></div><p class="said" role="status"></p>`; const $ = q => el.querySelector(q), say = t => { $('.said').textContent = t; }, unhook = () => { if (widget !== null) try { globalThis.turnstile.remove(widget); } catch { /* gone */ } widget = null; };
  const close = () => { unhook(); el.remove(); end(won); };
  const paid = () => { won = true; $('.why').textContent = ''; $('.bill').innerHTML = '<div class="paid" role="img" aria-label="Paid">✓</div>'; say(`${sats(find.n)} on the way to your wallet.`); };
  const watch = async () => { while (alive() && !won) { await new Promise(r => setTimeout(r, POLL)); if (!alive()) return; const r = await G.shared.ask(...find.refund ? ['refunded', { bid: find.id }] : ['took', { find: find.id }]); if (r.me) G.account.learn(r.me); if (r.state === 'sending' || r.state === 'paid') { G.shared.sats.mine = G.shared.sats.mine.filter(d => d.id !== find.id); paid(); } else if (r.state === 'gone') { say(WHY.gone); return; } } };
  const show = link => {
    unhook(); $('.ask').innerHTML = ''; if (test) { $('.why').textContent = 'Pretend sats, for testing. With real ones, your wallet would open here.'; return; } const h = Math.max(1, Math.round((find.until - Date.now() - G.shared.off) / 36e5)), d = Math.floor(h / 24);
    $('.why').textContent = `Take them with a Lightning wallet within ${d > 1 ? `${d} days` : `${h} ${h === 1 ? 'hour' : 'hours'}`}.`; $('.bill').innerHTML = `<a class="wallet go" href="lightning:${link}" ${pic('wallet', 'Open wallet')}</a><button class="plain" ${pic('copy', 'Copy')}</button>${picture(link)}`; say('Waiting for your wallet…'); watch();
    $('.plain').onclick = async e => { try { await navigator.clipboard.writeText(link); e.target.closest('button').textContent = 'Copied'; } catch { /* the QR code is there */ } };
  };
  const ask = async () => {
    $('.why').textContent = 'First, a quick check that you are a person.'; say('Loading the check…'); let T; try { T = await turnstile(); } catch { if (alive()) say(WHY.script); return; } if (!alive()) return; say(''); let busy = false;
    widget = T.render($('.ask'), { sitekey: test ? PRETEND : G.shared.sats.site, action: 'sats', cData: find.id, theme: 'light', size: 'flexible', 'error-callback': () => { if (alive()) say(WHY.script); return true; },
      callback: async token => { if (busy || !alive()) return; busy = true; if (test) { show(''); return; } say('One moment…'); const r = await G.shared.ask('claim', { find: find.id, token }); busy = false; if (!alive()) return; if (r.no) { say(WHY[r.no] || WHY.down); if (['person', 'wait'].includes(r.no)) T.reset(widget); return; } Object.assign(find, r.find); const m = G.shared.sats.mine.find(d => d.id === find.id); if (m) Object.assign(m, r.find); show(find.link); } });
  };
  // The sats of a bid that did not win. They are the player's own, so no captcha.
  const refund = async () => { say('One moment…'); const r = await G.shared.ask('refund', { bid: find.id }); if (!alive()) return; if (r.no) { say(r.no === 'gone' ? WHY.gone : 'The sats cannot be sent right now. They are kept for you. Try again later.'); return; } Object.assign(find, r.refund); show(find.link); };
  $('.x').onclick = close; if (find.link) show(find.link); else if (find.refund) refund(); else ask(); return done;
}
// The finds that wait to be taken, as buttons for the bag.
export const waiting = l => l.map(d => `<button type="button" class="go pay" data-sats="${d.id}">${icon('wallet')} Take your ${sats(d.n)}</button>`).join('');

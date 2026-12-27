// Signing in: one sheet for the whole game, used by castles, the walk, surfing and the board for rent. To change how signing in looks or works, change it here.
// Anywhere else only shows accountRow(), or calls signIn.open(). You sign in once: it holds for everything, and this browser remembers it.
import { pic, icon } from '../build/icons.js';
import { picture } from '../pay/qr.js';
const KEEP = 'signing'; // a sign-in that waits for the app, in case the phone lets go of the page meanwhile
const WHY = { address: 'Check the address.', often: 'Too many codes. Try again in an hour.', full: 'No more emails today. Try again tomorrow.', unsent: 'The email could not be sent. Try later.', closed: 'Signing in by email is not set up yet.', old: 'That code is too old. Ask for a new one.', wrong: 'Wrong code.', other: 'This belongs to another account.', signature: 'The signature is not right.', unsigned: 'Not signed.', slow: 'Slow down a little.', line: 'No connection. Try again later.', out: 'You were signed out.', late: 'That took too long. Try again.', refused: 'The app said no.', bunker: 'That is not a bunker link. It starts with bunker://' };
const GAIN = 'Your castles, finds, scores and board are yours in every browser you sign in with.';
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export class SignIn {
  constructor(G) {
    const account = this.A = G.account; this.G = G; const el = this.el = document.createElement('section'); el.id = 'signin'; el.className = 'panel'; el.hidden = true; document.body.append(el); this.reset();
    el.addEventListener('click', e => { if (e.target.closest('.x')) { this.close(); return; } const b = e.target.closest('button[data-a]'); if (b) this.act(b.dataset.a); else if (e.target.closest('a[data-a=signer]')) this.tapped(); });
    el.addEventListener('submit', e => { e.preventDefault(); const v = el.querySelector('input').value.trim(); if (this.step === 'app') { this.bunker(v); return; } if (this.step === 'code') this.run(() => this.A.finish(this.mail, v), 'start'); else { this.mail = v; this.run(() => this.A.code(v), 'code').then(() => { if (this.step === 'code') el.querySelector('input')?.focus(); }); } });
    account.hear(() => { if (!el.hidden && this.step !== 'app') this.draw(); });
    try { const was = JSON.parse(sessionStorage.getItem(KEEP)); if (was && Date.now() - was.at < 9 * 6e4 && !account.in) { this.open(); this.app({ was }); } else sessionStorage.removeItem(KEEP); } catch { /* nothing was waiting */ }
  }
  reset() { this.link?.end(); this.link = null; this.step = 'start'; this.mail = this.said = ''; this.busy = false; }
  // why: what it is for, if something needs it. then: goes on with that once signed in.
  open({ why = '', then = null } = {}) { if (then && this.A.in) { then(); return; } this.reset(); this.why = why; this.then = then; this.el.hidden = false; this.draw(); }
  close() { this.el.hidden = true; this.then = null; if (this.step === 'app') { this.forget(); this.reset(); } }
  // The signer app was asked for. If the page is still here after a moment, or back without an answer, say what may be wrong:
  // Primal on an iPhone shows links on top of itself, and cannot show its approval over the page it has open there.
  tapped() {
    const L = this.link, late = ms => setTimeout(() => { if (this.link === L && !this.met && !document.hidden) { this.lost = true; this.draw(); } }, ms); late(4000);
    const back = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', back); late(8000); }; document.addEventListener('visibilitychange', back);
  }
  forget() { try { sessionStorage.removeItem(KEEP); } catch { /* private */ } }
  act(a) {
    if (a === 'nostr') { if (this.A.canNostr) this.run(() => this.A.nostr(), 'start'); else this.app(); }
    else if (a === 'copy') navigator.clipboard?.writeText(this.uri).then(() => { this.said = 'Copied. Paste it in your signer app.'; this.draw(); }, () => {}); else if (a === 'site') navigator.clipboard?.writeText(location.origin + location.pathname).then(() => { this.said = 'Copied. Paste it in your browser.'; this.draw(); }, () => {}); else if (a === 'qr') { this.code = !this.code; this.draw(); }
    else if (a === 'back') { this.forget(); this.link?.end(); this.link = null; this.busy = false; this.step = this.A.in ? 'add' : 'start'; this.said = ''; this.draw(); } else if (a === 'add') { this.step = 'add'; this.draw(); }
    else if (a === 'out') this.run(() => this.A.out(), 'start'); else if (a === 'forget') { if (this.step === 'sure') this.run(() => this.A.forget(), 'start'); else { this.step = 'sure'; this.draw(); } }
  }
  // No signer in this browser: an app that holds the key does it, here or on another phone. how: { was } to go on with one, or { from } a bunker link.
  async app(how = {}) {
    const old = this.link; this.link = null; old?.end(); this.said = ''; this.step = 'app'; this.met = this.lost = false; this.url = ''; this.uri = ''; this.code = !matchMedia('(pointer: coarse)').matches; this.draw(); let C; try { C = await import('../net/connect.js'); } catch { this.said = WHY.line; this.draw(); return; }
    if (this.step !== 'app') return; const S = this.A.shared, L = this.link = new C.Connect({ relays: [`${S.url}/relay`, .../^wss:/.test(S.url) ? C.OTHERS : []], ...how }), keep = () => { try { sessionStorage.setItem(KEEP, JSON.stringify(L.saved())); } catch { /* private */ } }; const known = await this.A.patient('link', { pub: L.pub }); if (this.link !== L) return; if (known.no) { this.said = WHY[known.no] || WHY.line; this.draw(); return; }
    this.uri = how.from ? '' : L.link(location.origin + location.pathname); this.met = L.met; L.onmet = () => { this.met = true; keep(); this.draw(); }; L.onurl = u => { this.url = u; this.draw(); }; keep(); L.open(); this.draw();
    let r; try { await L.ready; r = await this.A.nostr(e => L.sign(e)); } catch (e) { r = { no: WHY[e.message] ? e.message : 'late' }; } if (this.link !== L) return; L.end(); this.link = null; this.forget(); this.said = r.no ? WHY[r.no] || 'That did not work.' : ''; this.step = r.no && this.A.in ? 'add' : 'start'; const go = this.then; if (!r.no && go) { this.close(); go(); return; } this.draw();
  }
  async bunker(text) { const { bunker } = await import('../net/connect.js'), from = bunker(text); if (from) this.app({ from }); else { this.said = WHY.bunker; this.draw(); } }
  waiting() {
    const wait = t => `<p class="wait"><i class="spin" aria-hidden="true"></i> ${t}</p>`, back = `<div class="btns"><button type="button" data-a="back" ${pic('back', 'Back')}</button></div>`; if (this.url) return `<p>Your signer wants you to confirm on its page.</p><a class="go" href="${esc(this.url)}" target="_blank" rel="noopener noreferrer">Open that page</a>${wait('Waiting for you…')}${back}`;
    if (this.met) return `${wait('Connected. Approve signing in, in your signer app.')}${back}`; if (!this.uri) return `${wait(this.link ? 'Asking your signer…' : 'Loading…')}${back}`;
    const mail = this.A.shared.mail && !this.A.ways.includes('mail'), lost = this.lost ? `<div class="lost" role="status"><p><b>Did nothing happen?</b> If you opened the game from inside Primal or another app, that app cannot show its approval on top of this page.</p><p>Close this page and open the game in your own browser, such as Safari or Chrome.${mail ? ' New here? You can also sign in by email. That is an account of its own.' : ''}</p><div class="btns">${mail ? `<button type="button" data-a="back" ${pic('mail', 'Use email')}</button>` : ''}<button type="button" data-a="site" ${pic('copy', 'Copy address')}</button></div></div>` : '';
    return `<p>Approve it in your signer app, then come back here. Your key stays in the app.</p><a class="go" data-a="signer" href="${esc(this.uri)}">Open signer app</a>${lost}${this.code ? picture(this.uri, true) : ''}<div class="btns"><button type="button" data-a="qr" ${pic('image', this.code ? 'Hide QR code' : 'QR code')}</button><button type="button" data-a="copy" ${pic('copy', 'Copy link')}</button></div>${wait('Waiting for your approval…')}<details${this.paste ? ' open' : ''}><summary>I have a bunker link</summary><form><label for="signBunker">Paste it here</label><input id="signBunker" name="bunker" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="bunker://…"><button class="go" ${pic('enter', 'Connect')}</button></form></details><p class="fine">No signer app yet? Try Amber on Android, or Clave or Primal on an iPhone.</p>${back}`;
  }
  async run(f, next) {
    if (this.busy) return; this.busy = true; this.said = ''; this.draw(); const was = this.A.in, r = await f(); this.busy = false; this.said = r.no ? WHY[r.no] || 'That did not work.' : ''; if (!r.no) this.step = next; else if (r.no === 'old') this.step = this.A.in ? 'add' : 'start';
    if (!r.no && r.session && !was) { const go = this.then; if (go) { this.close(); go(); return; } } this.draw();
  }
  draw() {
    const { el, A, step } = this, S = A.shared, had = el.querySelector('input'), typed = had?.value, on = had && document.activeElement === had, mail = S.mail && !A.ways.includes('mail'), key = !A.ways.includes('nostr');
    const nostr = key ? `<button type="button" data-a="nostr" ${pic('key', 'Nostr')}</button>` : '', by = mail ? `<form><label for="signMail">Email</label><input id="signMail" name="mail" type="email" placeholder="name@example.com" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="send"><button class="go" ${pic('mail', 'Send me a code')}</button></form>${nostr ? `<p class="or">or</p>` : ''}` : S.online && !S.mail && !A.ways.includes('mail') ? `<p class="fine">${WHY.closed}</p>` : '';
    const code = `<form><label for="signCode">The code we sent to ${esc(this.mail)}</label><input id="signCode" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" enterkeyhint="go"><button class="go" ${pic('enter', A.in ? 'Add email' : 'Sign in')}</button><button type="button" data-a="back" ${pic('back', 'Other address')}</button></form>`;
    this.paste = !!el.querySelector('details')?.open; const ways = step === 'app' ? this.waiting() : step === 'code' ? code : by + nostr, said = `<p class="said" role="status">${esc(this.said)}</p>`, x = '<button class="x" aria-label="Close">×</button>';
    if (A.in) el.innerHTML = `${x}<h2>Signed in</h2><p>${GAIN}</p><p class="fine">With ${A.ways.map(w => w === 'mail' ? 'email' : 'Nostr').join(' and ')}. This browser remembers it.</p>${['code', 'add', 'app'].includes(step) ? ways : ''}${said}<div class="btns">${step === 'start' && (mail || key) ? `<button data-a="add" ${pic('plus', mail ? 'Add email' : 'Add Nostr')}</button>` : ''}<button data-a="out" ${pic('leave', 'Sign out')}</button><button data-a="forget" ${pic('clear', step === 'sure' ? this.G?.ad?.mine ? 'Delete, and end my rental' : 'Really delete it all' : 'Delete account')}</button></div>`;
    else el.innerHTML = `${x}<h2>${step === 'app' ? 'Sign in with Nostr' : 'Sign in'}</h2>${step === 'app' ? '' : `<p>${esc(this.why || GAIN)}</p>`}${S.online || step === 'app' ? ways : `<p>${WHY.line}</p>`}${said}`;
    const now = el.querySelector('input'); if (now && typed && had.name === now.name) now.value = typed; if (now && on) now.focus(); if (step !== 'app') for (const b of el.querySelectorAll('button')) b.disabled = this.busy;
  }
}
// The one line that other sheets show: whether you are signed in, and a button to the sheet above.
export function accountRow(el, G, why = GAIN) {
  el.className = 'account'; const draw = () => { const A = G.account; el.innerHTML = `<p>${A.in ? `<b class="ok">${icon('done')}</b> Signed in` : esc(why)}</p><button type="button" ${pic(A.in ? 'more' : 'key', A.in ? 'Account' : 'Sign in')}</button>`; };
  el.addEventListener('click', e => { if (e.target.closest('button')) G.signIn.open({}); }); G.account.hear(draw); draw(); return { draw };
}

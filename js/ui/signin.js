// Signing in: one sheet for the whole game, used by castles, the walk, surfing and the board for rent. To change how signing in looks or works, change it here.
// Anywhere else only shows accountRow(), or calls signIn.open(). You sign in once: it holds for everything, and this browser remembers it.
import { pic, icon } from '../build/icons.js';
const WHY = { address: 'Check the address.', often: 'Too many codes. Try again in an hour.', full: 'No more emails today. Try again tomorrow.', unsent: 'The email could not be sent. Try later.', closed: 'Signing in by email is not set up yet.', old: 'That code is too old. Ask for a new one.', wrong: 'Wrong code.', other: 'This belongs to another account.', signature: 'The signature is not right.', unsigned: 'Not signed.', slow: 'Slow down a little.', line: 'No connection. Try again later.', out: 'You were signed out.', signer: 'This browser has no Nostr signer. Open the game in a browser that has one, such as a Nostr extension, or use email.' };
const GAIN = 'Your castles, finds, scores and board are yours in every browser you sign in with.';
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export class SignIn {
  constructor(G) {
    const account = this.A = G.account; this.G = G; const el = this.el = document.createElement('section'); el.id = 'signin'; el.className = 'panel'; el.hidden = true; document.body.append(el); this.reset();
    el.addEventListener('click', e => { if (e.target.closest('.x')) { this.close(); return; } const b = e.target.closest('button[data-a]'); if (b) this.act(b.dataset.a); });
    el.addEventListener('submit', e => { e.preventDefault(); const v = el.querySelector('input').value.trim(); if (this.step === 'code') this.run(() => this.A.finish(this.mail, v), 'start'); else { this.mail = v; this.run(() => this.A.code(v), 'code').then(() => { if (this.step === 'code') el.querySelector('input')?.focus(); }); } });
    account.hear(() => { if (!el.hidden) this.draw(); });
  }
  reset() { this.step = 'start'; this.mail = this.said = ''; this.busy = false; }
  // why: what it is for, if something needs it. then: goes on with that once signed in.
  open({ why = '', then = null } = {}) { if (then && this.A.in) { then(); return; } this.reset(); this.why = why; this.then = then; this.el.hidden = false; this.draw(); }
  close() { this.el.hidden = true; this.then = null; }
  act(a) {
    if (a === 'nostr') { if (this.A.canNostr) this.run(() => this.A.nostr(), 'start'); else { this.said = WHY.signer; this.draw(); } }
    else if (a === 'back') { this.step = this.A.in ? 'add' : 'start'; this.said = ''; this.draw(); } else if (a === 'add') { this.step = 'add'; this.draw(); }
    else if (a === 'out') this.run(() => this.A.out(), 'start'); else if (a === 'forget') { if (this.step === 'sure') this.run(() => this.A.forget(), 'start'); else { this.step = 'sure'; this.draw(); } }
  }
  async run(f, next) {
    if (this.busy) return; this.busy = true; this.said = ''; this.draw(); const was = this.A.in, r = await f(); this.busy = false; this.said = r.no ? WHY[r.no] || 'That did not work.' : ''; if (!r.no) this.step = next; else if (r.no === 'old') this.step = this.A.in ? 'add' : 'start';
    if (!r.no && r.session && !was) { const go = this.then; if (go) { this.close(); go(); return; } } this.draw();
  }
  draw() {
    const { el, A, step } = this, S = A.shared, had = el.querySelector('input'), typed = had?.value, on = had && document.activeElement === had, mail = S.mail && !A.ways.includes('mail'), key = !A.ways.includes('nostr');
    const nostr = key ? `<button type="button" data-a="nostr" ${pic('key', 'Nostr')}</button>` : '', by = mail ? `<form><label for="signMail">Email</label><input id="signMail" name="mail" type="email" placeholder="name@example.com" autocomplete="email" autocapitalize="none" spellcheck="false" enterkeyhint="send"><button class="go" ${pic('mail', 'Send me a code')}</button></form>${nostr ? `<p class="or">or</p>` : ''}` : S.online && !S.mail && !A.ways.includes('mail') ? `<p class="fine">${WHY.closed}</p>` : '';
    const code = `<form><label for="signCode">The code we sent to ${esc(this.mail)}</label><input id="signCode" class="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" enterkeyhint="go"><button class="go" ${pic('enter', A.in ? 'Add email' : 'Sign in')}</button><button type="button" data-a="back" ${pic('back', 'Other address')}</button></form>`;
    const ways = step === 'code' ? code : by + nostr, said = `<p class="said" role="status">${esc(this.said)}</p>`, x = '<button class="x" aria-label="Close">×</button>';
    if (A.in) el.innerHTML = `${x}<h2>Signed in</h2><p>${GAIN}</p><p class="fine">With ${A.ways.map(w => w === 'mail' ? 'email' : 'Nostr').join(' and ')}. This browser remembers it.</p>${step === 'code' || step === 'add' ? ways : ''}${said}<div class="btns">${step === 'start' && (mail || key) ? `<button data-a="add" ${pic('plus', mail ? 'Add email' : 'Add Nostr')}</button>` : ''}<button data-a="out" ${pic('leave', 'Sign out')}</button><button data-a="forget" ${pic('clear', step === 'sure' ? this.G?.ad?.mine ? 'Delete, and end my rental' : 'Really delete it all' : 'Delete account')}</button></div>`;
    else el.innerHTML = `${x}<h2>Sign in</h2><p>${esc(this.why || GAIN)}</p>${S.online ? ways : `<p>${WHY.line}</p>`}${said}`;
    const now = el.querySelector('input'); if (now && typed && had.name === now.name) now.value = typed; if (now && on) now.focus(); for (const b of el.querySelectorAll('button')) b.disabled = this.busy;
  }
}
// The one line that other sheets show: whether you are signed in, and a button to the sheet above.
export function accountRow(el, G, why = GAIN) {
  el.className = 'account'; const draw = () => { const A = G.account; el.innerHTML = `<p>${A.in ? `<b class="ok">${icon('done')}</b> Signed in` : esc(why)}</p><button type="button" ${pic(A.in ? 'more' : 'key', A.in ? 'Account' : 'Sign in')}</button>`; };
  el.addEventListener('click', e => { if (e.target.closest('button')) G.signIn.open({}); }); G.account.hear(draw); draw(); return { draw };
}

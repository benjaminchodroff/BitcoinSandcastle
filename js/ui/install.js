// Putting the game on the home screen. On Android the browser does it, after one yes. An iPhone lets no page do it, so there we show how.
// index.html keeps the browser's offer in window.offer, because it can come before this file is here.
import { icon, pic } from '../build/icons.js';
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M8 10.500H5.500v10h13v-10H16"/></svg>', ADD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
export const system = (ua, touches = 0) => /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && touches > 1 ? 'ios' : /Android/.test(ua) ? 'android' : 'other';
export class Install {
  constructor() {
    this.on = system(navigator.userAgent, navigator.maxTouchPoints); this.ears = []; const el = this.el = document.createElement('section'); el.id = 'install'; el.className = 'panel'; el.hidden = true; document.body.append(el); el.addEventListener('click', e => { if (e.target.closest('.x, .go')) el.hidden = true; });
    addEventListener('beforeinstallprompt', () => this.tell()); addEventListener('appinstalled', () => { globalThis.offer = null; this.done = true; this.wanted = false; this.show('Installed', '<p>Bitcoin Sandcastle is on your home screen. Open it from there.</p>'); this.tell(); });
    // The offer came after it was asked for: a browser only shows its window on a tap, so the next one will do.
    for (const k of ['click', 'touchend']) document.addEventListener(k, e => { /* a tap on the beach gives no click */ if (this.wanted && globalThis.offer && !e.target.closest('.install')) { this.wanted = false; this.el.hidden = true; this.ask(); } });
  }
  // Is there anything to offer? Not when it runs from the home screen already.
  get can() { return !this.done && !navigator.standalone && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; }
  hear(f) { this.ears.push(f); f(); } tell() { for (const f of this.ears) f(); }
  button(b) { b.classList.add('install'); b.onclick = () => this.start(); this.hear(() => { b.hidden = !this.can; }); }
  async ask() { const o = globalThis.offer; globalThis.offer = null; try { await o.prompt(); if ((await o.userChoice).outcome === 'accepted') this.done = true; } catch { /* it was used already */ } this.tell(); }
  start() {
    if (globalThis.offer) { this.ask(); return; }
    if (this.on === 'ios') this.show('Add to your Home Screen', `<ol><li>${SHARE}<span>Tap <b>Share</b> in your browser. It can be behind the <b>•••</b> button.</span></li><li>${ADD}<span>Choose <b>Add to Home Screen</b>. You may have to scroll down.</span></li><li>${icon('done')}<span>Tap <b>Add</b>.</span></li></ol><p class="fine">The game on your Home Screen keeps its own memory. To change your castles there, sign in both here and there.</p>`);
    else { this.wanted = true; this.show('Almost ready', `<p>If your browser can install games, its window comes up by itself after about half a minute of playing.</p><p>If it does not, or to do it now:</p><ol><li>${icon('more')}<span>Open the browser's <b>menu</b>.</span></li><li>${ADD}<span>Choose <b>Install app</b> or <b>Add to Home screen</b>.</span></li></ol>`); }
  }
  show(title, body) { this.el.innerHTML = `<button class="x" aria-label="Close">×</button><h2>${title}</h2>${body}<div class="acts"><button class="go" ${pic('done', 'OK')}</button></div>`; this.el.hidden = false; }
}

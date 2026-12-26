// The loading screen. It is in index.html, so that it shows before anything else has arrived; here it is finished and taken away.
import { urgent } from './villa.js';
import { see } from './see.js';
export class Loading {
  constructor() { this.el = document.getElementById('load'); this.at = performance.now(); }
  get on() { return !!this.el; }
  step(done, all) { globalThis.loaded?.(80 + 20 * (all ? done / all : 1)); } // the files are the first 80 percent, the castles the rest
  // start: wait for a tap, every time the game is opened. A phone plays no sound before one, so the music starts right here.
  // Signing in and installing are offered there too.
  end(start, G) {
    const el = this.el; if (!el || this.over) return; this.over = true; globalThis.loaded?.(100); const go = () => { this.el = null; if (start && !see(G)) setTimeout(() => { const p = urgent(G); if (p && !G.yard.open && !G.ui.open) G.ui.show(`plot:${p}`); }, 600); el.classList.add('gone'); setTimeout(() => el.remove(), 450); }; if (!start) { go(); return; }
    const b = el.querySelector('button'); b.textContent = 'Start'; b.hidden = false; el.querySelector('.bar').hidden = true; el.querySelector('p').hidden = true; b.onclick = go; el.querySelector('.more').hidden = el.querySelector('.rules').hidden = false; G.install.button(el.querySelector('[data-l=install]'));
    const s = el.querySelector('[data-l=sign]'), say = () => { s.querySelector('span').textContent = G.account.in ? 'Signed in' : 'Sign in or register'; s.classList.toggle('in', G.account.in); }; s.onclick = () => G.signIn.open(); G.account.hear(say); say();
  }
}

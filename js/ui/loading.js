// The loading screen. It is in index.html, so that it shows before anything else has arrived; here it is finished and taken away.
export class Loading {
  constructor() { this.el = document.getElementById('load'); this.at = performance.now(); }
  get on() { return !!this.el; }
  step(done, all) { globalThis.loaded?.(80 + 20 * (all ? done / all : 1)); } // the files are the first 80 percent, the castles the rest
  // start: wait for a tap. A phone plays no sound before one, so the music starts right here.
  // The button to install the game is there too, where that is possible.
  end(start, install) {
    const el = this.el; if (!el || this.over) return; this.over = true; globalThis.loaded?.(100); const go = () => { this.el = null; el.classList.add('gone'); setTimeout(() => el.remove(), 450); }; if (!start) { go(); return; }
    const b = el.querySelector('button'); b.textContent = 'Start'; b.hidden = false; el.querySelector('.bar').hidden = true; el.querySelector('p').textContent = ''; b.onclick = go; install?.button(el.querySelector('.second'));
  }
}

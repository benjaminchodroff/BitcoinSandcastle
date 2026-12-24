// When the radio plays: from the first touch, unless it was switched off, and again whenever the player comes back.
import { Radio } from './music.js';
export class Sound {
  constructor(store) {
    this.radio = new Radio(); this.store = store; this.want = store.get('music') !== 'off';
    const away = () => { this.radio.sleep(); }, back = () => { if (!document.hidden && this.want && this.radio.ctx) this.play(); };
    document.addEventListener('visibilitychange', () => document.hidden ? away() : back());
    addEventListener('pagehide', away); addEventListener('pageshow', back); addEventListener('focus', back);
    // Some phones refuse to restart sound without a touch, so any touch will do it.
    for (const k of ['pointerup', 'touchend', 'keydown']) document.addEventListener(k, () => { if (this.want && !this.radio.playing) this.play(); });
  }
  play() {
    if (this.stuck) { this.radio.reset(); this.stuck = false; } // the phone took the sound away for good: start afresh
    this.radio.start(); clearTimeout(this.check);
    this.check = setTimeout(() => { if (this.radio.on && !this.radio.playing) { this.radio.sleep(); this.stuck = true; } }, 900);
  }
  toggle() { this.want = !this.radio.playing; if (this.want) this.play(); else this.radio.stop(); this.store.set('music', this.want ? 'on' : 'off'); }
}

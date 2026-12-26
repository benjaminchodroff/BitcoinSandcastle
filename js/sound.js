// When the radio plays: from the first touch, unless it was switched off, and again whenever the player comes back.
import { Radio } from './music.js';
// On an iPhone: 'ambient' keeps quiet when the phone is on silent, and leaves other music alone. 'playback' is heard anyway, so it is used only when the player taps the radio itself.
const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* older phones */ } };
export class Sound {
  constructor(store) {
    this.radio = new Radio(); this.store = store; this.want = store.get('music') !== 'off'; session('ambient');
    const away = () => { this.radio.sleep(); }, back = () => { if (!document.hidden && this.want && this.radio.ctx) this.play(); };
    document.addEventListener('visibilitychange', () => document.hidden ? away() : back());
    addEventListener('pagehide', away); addEventListener('pageshow', back); addEventListener('focus', back);
    // Some phones refuse to restart sound without a touch, so any touch will do it.
    for (const k of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(k, () => { if (this.want && !this.radio.playing) this.play(); });
  }
  play() {
    if (this.stuck || this.radio.frozen) { this.radio.reset(); this.stuck = false; } // the phone took the sound away for good: start afresh
    this.radio.start(); clearTimeout(this.check);
    this.check = setTimeout(() => { if (this.radio.on && !this.radio.playing) { this.radio.sleep(); this.stuck = true; } }, 900);
  }
  // A tap on a radio that should be playing, but is silent, starts it. Only a radio that really plays is switched off.
  toggle() { this.want = !this.radio.playing; if (this.want) { session('playback'); this.play(); } else { this.radio.stop(); session('ambient'); } this.store.set('music', this.want ? 'on' : 'off'); }
}

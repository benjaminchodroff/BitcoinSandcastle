// The sound of the metal detector: quicker and higher the nearer it is.
export class Beeper {
  level(v) {
    if (v < .03) return; const now = performance.now(), gap = 900 - 800 * v; if (now - (this.last || 0) < gap) return; this.last = now;
    try { const c = this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'suspended') c.resume(); const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = 320 + 720 * v * v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + .07 * v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + .1); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .12); } catch { /* no sound here */ }
  }
  stop() { this.last = 0; }
}

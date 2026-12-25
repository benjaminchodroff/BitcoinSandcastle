// Original music, played live by the browser. No recordings are used.
// Mamsha: oud and hand drum in the Hijaz mode, over a maqsum beat.
// El Zonte: marimba, bass and guiro in an easy Salvadoran cumbia feel.
const hz = m => 440 * 2 ** ((m - 69) / 12);

// Melodies: [step in eighths (Mamsha) or sixteenths (El Zonte), midi note, length in steps]
const M = {
  bpm: 88, steps: 16, sub: 2, // two bars of 8 eighths
  phrases: [
    [[0, 62, 2], [2, 63, 1], [3, 66, 2], [5, 67, 1], [6, 69, 4], [10, 67, 1], [11, 66, 1], [12, 63, 2], [14, 62, 2]],
    [[0, 69, 2], [2, 70, 1], [3, 69, 1], [4, 67, 2], [6, 66, 1], [7, 67, 1], [8, 69, 3], [12, 66, 1], [13, 63, 1], [14, 62, 2]],
    [[0, 74, 3], [3, 72, 1], [4, 70, 1], [5, 69, 1], [6, 70, 2], [8, 69, 1], [9, 67, 1], [10, 66, 2], [12, 67, 1], [13, 66, 1], [14, 63, 2]],
    [[0, 62, 1], [1, 63, 1], [2, 66, 2], [4, 63, 1], [5, 62, 3], [8, 57, 2], [10, 60, 1], [11, 62, 1], [12, 63, 2], [14, 62, 2]],
    [[2, 69, 1], [3, 70, 1], [4, 72, 2], [6, 74, 4], [11, 72, 1], [12, 70, 2], [14, 69, 2]],
  ],
  form: [0, 1, 0, 3, 2, 4, 2, 3],
  bass: [38, 38, 43, 38, 43, 38, 36, 38],
};
const Z = {
  bpm: 92, steps: 32, sub: 4, // two bars of 16 sixteenths
  phrases: [
    [[0, 76, 2], [3, 79, 2], [6, 76, 2], [8, 74, 2], [11, 72, 3], [16, 74, 2], [19, 77, 2], [22, 74, 2], [24, 71, 2], [27, 67, 3]],
    [[0, 67, 2], [2, 71, 2], [4, 74, 2], [7, 77, 3], [12, 76, 2], [14, 74, 2], [16, 72, 2], [19, 76, 2], [22, 79, 4]],
    [[0, 81, 2], [3, 77, 2], [6, 81, 2], [8, 79, 2], [11, 76, 3], [16, 77, 2], [18, 76, 2], [20, 74, 2], [23, 71, 2], [26, 74, 4]],
    [[0, 79, 2], [2, 76, 2], [4, 72, 2], [8, 74, 2], [10, 76, 2], [12, 77, 2], [14, 74, 2], [16, 72, 5]],
  ],
  form: [0, 1, 0, 3, 2, 1, 2, 3],
  chords: [[[48, 64, 67], [43, 62, 65]], [[43, 62, 65], [48, 64, 67]], [[41, 60, 69], [43, 62, 65]], [[43, 62, 65], [48, 64, 67]]],
};

export class Radio {
  constructor() { this.on = false; this.beach = 'mamsha'; }
  setup(ctx) {
    this.ctx = ctx; this.strings = new Map();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3; }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = .22;
    this.verb.connect(wet).connect(this.master); this.water = ctx.createBiquadFilter(); this.water.type = 'lowpass'; this.water.frequency.value = this.sunk ? 420 : 20000; this.master.connect(this.water).connect(comp).connect(ctx.destination);
    const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nb = n.getChannelData(0);
    for (let i = 0; i < nb.length; i++) nb[i] = Math.random() * 2 - 1;
    this.noise = n; this.bus = {};
    for (const id of ['mamsha', 'zonte']) { const g = this.bus[id] = ctx.createGain(); g.gain.value = id === this.beach ? 1 : 0; g.connect(this.master); g.connect(this.verb); }
  }
  // Must be called from a tap: phones do not allow sound before one.
  start() {
    if (!this.ctx) this.setup(new (window.AudioContext || window.webkitAudioContext)());
    this.ctx.resume().catch(() => {}); this.on = true; this.fade(.55, .6);
    if (!this.timer) { this.next = this.ctx.currentTime + .15; this.bar = 0; this.seen = -1; this.timer = setInterval(() => { this.watch(); this.pump(this.ctx.currentTime + .6); }, 150); }
  }
  stop() {
    this.on = false; if (!this.ctx) return;
    this.fade(0, .25); clearInterval(this.timer); this.timer = null;
    setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 400);
  }
  // After a call or a locked screen, a phone can say that sound is running while its clock stands still and nothing is heard.
  watch() { const t = this.ctx.currentTime, now = performance.now(); if (t !== this.seen) { this.seen = t; this.movedAt = now; } this.frozen = now - this.movedAt > 1200; }
  get playing() { return this.on && this.ctx.state === 'running' && !this.frozen; }
  sleep() { this.on = false; clearInterval(this.timer); this.timer = null; if (this.ctx) { this.master.gain.cancelScheduledValues(0); this.master.gain.value = 0; this.ctx.suspend().catch(() => {}); } } // straight away, when the player leaves
  under(on) { this.sunk = on; this.water?.frequency.setTargetAtTime(on ? 420 : 20000, this.ctx.currentTime, .3); } // heard from under water
  reset() { this.sleep(); this.ctx?.close().catch(() => {}); this.ctx = null; this.frozen = false; }
  fade(v, s) { const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); }
  tune(id) {
    if (id === this.beach) return; this.beach = id; if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const k in this.bus) this.bus[k].gain.setTargetAtTime(k === id ? 1 : 0, t, .7);
    this.bar = 0; this.next = Math.max(this.next || 0, t + 1);
  }
  pump(until) {
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + .1; // the phone was asleep
    while (this.next < until) { this.next += this.beach === 'mamsha' ? this.mamsha(this.next, this.bar) : this.zonte(this.next, this.bar); this.bar++; }
  }
  mamsha(t, bar) {
    const out = this.bus.mamsha, st = 60 / M.bpm / M.sub, i = M.form[bar % M.form.length], rest = bar % 16 > 13;
    if (!rest) for (const [s, n, l] of M.phrases[i]) {
      const at = t + s * st + (s % 2 ? .018 : 0);
      this.pluck(out, n, at, .34);
      if (l >= 3) for (let k = 1; k < l * 2; k++) this.pluck(out, n, at + k * st / 2, .11 + .012 * k); // oud tremolo
    }
    for (const s of [0, 8]) { this.pluck(out, M.bass[i + (s ? 1 : 0)] , t + s * st, .3); this.pluck(out, 50, t + (s + 3) * st, .1); }
    for (const b of [0, 8]) {
      this.drum(out, t + b * st, 'dum', .5); this.drum(out, t + (b + 1) * st, 'tek', .2); this.drum(out, t + (b + 3) * st, 'tek', .24);
      this.drum(out, t + (b + 4) * st, 'dum', .4); this.drum(out, t + (b + 6) * st, 'tek', .24);
      if (bar % 2) { this.drum(out, t + (b + 6.5) * st, 'tek', .08); this.drum(out, t + (b + 7) * st, 'tek', .13); }
    }
    return M.steps * st;
  }
  zonte(t, bar) {
    const out = this.bus.zonte, st = 60 / Z.bpm / Z.sub, i = Z.form[bar % Z.form.length], rest = bar % 16 > 13;
    if (!rest) for (const [s, n, l] of Z.phrases[i]) {
      this.mallet(out, n, t + s * st, .26); if (bar % 8 > 3) this.mallet(out, n - (n % 12 === 5 || n % 12 === 0 || n % 12 === 7 ? 3 : 4) , t + s * st, .1);
      if (l > 3) for (let k = 1; k < l; k++) this.mallet(out, n, t + (s + k) * st, .1);
    }
    for (let b = 0; b < 2; b++) {
      const [root, a, c] = Z.chords[i][b], t0 = t + b * 16 * st;
      this.bass(out, root, t0, 4 * st); this.bass(out, root + 7, t0 + 8 * st, 2.5 * st); this.bass(out, root + 12, t0 + 12 * st, 2.5 * st);
      for (let q = 0; q < 4; q++) {
        this.mallet(out, a, t0 + (q * 4 + 2) * st, .1); this.mallet(out, c, t0 + (q * 4 + 2) * st, .1);
        this.scrape(out, t0 + q * 4 * st, .16, .055); this.scrape(out, t0 + (q * 4 + 2) * st, .05, .03); this.scrape(out, t0 + (q * 4 + 3) * st, .05, .03);
      }
      this.drum(out, t0, 'dum', .22); this.drum(out, t0 + 8 * st, 'dum', .22);
    }
    return Z.steps * st;
  }
  string(n) { // plucked string (Karplus-Strong), made once per note
    if (this.strings.has(n)) return this.strings.get(n);
    const sr = this.ctx.sampleRate, P = sr / hz(n), N = Math.floor(P - .5), len = Math.floor(sr * 1.6), b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let lp = 0; for (let i = 0; i < N; i++) { lp += .5 * ((Math.random() * 2 - 1) - lp); d[i] = lp; }
    for (let i = N; i < len; i++) d[i] = .9955 * .5 * (d[i - N] + d[Math.max(0, i - N - 1)]);
    let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v));
    for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / 4000) / mx;
    this.strings.set(n, b); b.rate = hz(n) / (sr / (N + .5)); return b;
  }
  env(out, t, v, dec) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0004, t + dec); g.connect(out); return g; }
  pluck(out, n, t, v) {
    const s = this.ctx.createBufferSource(), b = this.string(n); s.buffer = b; s.playbackRate.value = b.rate;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
    s.connect(f).connect(this.env(out, t, v, 1.5)); s.start(t); s.stop(t + 1.6);
  }
  osc(g, f, t, len, type = 'sine') { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + len); return o; }
  mallet(out, n, t, v) { const f = hz(n); this.osc(this.env(out, t, v, .55), f, t, .6); this.osc(this.env(out, t, v * .3, .12), f * 4, t, .15); this.osc(this.env(out, t, v * .1, .05), f * 9.2, t, .07); }
  bass(out, n, t, len) { const g = this.env(out, t, .34, len + .15); this.osc(g, hz(n), t, len + .2, 'triangle'); }
  hiss(out, t, v, dec, type, freq) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 1.2;
    s.connect(f).connect(this.env(out, t, v, dec)); s.start(t, Math.random() * .7); s.stop(t + dec + .02);
  }
  scrape(out, t, v, dec) { for (let k = 0; k < 3; k++) this.hiss(out, t + k * dec / 3, v * .7, dec, 'highpass', 5200); }
  drum(out, t, kind, v) {
    if (kind === 'dum') { const o = this.osc(this.env(out, t, v, .3), 150, t, .32); o.frequency.exponentialRampToValueAtTime(72, t + .09); }
    else { this.hiss(out, t, v, .06, 'bandpass', 3400); this.osc(this.env(out, t, v * .5, .05), 640, t, .06); }
  }
}

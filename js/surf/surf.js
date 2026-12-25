// Ten minutes on the waves. One finger does it all: hold to drop down the face, let go to climb. Off the top, hold to spin.
import { clamp, css } from '../scene/palette.js';
import { icon, pic } from '../build/icons.js';
import { Sounds } from '../dive/diver.js';
import { clock } from '../dive/dive.js';
import { Ride, SESSION } from './ride.js';
import { backdrop, wave, tube, foam, surfer } from './wave.js';
const SHOW = 440, BACK = 1.9, STEP = 1 / 120; // how much the short side of the screen shows; seconds until the next try
export const best = () => { try { return JSON.parse(localStorage.getItem('surf')) || {}; } catch { return {}; } };
export class Surf {
  constructor(G) {
    this.G = G; const el = this.el = document.createElement('section'); el.id = 'surf'; el.hidden = true;
    el.innerHTML = `<canvas aria-label="A wave"></canvas><div class="bar"><div class="chip" aria-label="Score">${icon('star')}<b id="surfScore">0</b></div><div class="chip" aria-label="Wave">${icon('surf')}<b id="surfWave">1</b></div><div class="chip" role="timer" aria-label="Time left">${icon('clock')}<b id="surfTime"></b></div><button data-s="end" ${pic('done', 'Done')}</button></div><div id="surfSay" role="status" hidden></div><div id="surfEnd" class="panel" hidden><h2>Back on the beach</h2><dl></dl><div class="btns"><button class="go" data-s="again" ${pic('again', 'Surf again')}</button><button data-s="close" ${pic('done', 'Done')}</button></div></div>`; document.body.append(el);
    const $ = this.$ = q => el.querySelector(q), act = { end: () => this.end(), again: () => this.enter(), close: () => this.close() }; this.cv = $('canvas'); this.c = this.cv.getContext('2d', { alpha: false }); this.sound = new Sounds(); el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) act[b.dataset.s](); });
    const cv = this.cv; cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.hold = true; }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, () => { this.hold = false; });
    const key = v => e => { if (this.open && (e.key === ' ' && e.target.tagName !== 'BUTTON' || e.key === 'ArrowDown')) { this.hold = v; e.preventDefault(); } }; addEventListener('keydown', key(true)); addEventListener('keyup', key(false)); addEventListener('blur', () => { this.hold = false; }); addEventListener('resize', () => this.fit());
  }
  get open() { return !this.el.hidden; }
  enter() { this.beach = this.G.beach; Object.assign(this, { left: SESSION, top: { score: 0, up: 0 }, spins: 0, tubed: 0, tries: 0, hold: false, drops: [], pops: [], done: false, rest: 0 }); this.el.hidden = false; this.$('#surfEnd').hidden = true; this.fit(); this.start(); this.say('Hold to drop. Let go to climb. Hold in the air to spin', 6000); }
  start() { this.ride = new Ride(this.beach); this.tries++; this.fell = 0; this.cam = { x: this.ride.x + 60, y: -this.ride.beach.tall * .5 }; }
  close() { this.el.hidden = true; }
  fit() { if (!this.open) return; const d = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(innerWidth * d); this.cv.height = Math.round(innerHeight * d); this.k = Math.min(this.cv.width, this.cv.height) / SHOW; this.d = d; }
  say(t, ms = 2400) { const f = this.$('#surfSay'); f.textContent = t; f.hidden = !t; clearTimeout(this.quiet); if (t) this.quiet = setTimeout(() => { f.hidden = true; }, ms); }
  pop(text, col = '#fff') { this.pops.push({ text, col, x: this.ride.x, y: -this.ride.h - 74, t: 0 }); }
  spray(n, x, y, vx, vy, wide = 60) { for (let i = 0; i < n; i++) this.drops.push({ x, y, vx: vx + (Math.random() - .5) * wide, vy: vy + (Math.random() - .5) * wide, r: 1.4 + Math.random() * 3.4, t: 0, l: .4 + Math.random() * .6 }); if (this.drops.length > 260) this.drops.splice(0, this.drops.length - 260); }
  count() { const r = this.ride; this.top.score = Math.max(this.top.score, Math.round(r.score)); this.top.up = Math.max(this.top.up, r.up); } // the best ride so far
  tally() { const r = this.ride; this.count(); this.spins += r.spins; this.tubed += r.tubed; }
  end() {
    if (this.done) return; if (!this.ride.over) this.tally(); this.done = true; this.hold = false; this.say(''); const was = best(), now = { score: Math.max(was.score || 0, this.top.score), up: Math.max(was.up || 0, Math.round(this.top.up)) }; try { localStorage.setItem('surf', JSON.stringify(now)); } catch { /* private mode */ }
    const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`; this.$('#surfEnd dl').innerHTML = row('Best ride', this.top.score.toLocaleString('en')) + row('Longest', `${Math.round(this.top.up)} s`) + row('Spins', this.spins) + row('In the tube', `${Math.round(this.tubed)} s`) + row('Your record', now.score.toLocaleString('en')); this.$('#surfEnd').hidden = false;
  }
  frame(dt, S) { if (Math.abs(this.cv.width - innerWidth * this.d) > 2) this.fit(); if (!this.done) this.move(dt, S); this.draw(S); }
  move(dt, S) {
    this.left -= dt; if (this.left <= 0) { this.left = 0; this.end(); return; } const r = this.ride;
    if (r.over) { this.fell += dt; if (this.fell > BACK) { this.start(); return; } } else { this.rest += dt; while (this.rest > 0 && !r.over) { this.rest -= STEP; const n = r.step(STEP, this.hold); if (n) this.news(n, r); } }
    if (!r.over && !r.air && r.v > 150) { const turn = this.hold && r.h < 30 ? 3 : 1; if (Math.random() < dt * 60 * turn) this.spray(1, r.x - 30 * Math.cos(r.a), -r.h + 3, -40, -50 - r.v * .12 * turn); }
    for (const p of this.drops) { p.t += dt; p.vy += 330 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.drops = this.drops.filter(p => p.t < p.l); for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.5);
    const c = this.cam, w = this.cv.width / this.k, h = this.cv.height / this.k, e = 1 - Math.exp(-dt * 5), look = clamp(w * .5 - 118, 40, 190), up = r.air ? Math.min(0, -(r.h + 95) + r.beach.tall + 40) : 0; c.x += (r.x + look - Math.max(0, 150 - r.d) * .35 - c.x) * (1 - Math.exp(-dt * 14)); c.y += (-r.beach.tall * .5 + up * .7 - Math.max(0, h - 430) * .12 - c.y) * e;
    if (S.music || this.G.sound.want) { this.hush = (this.hush || 0) - dt; if (this.hush < 0) { this.hush = .5; this.roar(clamp(1.1 - r.d / 380) * r.size); } }
  }
  news(n, r) {
    if (n === 'air') this.spray(16, r.x, -r.h, r.v * .3, -90, 120); else if (n === 'land') { this.spray(22, r.x, -r.h, r.v * .4, -110, 170); if (r.won) { this.pop(`+${r.won}`, r.won > 100 ? '#ffd23e' : '#fff'); this.sound.find(Math.min(3, Math.round(r.won / 150))); } } else if (n === 'tube') { this.pop('+ + +', '#9ff5e6'); this.sound.find(1); } else if (n === 'wave') { this.$('#surfWave').textContent = r.n; this.sound.find(2); } else if (n === 'fall') { this.tally(); this.fell = .001; this.spray(60, r.x, -r.h - 10, 60, -160, 330); this.sound.sting(); }
  }
  // The sea: a breath of noise, louder close to the curl.
  roar(v) { try { const s = this.sound, c = s.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'suspended') c.resume(); if (!this.noise || this.noise.sampleRate !== c.sampleRate) { this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; n.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 380 + 900 * v; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025 + .07 * v, t + .3); g.gain.linearRampToValueAtTime(0, t + .95); n.connect(f).connect(g).connect(c.destination); n.start(t); n.stop(t + 1); } catch { /* no sound here */ } }
  draw(S) {
    const { c, k, cam, ride: r } = this, w = this.cv.width, h = this.cv.height, V = { x0: cam.x - w / k / 2, y0: cam.y - h / k / 2 }; V.x1 = V.x0 + w / k; V.y1 = V.y0 + h / k; const T = S.now; c.setTransform(k, 0, 0, k, -V.x0 * k, -V.y0 * k); backdrop(c, V, S, this.beach, r); wave(c, V, S, this.beach, r, T); tube(c, r, this.beach, T);
    const A = r.air; if (!A && !r.over) { c.fillStyle = 'rgba(0,40,70,.22)'; c.beginPath(); c.ellipse(r.x - 4, -r.h + 5, 32, 5, -r.a, 0, 7); c.fill(); } const inside = r.d < 66 && !r.lull, me = () => { if (!(r.over && this.fell > 2.3)) surfer(c, { x: r.x, y: -r.h, a: A ? -Math.atan2(A.vy, A.vx) * .55 - A.turn : -r.a * .8, hold: this.hold, air: !!A, wipe: r.over ? this.fell : 0 }, T); }; if (inside) me(); foam(c, V, r, this.beach, T); if (!inside) me();
    for (const p of this.drops) { c.fillStyle = `rgba(255,255,255,${.9 * (1 - p.t / p.l)})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
    c.setTransform(1, 0, 0, 1, 0, 0); if (S.L.amb[2] < 252 || S.L.night > .02) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, 0, w, h); c.restore(); } c.setTransform(k, 0, 0, k, -V.x0 * k, -V.y0 * k);
    c.textAlign = 'center'; for (const p of this.pops) { c.globalAlpha = clamp((1.5 - p.t) * 2); c.font = `${26 + 6 * clamp(p.t * 6)}px "Caveat Brush", cursive`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,40,70,.75)'; const x = r.x + 10, y = Math.max(p.y - p.t * 34, V.y0 + 92); c.strokeText(p.text, x, y); c.fillStyle = p.col; c.fillText(p.text, x, y); } c.globalAlpha = 1; c.textAlign = 'left';
    if (this.tries < 3 && this.left > SESSION - 45 && !r.over && !A && !r.lull) this.hint(c, V, r, T); this.show('#surfScore', Math.round(r.score).toLocaleString('en')); this.show('#surfWave', r.n); this.show('#surfTime', clock(this.left));
  }
  show(q, v) { const e = this.$(q), s = String(v); if (e.textContent !== s) e.textContent = s; }
  // Shows a beginner when to press, without words: a finger, down or up.
  hint(c, V, r, T) { const t = r.tall(r.d); this.press = this.press ? r.h > t * .16 : r.h > t * .7; const x = V.x1 - 66, y = V.y1 - 62, p = this.press, q = p ? 1 : .55; c.save(); c.translate(x, y); c.globalAlpha = .9; if (p) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; const u = (T * .0016) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(0, -10, 14 + u * 20, 0, 7); c.stroke(); c.globalAlpha = .95; } c.translate(0, p ? 0 : 14); c.scale(q + .5, q + .5); c.fillStyle = p ? '#f7931a' : 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(12,40,70,.7)'; c.lineWidth = 2; c.beginPath(); c.roundRect(-5, -14, 10, 28, 5); c.roundRect(-9, 6, 22, 20, 7); c.fill(); c.restore(); }
}

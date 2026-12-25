// Cutting gear loose. The gear fills the view, and a finger leads the knife along each marked line, from the dot to the other end.
// The knife follows no faster than a careful hand. Rush, or leave the line, and it slips. No drawing of the sea in here, only the rules and the view.
import { FINDS } from '../comb/finds.js';
import { dice } from '../comb/strand.js';
import { GEAR, SLIPS, QUICKEST } from './rules.js';
import { gear } from './gear.js';
export const OFF = 13, CLOSE = 20, SLOW = 1.12; // how far the finger may be from the knife; how near the dot a cut begins; how much slower than the server's limit the knife goes. In units: the view is 156 across
export const at = (l, u) => { const v = 1 - u; return { x: v * v * l.a.x + 2 * v * u * l.m.x + u * u * l.b.x, y: v * v * l.a.y + 2 * v * u * l.m.y + u * u * l.b.y }; };
// The marked lines of one piece of gear.
export function lines(kind, turn) { const r = dice(turn % 99991 + 7), n = GEAR[kind].cuts, from = r() * 3.14; return Array.from({ length: n }, (_, i) => { const a = from + i * (3.14 / n) + (r() - .5) * .3 + (r() < .5 ? 3.14 : 0), l = 33 + r() * 12, s = (r() - .5) * 26, w = (r() < .5 ? -1 : 1) * (13 + r() * 16), x = Math.cos(a), y = Math.sin(a); return { a: { x: -x * l - y * s, y: -y * l + x * s }, b: { x: x * l - y * s, y: y * l + x * s }, m: { x: -y * (s + w * 1.6), y: x * (s + w * 1.6) } }; }); }
export class Cut {
  // o: the gear, which remembers how far it is cut (done), and every slip. rough: how much the sea moves it.
  constructor(o, rough) { this.o = o; this.rough = rough; this.lines = lines(o.kind, o.turn); this.u = 0; this.t = 0; this.on = null; this.jerk = 0; this.next = 2.5; this.off = { x: 0, y: 0 }; this.wait = 0; o.done ||= 0; o.slips ||= 0; }
  get line() { return this.lines[this.o.done]; }
  get over() { return this.o.done >= this.lines.length; }
  press(p) { if (this.over || this.wait > 0) return; const k = this.knife(); this.on = Math.hypot(p.x - k.x, p.y - k.y) < CLOSE ? p : null; }
  move(p) { if (this.on) this.on = p; } lift() { this.on = null; }
  knife() { const k = at(this.line, this.u); return { x: k.x + this.off.x, y: k.y + this.off.y }; }
  slip() { this.on = null; this.wait = .5; this.jerk = 1; this.o.slips++; return this.o.slips % SLIPS ? 'slip' : 'tangled'; }
  // Moves on. Answers what has just happened, if anything: slip, tangled, cut, or free when it was the last line.
  step(dt) {
    this.t += dt; this.wait = Math.max(0, this.wait - dt); this.jerk = Math.max(0, this.jerk - dt * 1.6); if (this.over) return null; if ((this.next -= dt) < 0) { this.next = 2.6 + (Math.sin(this.t * 7) + 1) * 1.4; this.tug = 1; } this.tug = Math.max(0, (this.tug || 0) - dt * 1.5); // the animal pulls now and then
    const g = Math.sin(this.tug * 3.14) * (this.o.animal ? 6 : 2), w = this.rough; this.off = { x: Math.sin(this.t * .95) * w + Math.sin(this.t * 40) * this.jerk * 4 + g, y: Math.sin(this.t * 1.3 + 1) * w * .4 - g * .6 }; if (!this.on) return null;
    const p = { x: this.on.x - this.off.x, y: this.on.y - this.off.y }, l = this.line; let best = this.u, d = 1e9; for (let i = 0; i <= 14; i++) { const u = Math.min(1, this.u + i * .025), q = at(l, u), e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; best = u; } }
    this.u = Math.min(best, this.u + dt / (QUICKEST * SLOW)); const k = at(l, this.u); if (Math.hypot(k.x - p.x, k.y - p.y) > OFF) return this.slip();
    if (this.u > .985) { this.u = 0; this.on = null; this.o.done++; return this.over ? 'free' : 'cut'; } return null;
  }
}
// Where the view is on a canvas w by h, and what a point on the canvas is in the view.
export const view = (w, h) => { const r = Math.min(w * .47, h * .43); return { x: w / 2, y: h * (h > w ? .5 : .53), r, s: r / 78 }; };
export const inView = (v, x, y) => ({ x: (x - v.x) / v.s, y: (y - v.y) / v.s });
export function draw(c, K, w, h, t, water) {
  const v = view(w, h), o = K.o, f = o.animal && FINDS[o.animal], path = (l, a, b) => { c.beginPath(); for (let i = 0; i <= 16; i++) { const p = at(l, a + (b - a) * i / 16); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } };
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(6,24,40,.55)'; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(v.x, v.y, v.r, 0, 7); c.fillStyle = water; c.fill(); c.lineWidth = v.s * 2.4; c.strokeStyle = '#f6efdd'; c.stroke(); c.clip(); c.translate(v.x + K.off.x * v.s, v.y + K.off.y * v.s); c.scale(v.s, v.s);
  c.save(); c.translate(0, 34); c.scale(1.28, 1.28); gear(c, o.kind, t, o.turn, 'back'); c.restore(); if (f) { const z = Math.min(2.5, 46 / 18), j = Math.sin(t * .012) * .05 + K.jerk * Math.sin(t * .06) * .22 + (K.tug || 0) * .1; c.save(); c.translate(0, 2); c.rotate(j); c.scale(z, z); f.draw(c, t * (1 + K.jerk * 3)); c.restore(); } c.save(); c.translate(0, 34); c.scale(1.28, 1.28); gear(c, o.kind, t, o.turn, 'front'); c.restore();
  c.lineCap = c.lineJoin = 'round'; K.lines.forEach((l, i) => { if (i < o.done) return; const now = i === o.done; path(l, now ? K.u : 0, 1); c.strokeStyle = now ? 'rgba(20,20,30,.75)' : 'rgba(20,20,30,.35)'; c.lineWidth = now ? 6.4 : 3.6; c.stroke(); c.strokeStyle = now ? '#ff9a2b' : 'rgba(240,225,190,.6)'; c.lineWidth = now ? 4 : 2; c.stroke(); });
  if (!K.over) { const l = K.line, k = at(l, K.u), e = at(l, 1), q = at(l, Math.min(1, K.u + .06)), p = 1 + Math.sin(t * .007) * .16; c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(e.x, e.y, 3, 0, 7); c.fill(); if (!K.on) { c.strokeStyle = '#fff'; c.lineWidth = 1.8; c.beginPath(); c.arc(k.x, k.y, 9 * p, 0, 7); c.stroke(); for (let i = 1; i < 4; i++) { const u = K.u + (1 - K.u) * ((t * .0006 + i / 3) % 1), d = at(l, u); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(d.x, d.y, 1.5, 0, 7); c.fill(); } } c.save(); c.translate(k.x, k.y); c.rotate(Math.atan2(q.y - k.y, q.x - k.x)); c.fillStyle = '#eef3f5'; c.strokeStyle = '#33404c'; c.lineWidth = .8; c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, -4); c.lineTo(-15, -4); c.lineTo(-15, 1.5); c.lineTo(-2, 1.5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#33404c'; c.beginPath(); c.roundRect(-29, -4.6, 15, 6.6, 2); c.fill(); c.restore(); }
  c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const n = SLIPS, run = o.slips % SLIPS; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(v.x + (i - 1) * v.r * .13, v.y + v.r * .9, v.r * .035, 0, 7); c.fillStyle = i < run ? '#d9432f' : 'rgba(255,255,255,.85)'; c.fill(); } c.restore(); // three slips and you are tangled
}

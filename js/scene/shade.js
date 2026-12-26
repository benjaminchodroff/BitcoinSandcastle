// Every shadow on the beach. They fall from one light, lie on one sheet on the sand, and so never cover what stands there, nor add up where they meet.
// Where a castle's shadow reaches something upright, such as the surfboards, it climbs up it.
import { W, H } from './layout.js';
import { clamp } from './palette.js';
export const LOW = 20, INK = [41, 23, 13]; // the light is never taken to be lower than this, in degrees, or shadows would run right across the beach
const FLAT = .414, UP = 1.12, TOP = 290, R2 = Math.SQRT2; // the same view as the castles have, see build/view.js
// Where the shadow of a thing one unit high ends, seen on the screen: to the side, and towards you.
export function falls(lamp) { const a = lamp.rel * Math.PI / 180, t = Math.tan(clamp(lamp.alt, LOW, 72) * Math.PI / 180) * UP; return { dx: -R2 * Math.sin(a) / t, dy: R2 * FLAT * Math.cos(a) / t }; }
export const strength = night => .42 * (1 - night * .8);
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const BOX = { w: 260, up: 190, down: 14 }; // around anything that stands on the beach, at size 1
export class Shade {
  constructor() { this.shapes = new Map(); this.drapes = new Map(); }
  // The outline of a thing, filled. o: { id, s, draw(c) } with its foot at 0, 0.
  shape(o, k) {
    const key = `${o.id}:${o.look || ''}`, was = this.shapes.get(key); if (was?.k === k) return was; const q = k * o.s, c = sheet(BOX.w * q, (BOX.up + BOX.down) * q), x = c.getContext('2d'); x.setTransform(q, 0, 0, q, BOX.w / 2 * q, BOX.up * q); o.draw(x); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${INK})`; x.fillRect(0, 0, c.width, c.height);
    const d = { c, k }; this.shapes.set(key, d); return d;
  }
  // things: all that stands on the beach. castles: their pictures, with the shadow of each beside it. Drawn again only when something has changed.
  make(k, lamp, things, castles, turn) {
    const f = falls(lamp), key = [k, f.dx.toFixed(2), f.dy.toFixed(2), turn, things.map(o => o.look || '').join()].join(); if (key === this.key && castles === this.had) return; this.key = key; this.had = castles;
    const c = this.c ||= sheet(1, 1), w = Math.ceil(W * k), h = Math.ceil((H - TOP) * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); this.drapes.clear();
    const thick = Math.abs(f.dy) < .1 ? .1 * (f.dy < 0 ? -1 : 1) : f.dy; // nothing is as thin as paper
    for (const o of things) { const s = this.shape(o, k); x.setTransform(k, 0, -f.dx * k, -thick * k, o.x * k, (o.y - TOP) * k); x.drawImage(s.c, -BOX.w / 2 * o.s, -BOX.up * o.s, BOX.w * o.s, (BOX.up + BOX.down) * o.s); }
    x.setTransform(k, 0, 0, k, 0, -TOP * k); for (const { shade: d } of castles) if (d) x.drawImage(d.img, d.x, d.y, d.w, d.h);
    for (const o of things) { const on = castles.filter(p => p.shade).map(p => climb(o, p, f)).filter(Boolean); if (on.length) this.drapes.set(o.id, this.drape(o, on, k)); }
  }
  drape(o, on, k) {
    const s = this.shape(o, k).c, c = sheet(s.width, s.height), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, (BOX.w / 2 * o.s - o.x) * k, (BOX.up * o.s - o.y) * k); for (const { p, x: a, y: b } of on) x.drawImage(p.img, p.x + a, p.y + b, p.w, p.h);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${INK})`; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0); return c;
  }
  // On the sand, but not on the sea.
  lay(c, night, shore) { if (!this.c) return; c.save(); c.beginPath(); c.rect(0, shore, W, H); c.clip(); c.globalAlpha *= strength(night); c.drawImage(this.c, 0, TOP, W, H - TOP); c.restore(); }
  // On the thing itself, after it has been drawn.
  over(c, o, night) { const d = this.drapes.get(o.id); if (!d) return; c.save(); c.globalAlpha *= strength(night); c.drawImage(d, o.x - BOX.w / 2 * o.s, o.y - BOX.up * o.s, BOX.w * o.s, (BOX.up + BOX.down) * o.s); c.restore(); }
}
// Does the shadow of castle p reach thing o? Then: how far to move the castle's outline so that it lies on o as its shadow. It has come down by t on the way.
export function climb(o, p, f) {
  const e = [o.x - p.plot.x, (o.y - p.plot.y) / FLAT], d = [f.dx, f.dy / FLAT], n = d[0] ** 2 + d[1] ** 2, t = (e[0] * d[0] + e[1] * d[1]) / n, side = (e[0] * d[1] - e[1] * d[0]) / Math.sqrt(n);
  return t > 4 && t < p.tall && Math.abs(side) < p.plot.w * .7 ? { p, x: o.x - p.plot.x - side, y: o.y - p.plot.y + t } : null;
}

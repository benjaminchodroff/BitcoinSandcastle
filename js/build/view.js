// Where things are on screen: from a grain to a point, and from a finger back to a grain. Also the light, and marks drawn over the sand.
import { N, TALL, GROUND, ZONES, at } from './sand.js';
import { hex, clamp } from '../scene/palette.js';
import { LOW, falls, strength } from '../scene/shade.js';
import { Surface } from './surface.js';
export const FLAT = .414, UP = 1.12;                  // how flat the ground looks, and the height of a cell: both times half a tile
export const COLOURS = [null, hex('#ecc986'), hex('#f3ead8'), hex('#c4694a'), hex('#4b4649')];
let shared; const surface = () => shared ||= new Surface();
export const canDraw = () => surface().ok;

export class View {
  constructor() { this.rot = 0; this.angle = 0; this.hw = 5; this.cx = this.cy = 0; this.local = [240, 225, 190]; this.sea = [70, 170, 185]; this.sun = [.35, .5, .79]; this.night = 0; }
  grid(X, Y) { const m = N - 1; return this.rot === 0 ? [X, Y] : this.rot === 1 ? [Y, m - X] : this.rot === 2 ? [m - X, m - Y] : [m - Y, X]; }
  // angle: in Play, how far you have walked around the castle, in radians.
  back(x, y) { const m = N - 1; if (this.angle) { const h = m / 2, c = Math.cos(this.angle), s = Math.sin(this.angle), p = x - h, q = y - h; return [h + c * p - s * q, h + s * p + c * q]; } return this.rot === 0 ? [x, y] : this.rot === 1 ? [m - y, x] : this.rot === 2 ? [m - x, m - y] : [y, m - x]; }
  screen(X, Y, z) { return [this.cx + (X - Y) * this.hw, this.cy + (X + Y - (N - 1)) * this.hw * FLAT - (z - GROUND + .5) * this.hw * UP]; }
  flat(px, py, z) { const u = (px - this.cx) / this.hw, v = (py - this.cy + (z - GROUND + .5) * this.hw * UP) / (this.hw * FLAT) + N - 1; return [(u + v) / 2, (v - u) / 2]; }
  spot(px, py, z) { const [X, Y] = this.flat(px, py, z), [x, y] = this.grid(Math.round(X), Math.round(Y)); return { x, y, z }; } // the cell on layer z under a point on the screen
  pick(s, px, py) { for (let z = TALL - 1; z > -.5; z -= .2) { const [X, Y] = this.flat(px, py, z), a = Math.round(X), b = Math.round(Y), c = Math.round(z); if (a < 0 || b < 0 || a >= N || b >= N) continue; const [x, y] = this.grid(a, b); if (s.mat[at(x, y, c)]) return { x, y, z: c }; } return null; } // the first grain the eye meets
  // The light comes from where the sun or moon really is. Only its height is kept within bounds, so that shadows neither vanish nor run off the plot.
  light(lamp, night) { const a = lamp.rel * Math.PI / 180 + this.angle, h = clamp(lamp.alt, LOW, 72) * Math.PI / 180, side = Math.sin(a) * Math.cos(h), sea = Math.cos(a) * Math.cos(h); this.sun = [(side - sea) * Math.SQRT1_2, (-side - sea) * Math.SQRT1_2, Math.sin(h)]; this.night = night; }
  // The castle on its own clear sheet. changed: the sand moved since last time.
  render(s, w, h, { changed = true, beach = true, heat = null, cast = false } = {}) {
    const f = surface(); if (!f.ok || f.lost) return null; const stamp = `${this.local.map(v => v | 0)}`; if (changed || f.of !== s || f.stamp !== stamp) { f.load(s, this.local, COLOURS, heat); f.of = s; f.stamp = stamp; } f.water(s);
    f.draw({ w, h, cx: this.cx, cy: this.cy, hw: this.hw, rot: this.rot, angle: this.angle, sun: this.sun, local: this.local, water: this.sea, sea: s.sea === null ? null : GROUND + s.sea - .5, time: s.now / 1000, night: this.night, amb: this.amb, damp: s.sea === null ? ZONES[s.zone].wet : 9, beach, cast }); return f.cv;
  }
  // The castle and its shadow onto a canvas, to fill w by h. sharp: how many pixels of its own it gets for each. The shadow is drawn at half the size: a soft thing needs no more, and it is smoother.
  paint(c, s, w, h, sharp = 1, heat = null) {
    const keep = [this.hw, this.cx, this.cy], at = (q, more) => { this.hw = keep[0] * q; this.cx = keep[1] * q; this.cy = keep[2] * q; const a = Math.round(w * q), b = Math.round(h * q), pic = this.render(s, a, b, more); [this.hw, this.cx, this.cy] = keep; if (pic) c.drawImage(pic, 0, 0, a, b, 0, 0, w, h); return pic; };
    c.save(); c.imageSmoothingQuality = 'high'; c.globalAlpha = strength(this.night); const ok = at(sharp / 2, { cast: true, heat }); c.restore(); if (ok) at(sharp, { changed: false, heat }); return !!ok;
  }
  outline(c, z = GROUND - .5) { const m = N - 1, p = [[-.5, -.5], [m + .5, -.5], [m + .5, m + .5], [-.5, m + .5]].map(([X, Y]) => this.screen(X, Y, z)); c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); }
  // Front, Right, Back and Left, written on the sand along each edge.
  sides(c) {
    const m = N - 1, h = m / 2, mids = { Front: [h, m], Right: [m, h], Back: [h, 0], Left: [0, h] }, q = this.hw * 2, ink = this.night > .5 || this.local[0] < 170 ? '255,244,222' : '70,45,20'; c.save(); c.strokeStyle = `rgba(${ink},.3)`; c.lineWidth = Math.max(1, q * .09); this.outline(c); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${q * 1.9}px Figtree, system-ui, sans-serif`;
    for (const k in mids) {
      const [X, Y] = this.back(...mids[k]), near = X > h || Y > h, across = X === h, out = 3.8, [px, py] = this.screen(X + (across ? 0 : X > h ? out : -out), Y + (across ? (Y > h ? out : -out) : 0), GROUND - .5);
      c.save(); c.transform(1, across ? FLAT : -FLAT, across ? -.9 : .9, FLAT * .9, px, py); c.fillStyle = `rgba(${ink},${near ? .66 : .36})`; c.fillText(k, 0, 0); c.restore();
    }
    c.restore();
  }
  sheet(c, z) { // the layer being painted, with posts down to the beach
    const m = N - 1; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, this.hw * .2); for (const [X, Y] of [[-.5, m + .5], [m + .5, m + .5], [m + .5, -.5]]) { c.beginPath(); c.moveTo(...this.screen(X, Y, GROUND - .5)); c.lineTo(...this.screen(X, Y, z - .5)); c.stroke(); } this.outline(c, z - .5); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill(); c.stroke();
  }
  frame(c, [a, b, d, e], z) { // the box around a piece to pick up
    const [x0, x1] = a < d ? [a, d] : [d, a], [y0, y1] = b < e ? [b, e] : [e, b], p = [[x0 - .5, y0 - .5], [x1 + .5, y0 - .5], [x1 + .5, y1 + .5], [x0 - .5, y1 + .5]].map(([x, y]) => this.screen(...this.back(x, y), z - .5)); c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fillStyle = 'rgba(247,147,26,.28)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, this.hw * .3); c.stroke(); c.strokeStyle = '#f7931a'; c.lineWidth = Math.max(1, this.hw * .15); c.stroke();
  }
  ghost(c, cells, colour) { // where a bucket or stencil will land
    const all = new Set(cells.map(([x, y, z]) => at(x + 64, y + 64, z))), q = this.hw; c.fillStyle = colour; c.globalAlpha = .62;
    for (const [x, y, z] of cells) { if (x < 0 || y < 0 || x >= N || y >= N || z >= TALL || all.has(at(x + 64, y + 64, z + 1))) continue; const [px, py] = this.screen(...this.back(x, y), z + .5); c.beginPath(); c.moveTo(px, py - q * FLAT); c.lineTo(px + q, py); c.lineTo(px, py + q * FLAT); c.lineTo(px - q, py); c.fill(); }
    c.globalAlpha = 1;
  }
}
// A small picture of a finished castle for the beach map. Sizes are in world units; `k` is pixels per unit.
export function thumbnail(s, plot, k, local, sun, night, sea) {
  const top = s.height(); if (!s.built() || !canDraw()) return null; const v = new View(), u = plot.w / (2 * N), tall = top * u * UP, f = falls(sun); v.local = local; v.light(sun, night); s.sea = sea; s.now = 0; let changed = true;
  // One picture: so much room to the left, right, above and below the middle of the plot.
  const shot = (l, r, t, b, more) => { const w = Math.ceil((l + r) * k), h = Math.ceil((t + b) * k), c = document.createElement('canvas'); c.width = w; c.height = h; v.hw = u * k; v.cx = l * k; v.cy = t * k; const pic = v.render(s, w, h, { beach: false, changed, ...more }); changed = false; if (!pic) return null; c.getContext('2d').drawImage(pic, 0, 0, w, h, 0, 0, w, h); return { img: c, x: plot.x - l, y: plot.y - t, w: l + r, h: t + b }; };
  const side = plot.w / 2 + 4, deep = plot.h / 2 + 4, body = shot(side, side, tall + 2 * u * UP + deep, deep + 6); if (!body) return null; const dx = f.dx * tall, dy = f.dy * tall;
  return { ...body, plot, tall, shade: shot(side + Math.max(0, -dx), side + Math.max(0, dx), deep + Math.max(0, -dy), deep + Math.max(0, dy), { cast: true }) };
}

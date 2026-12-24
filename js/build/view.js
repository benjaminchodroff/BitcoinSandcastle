// Draws a block of sand as spheres seen from above at an angle, and turns a finger's position back into a grain.
import { N, TALL, GROUND, LOCAL, at } from './sand.js';
import { turn } from './tools.js';
import { css, mix, hex, smooth } from '../scene/palette.js';
export const FLAT = .414, UP = 1.12, ROUND = .84;     // how flat the ground looks, layer height, grain radius: all times half a tile
const COLOUR = [null, hex('#ecc777'), hex('#f8f0df'), hex('#cc6a45'), hex('#4d474a')];

export class View {
  constructor() { this.sprites = new Map(); this.rot = 0; this.hw = 10; this.cx = this.cy = 0; this.local = [240, 225, 190]; this.sea = [70, 170, 185]; }
  grid(X, Y) { const m = N - 1; return this.rot === 0 ? [X, Y] : this.rot === 1 ? [Y, m - X] : this.rot === 2 ? [m - X, m - Y] : [m - Y, X]; }
  back(x, y) { const m = N - 1; return this.rot === 0 ? [x, y] : this.rot === 1 ? [m - y, x] : this.rot === 2 ? [m - x, m - y] : [y, m - x]; }
  screen(X, Y, z) { return [this.cx + (X - Y) * this.hw, this.cy + (X + Y - (N - 1)) * this.hw * FLAT - (z - GROUND + .5) * this.hw * UP]; }
  // The spot on layer z under a point on the screen.
  spot(px, py, z) { const u = (px - this.cx) / this.hw, v = (py - this.cy + (z - GROUND + .5) * this.hw * UP) / (this.hw * FLAT) + N - 1, X = Math.round((u + v) / 2), Y = Math.round((v - u) / 2); const [x, y] = this.grid(X, Y); return { x, y, z }; }
  // The nearest grain to the player under a point on the screen.
  pick(s, px, py) {
    const r2 = (this.hw * ROUND) ** 2;
    for (let sum = 2 * N - 2; sum >= 0; sum--) for (let z = TALL - 1; z >= 0; z--) {
      const u = (px - this.cx) / this.hw, y0 = this.cy + (sum - (N - 1)) * this.hw * FLAT - (z - GROUND + .5) * this.hw * UP; if (Math.abs(py - y0) > this.hw) continue;
      for (const d of [Math.floor(u), Math.ceil(u)]) { if ((sum + d) & 1) continue; const X = (sum + d) / 2, Y = (sum - d) / 2; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const [x, y] = this.grid(X, Y); if (!s.mat[at(x, y, z)]) continue; const dx = px - this.cx - d * this.hw, dy = py - y0; if (dx * dx + dy * dy <= r2 * 1.25) return { x, y, z }; }
    }
    return null;
  }
  grain(mat, coarse, wet, shade) { // one picture per kind of grain, kept for reuse
    const r = Math.max(1.2, this.hw * ROUND), key = `${r.toFixed(1)}|${mat === LOCAL ? this.local.map(v => v >> 3) : mat}|${coarse}|${wet}|${shade}`; let k = this.sprites.get(key); if (k) return k;
    if (this.sprites.size > 900) this.sprites.clear();
    k = document.createElement('canvas'); const n = k.width = k.height = Math.ceil(r * 2 + 2), c = k.getContext('2d'), m = n / 2; let col = (mat === LOCAL ? this.local : COLOUR[mat]).map(v => v * (1 - .055 * wet) * (1 - .085 * shade)); if (wet) col = mix(col, [col[0] * .98, col[1] * .88, col[2] * .72], .16 * wet);
    const lite = v => mix(col, [255, 252, 240], v), dark = v => col.map(q => q * (1 - v)), g = c.createRadialGradient(m - r * .32, m - r * .42, r * .08, m, m, r * 1.02);
    g.addColorStop(0, css(lite(coarse ? .55 : .3))); g.addColorStop(coarse ? .3 : .45, css(col)); g.addColorStop(1, css(dark(r < 4 ? .12 : coarse ? .36 : .2))); c.fillStyle = g; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill();
    if (r > 3.5) {
      if (!coarse) { c.save(); c.clip(); let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * r * .92, z = r * (.05 + rnd() * .06); c.fillStyle = css(rnd() < .55 ? dark(.24) : lite(.5), .75); c.beginPath(); c.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, z, 0, 7); c.fill(); } c.restore(); }
      else { c.strokeStyle = css(dark(.5), .5); c.lineWidth = Math.max(.6, r * .07); c.beginPath(); c.arc(m, m, r * .94, 0, 7); c.stroke(); c.fillStyle = css(lite(.8), .7); c.beginPath(); c.ellipse(m - r * .34, m - r * .44, r * .24, r * .14, -.6, 0, 7); c.fill(); }
      if (wet > 2) { c.fillStyle = `rgba(255,255,255,${.22 * (wet - 2)})`; c.beginPath(); c.ellipse(m - r * .3, m - r * .46, r * .3, r * .13, -.55, 0, 7); c.fill(); }
    }
    this.sprites.set(key, k); return k;
  }
  outline(c, z = GROUND - .5, a = 0, b = N - 1) { const p = [[a - .5, a - .5], [b + .5, a - .5], [b + .5, b + .5], [a - .5, b + .5]].map(([X, Y]) => this.screen(X, Y, z)); c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); }
  // opts: beach: draw the ground too. ghost: cells to outline. layer: show a height as a sheet.
  draw(c, s, { beach = true, ghost = null, layer = null } = {}) {
    const { hw } = this, half = (hw * ROUND * 2 + 2) / 2, M = s.mat, [ax, ay] = turn(this.rot, 1, 0), [bx, by] = turn(this.rot, 0, 1), full = (x, y, z) => s.solid(x, y, z);
    const one = (x, y, z, X, Y) => {
      const i = at(x, y, z); if (!M[i]) return; if (z + 1 < TALL && M[i + N * N] && full(x + ax, y + ay, z) && full(x + bx, y + by, z) && full(x + ax + bx, y + ay + by, z) && full(x + ax + bx, y + ay + by, z + 1)) return; // hidden on every side we can see
      let shade = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (full(x + u, y + v, z + 1)) shade++; shade = shade > 2 ? 1 : 0; if (z + 1 < TALL && M[i + N * N]) shade += full(x + bx, y + by, z) ? 2 : 1; // tops are brightest, then the left face, then the right
      const [px, py] = this.screen(X, Y, z); c.drawImage(this.grain(M[i], s.coarse[i], Math.round(s.wet[i] * 4), Math.min(3, shade)), px - half, py - half);
      if (s.crack[i] > 0 && hw > 4) { c.strokeStyle = `rgba(50,25,10,${.35 + s.crack[i] / 400})`; c.lineWidth = Math.max(1, hw * .1); const q = hw * ROUND; c.beginPath(); c.moveTo(px - q * .1, py - q * .8); c.lineTo(px + q * .2, py - q * .25); c.lineTo(px - q * .22, py + q * .1); if (s.crack[i] > 120) { c.lineTo(px + q * .1, py + q * .7); c.moveTo(px + q * .2, py - q * .25); c.lineTo(px + q * .72, py + q * .05); } c.stroke(); }
    };
    const pool = (x, y, X, Y, top) => { const l = s.level(x, y); if (top >= l - .3) return; const [px, py] = this.screen(X, Y, l - 1), foam = s.sea !== null && l - GROUND - s.sea > .7; c.fillStyle = foam ? 'rgba(232,247,247,.7)' : css(this.sea, s.sea === null ? .62 : .74); c.beginPath(); c.moveTo(px, py - hw * FLAT * 1.04); c.lineTo(px + hw * 1.04, py); c.lineTo(px, py + hw * FLAT * 1.04); c.lineTo(px - hw * 1.04, py); c.fill(); };
    const under = s.sea === null ? 0 : smooth((s.sea + 1.7) / 1.4), line = s.sea === null ? -1 : GROUND + s.sea; // under: how far the beach has gone below the sea
    if (beach && under < 1) {
      c.save(); c.globalAlpha = 1 - under; this.outline(c); c.clip();
      for (let sum = 0; sum <= 2 * N - 2; sum++) for (let X = Math.max(0, sum - N + 1); X <= Math.min(N - 1, sum); X++) { const Y = sum - X, [x, y] = this.grid(X, Y); let top = -1; for (let z = 0; z < GROUND; z++) if (M[at(x, y, z)]) { top = z; one(x, y, z, X, Y); } if (top < GROUND - 1) pool(x, y, X, Y, top); }
      c.restore(); if (s.sea === null || s.sea < -1) { c.strokeStyle = 'rgba(90,60,30,.28)'; c.lineWidth = Math.max(1, hw * .1); this.outline(c); c.stroke(); }
    }
    const surf = (X, Y, z) => { const [px, py] = this.screen(X, Y, z), w = Math.sin(s.now * .004 + X * 1.7 + Y) * .25; c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(px, py + hw * .62, hw * (1.05 + w), hw * (.34 + w * .3), 0, 0, 7); c.fill(); }; // foam where the castle meets the water
    if (layer !== null) { c.fillStyle = 'rgba(255,255,255,.14)'; this.outline(c, layer - .5); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.stroke(); }
    const sea = beach && s.sea !== null && s.sea > -2.4;
    for (let sum = 0; sum <= 2 * N - 2; sum++) for (let X = Math.max(0, sum - N + 1); X <= Math.min(N - 1, sum); X++) { const Y = sum - X, [x, y] = this.grid(X, Y); let top = GROUND - 1; for (let z = GROUND; z < TALL; z++) if (M[at(x, y, z)]) { top = z; if (beach && z + .7 < line) continue; one(x, y, z, X, Y); if (beach && line > z - .3 && line <= z + .7 && (!full(x + ax, y + ay, z) || !full(x + bx, y + by, z))) surf(X, Y, z); } if (sea && under < 1 && M[at(x, y, GROUND - 1)]) { c.globalAlpha = 1 - under; pool(x, y, X, Y, top); c.globalAlpha = 1; } }
    if (ghost) { c.fillStyle = 'rgba(255,255,255,.42)'; for (const [x, y, z] of ghost) { if (x < 0 || y < 0 || x >= N || y >= N || z >= TALL) continue; const [px, py] = this.screen(...this.back(x, y), z); c.beginPath(); c.arc(px, py, hw * .5, 0, 7); c.fill(); } }
  }
}
// A small picture of a finished castle for the beach map. Sizes are in world units; `k` is pixels per unit.
export function thumbnail(s, plot, k, local) {
  const v = new View(), u = plot.w / (2 * N); let top = GROUND; for (let z = TALL - 1; z >= GROUND && top === GROUND; z--) for (let i = z * N * N; i < (z + 1) * N * N; i++) if (s.mat[i]) { top = z + 1; break; }
  if (top === GROUND) return null; const h = (top - GROUND + 1) * u * UP + plot.h / 2 + 2, c = document.createElement('canvas'); c.width = Math.ceil((plot.w + 4) * k); c.height = Math.ceil((h + plot.h / 2 + 2) * k);
  v.hw = u * k; v.cx = c.width / 2; v.cy = h * k; v.local = local; v.draw(c.getContext('2d'), s, { beach: false }); return { img: c, x: plot.x - (plot.w + 4) / 2, y: plot.y - h, w: plot.w + 4, h: h + plot.h / 2 + 2, plot };
}

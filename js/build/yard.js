// One plot, opened up: ties the sand, the tools, the picture and the player's fingers together.
import { Sand, N, TALL, GROUND, inside } from './sand.js';
import { TOOLS, cells, describe } from './tools.js';
import { View, FLAT, UP, thumbnail } from './view.js';
import { panel } from './panel.js';
import * as store from './store.js';
import { drawBackdrop } from '../scene/scene.js';
import { css, mix, clamp } from '../scene/palette.js';
import { tide } from '../world.js';
import { reaches, span, NAMES } from '../ui/cards.js';
const TICK = 100, SEA = 40; // SEA: layers of water per full range of tide

export class Yard {
  constructor(G) {
    this.G = G; this.view = new View(); this.o = { tool: 'sand', mat: 1, coarse: 0, wet: .5, size: 2, stencil: 'Block', rot: 0, height: null, mode: 'build', zone: 'powder' };
    this.p = panel(this.o, { close: () => this.close(), undo: () => this.undo(), clear: () => { this.mark(); const s = new Sand(this.plot.zone); this.sand = s; this.done(); }, turn: () => { this.view.rot = this.o.rot = (this.o.rot + 1) % 4; }, mode: m => this.mode(m), tide: () => { this.flood = 0; }, changed: () => { this.dirty = true; } });
    this.cv = this.p.canvas; this.c = this.cv.getContext('2d', { alpha: false }); this.layer = document.createElement('canvas'); this.mask = document.createElement('canvas'); this.back = document.createElement('canvas'); this.fingers = new Map(); this.input();
    addEventListener('pagehide', () => this.keep()); document.addEventListener('visibilitychange', () => document.hidden && this.keep()); addEventListener('resize', () => this.fit());
  }
  get open() { return !!this.plot; }
  enter(plot) {
    this.plot = plot; this.o.zone = plot.zone; const d = store.load(plot); this.sand = d && !(this.G.isLive && store.floodedBetween(plot, d.t, this.G.t)) ? d.sand : new Sand(plot.zone, 1 + (Math.random() * 1e6 | 0));
    this.past = []; this.flood = null; this.acc = 0; this.zoom = 1; this.px = this.py = 0; this.view.rot = this.o.rot = 0; this.o.height = null; this.backAt = 0; this.p.title(`${NAMES[plot.zone]} #${plot.n}`); this.p.root.hidden = false; this.p.note(''); this.mode('build'); this.p.show();
  }
  close() { this.keep(); this.stopStroke(); this.plot = null; this.p.root.hidden = true; this.G.castles = null; }
  keep() { if (this.plot && this.touched) { store.save(this.plot, this.sand, this.G.t); this.touched = false; } }
  mode(m) { this.o.mode = m; this.stopStroke(); this.zoom = 1; this.px = this.py = 0; if (m === 'play') this.view.rot = 0; else this.view.rot = this.o.rot; this.fit(); this.p.show(); }
  fit() {
    if (!this.plot) return; const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight, wide = w > h, build = this.o.mode === 'build'; for (const k of [this.cv, this.layer, this.mask, this.back]) { k.width = Math.round(w * d); k.height = Math.round(h * d); }
    const room = wide ? { x: build ? 118 : 0, w: w - (build ? 260 : 0), y: 40, h: h - 48 } : { x: 0, w, y: 60, h: h - (build ? 352 : 90) }; // what the buttons leave free
    const base = Math.min(room.w / (2 * N + 1), room.h / (2 * N * FLAT + (build ? 9 : 13) * UP)) * (build ? 1 : .86);
    this.view.hw = base * d * this.zoom; this.view.cx = (room.x + room.w / 2) * d + this.px; this.view.cy = (room.y + room.h) * d - (N * FLAT + .5) * base * d + this.py - (build ? 0 : h * .03 * d); this.d = d; this.dirty = true; this.backAt = 0;
  }

  // ---- fingers: one works the tool, two move and zoom
  input() {
    const cv = this.cv, pos = e => [e.clientX * this.d, e.clientY * this.d];
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, pos(e)); if (this.fingers.size === 1) this.start(...pos(e)); else if (this.fingers.size === 2) { if (this.stroke && performance.now() - this.stroke.t < 260 && this.stroke.marked) this.undo(); this.stopStroke(); this.pinch = this.pair(); } });
    cv.addEventListener('pointermove', e => { if (!this.fingers.has(e.pointerId)) return; this.fingers.set(e.pointerId, pos(e)); if (this.fingers.size === 1) this.drag(...pos(e)); else if (this.pinch) { const q = this.pair(), z = clamp(this.zoom * q.d / this.pinch.d, 1, 3.5), k = z / this.zoom; const o = this.base(); this.px = q.x - o.x - (this.pinch.x - o.x - this.px) * k; this.py = q.y - o.y - (this.pinch.y - o.y - this.py) * k; this.zoom = z; if (z === 1) this.px = this.py = 0; this.pinch = q; this.fit(); } });
    const up = e => { if (!this.fingers.delete(e.pointerId)) return; if (this.pinch) { if (!this.fingers.size) this.pinch = null; return; } this.end(e.type === 'pointerup'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.1 : .9), 1, 3.5); if (this.zoom === 1) this.px = this.py = 0; this.fit(); }, { passive: true });
  }
  pair() { const [a, b] = [...this.fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; }
  base() { return { x: this.view.cx - this.px, y: this.view.cy - this.py }; }
  mark() { this.past.push(this.sand.copy()); if (this.past.length > 25) this.past.shift(); }
  undo() { const s = this.past.pop(); if (s) { s.now = this.sand.now; s.quiet = 0; this.sand = s; this.done(); } }
  done() { this.dirty = this.touched = true; this.sand.quiet = 0; }
  start(px, py) {
    if (this.o.mode !== 'build') return; const o = this.o, hit = this.view.pick(this.sand, px, py); this.stroke = { t: performance.now(), px, py, hit, seen: new Set() }; const k = this.stroke;
    if (o.tool === 'look') { if (hit) { const d = describe(this.sand, hit); this.p.note(`<b>${d.title}</b><dl>${d.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`); } else this.p.note(''); return; }
    k.z = o.tool === 'sand' && o.height !== null ? GROUND + o.height : hit ? hit.z + 1 : GROUND; if (o.tool === 'bucket' || o.tool === 'stencil') { this.aim(px, py); return; }
    this.mark(); k.marked = true; this.drag(px, py, true);
  }
  aim(px, py) { const h = this.view.pick(this.sand, px, py), at = h ? { x: h.x, y: h.y, z: h.z + 1 } : this.view.spot(px, py, GROUND); this.stroke.at = at; this.ghost = cells(this.o, at); this.dirty = true; }
  drag(px, py, first) {
    const k = this.stroke, o = this.o; if (!k || o.tool === 'look') return; if (o.tool === 'bucket' || o.tool === 'stencil') { this.aim(px, py); return; }
    if (o.tool === 'sand') { // fill in between two finger positions, always on the layer where the stroke began
      const n = first ? 1 : Math.max(1, Math.ceil(Math.hypot(px - k.px, py - k.py) / (this.view.hw * .7))); for (let i = 1; i <= n; i++) { const c = first && k.hit && o.height === null ? { x: k.hit.x, y: k.hit.y, z: k.z } : this.view.spot(k.px + (px - k.px) * i / n, k.py + (py - k.py) * i / n, k.z); this.use(c); } k.px = px; k.py = py; return;
    }
    if (o.tool === 'knife') { if (!first && Math.hypot(px - k.px, py - k.py) < this.view.hw * .9) return; k.px = px; k.py = py; const hit = this.view.pick(this.sand, px, py); if (hit) this.use({ hit }); return; }
    k.px = px; k.py = py; if (first && o.tool !== 'drip') this.held();
  }
  held() { // tools that keep working while the finger rests
    const k = this.stroke, h = this.view.pick(this.sand, k.px, k.py); if (this.o.tool === 'drip') { const c = h && (k.on = k.on && Math.hypot(k.px - k.ox, k.py - k.oy) < this.view.hw ? k.on : h) || this.view.spot(k.px, k.py, GROUND); k.ox ??= k.px; k.oy ??= k.py; if (Math.hypot(k.px - k.ox, k.py - k.oy) >= this.view.hw) { k.ox = k.px; k.oy = k.py; k.on = null; } this.use(c); } else if (this.o.tool === 'shovel' && (!h || h.z < GROUND)) this.use(this.view.spot(k.px, k.py, GROUND - 1)); // a hole is dug where it opens, not where its walls are
    else if (h) this.use(h);
  }
  use(c) { if (c.hit || inside(c.x, c.y, 0)) if (TOOLS[this.o.tool](this.sand, this.o, c)) { this.done(); this.stroke && (this.stroke.used = true); } }
  end(ok) { const k = this.stroke; if (k && ok && k.at) { this.mark(); if (TOOLS[this.o.tool](this.sand, this.o, k.at)) this.done(); else this.past.pop(); } if (k && k.marked && !k.used) this.past.pop(); this.stopStroke(); this.keep(); }
  stopStroke() { this.stroke = null; if (this.ghost) { this.ghost = null; this.dirty = true; } }

  // ---- every frame
  frame(dt, S) {
    const s = this.sand, z = this.plot.zone; let ticked = false; this.acc += dt * 1000;
    if (this.flood !== null) { this.flood += dt; s.sea = Math.min(4, -3 + this.flood * .2); s.fury = 22; if (this.flood > 60) { this.flood = null; s.fury = 1; } }
    else if (z !== 'powder') { const sea = (tide(this.G.t) - store.plotLevel(this.plot.y)) * SEA; s.sea = sea > -4 ? Math.min(6, sea) : null; }
    while (this.acc >= TICK) { this.acc -= TICK; if (this.stroke && this.o.mode === 'build' && (this.o.tool === 'drip' || ['shovel', 'pat', 'water'].includes(this.o.tool) && performance.now() - this.stroke.t > 280 && (this.beat = !this.beat))) this.held(); ticked = true; if (s.step(TICK)) this.dirty = this.touched = true; }
    if (this.acc > 1000) this.acc = 0; const waves = s.sea !== null && s.sea > -2.4, now = performance.now(), c = this.c;
    if (now - (this.keptAt || 0) > 4000) { this.keptAt = now; this.keep(); this.p.time(this.left()); }
    if (now - this.backAt > (this.o.mode === 'play' || waves ? 30 : 450)) { this.backAt = now; const b = this.back.getContext('2d'); drawBackdrop(b, S, z, this.G.life, s.sea === null ? -9 : s.sea); }
    const base = S.base[z === 'powder' ? 'powder' : z], amb = this.o.mode === 'build' ? mix(S.L.amb, [255, 255, 255], .3 * S.L.night) : S.L.amb, key = css(amb) + css(base); if (key !== this.lit) { this.lit = key; this.dirty = true; } this.view.local = base; this.view.sea = mix(S.base.shallow, S.base.sea, .35);
    if (this.dirty || waves && ticked) this.bake(amb); // water only moves on a tick
    c.drawImage(this.back, 0, 0); c.drawImage(this.layer, 0, 0); this.dirty = false;
  }
  bake(amb) { // the castle on its own sheet, lit like everything around it
    const L = this.layer.getContext('2d'), M = this.mask.getContext('2d'), { width: w, height: h } = this.layer; L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, w, h); this.view.draw(L, this.sand, { ghost: this.ghost, layer: this.o.mode === 'build' && this.o.tool === 'sand' && this.o.height !== null ? GROUND + this.o.height : null });
    M.clearRect(0, 0, w, h); M.drawImage(this.layer, 0, 0); L.globalCompositeOperation = 'multiply'; L.fillStyle = css(amb); L.fillRect(0, 0, w, h); L.globalCompositeOperation = 'destination-in'; L.drawImage(this.mask, 0, 0);
  }
  left() { if (this.plot.zone === 'powder') return ''; const at = reaches(this.G.t, this.plot.y); return at === null ? '' : at <= this.G.t ? 'High water' : `Water in ${span(at - this.G.t)}`; }
  // Small pictures of every castle, for the beach.
  pictures(k, base) { return store.standing(this.G.t, this.G.isLive).map(({ plot, sand }) => thumbnail(sand, plot, k, base[plot.zone])).filter(Boolean); }
}

// One plot, opened up: ties the sand, the tools, the picture and the player's fingers together.
import { size } from '../ui/size.js';
import { pic, line } from './icons.js';
import { Sand, N, GROUND, WAVE, SLOPE, inside } from './sand.js';
import { TOOLS, outline, describe } from './tools.js';
import { View, FLAT, UP, COLOURS, thumbnail, canDraw } from './view.js';
import { panel } from './panel.js';
import * as store from './store.js';
import { id } from '../net/shared.js';
import { extras } from './extras.js';
import { fine, thick, layerAt, mirrors, bead, reach, hollow, lift, turned } from './craft.js';
import { strain } from './loads.js';
import { drawEffects } from './effects.js';
import { drawBackdrop, backdropY } from '../scene/scene.js';
import { css, mix, clamp } from '../scene/palette.js';
import { FREE, HITS, isDry, due, kindFor, visitor, hitsBy, stamp, CLEAR } from './free.js';
import { drawLit } from '../life/walkers.js';
import { close as closePay } from '../pay/pay.js';
import { gone, wavesFrom } from './flood.js';
import { wadeAt, seaAt, owe, pay, upTo, NAP } from './wear.js';
import { SHORE_LOW, SHORE_HIGH } from '../scene/layout.js';
import { reaches, span, bid, payFor, NAMES } from '../ui/cards.js';
const TICK = 100, SEEN = 1.25;
const wade = (S, p) => wadeAt(S.shore, p), WAVES = -.2; // the waterline is this far short of a plot when its first waves arrive
const POURS = { drip: 1, water: 1 }, HOLDS = { shovel: 1, pat: 1 };

export class Yard {
  constructor(G) {
    this.G = G; this.view = new View(); this.o = { tool: 'sand', mat: 1, coarse: 0, wet: .5, size: 2, stencil: 'Wall', bucket: 'Castle', turn: 0, standing: false, rot: 0, layer: 1, mode: 'build', zone: 'powder', k: 1, form: 'Ball', big: 6, tall: 16, up: true, hollow: false, still: false, mirror: 0, strain: false, piece: null, taking: 'copy' };
    this.p = panel(this.o, { close: () => this.leave(), more: () => this.x.open(), bid: () => bid(this.plot, this.G), photo: () => this.x.photo(), undo: () => this.undo(), clear: async () => { if ((this.before || this.sand).built() && !await this.p.ask('Clear everything you have built here?', 'Clear it', 'Keep it')) return; if (!this.plot) return; this.mark(); const s = new Sand(this.plot.zone); this.sand = s; this.done(); this.free = false; this.fit(); }, turn: () => this.turn(1), left: () => this.turn(3), fit: () => { this.free = false; this.view.angle = 0; this.fit(); }, in: () => this.zoomBy(1.3), out: () => this.zoomBy(1 / 1.3), mode: m => this.mode(m), tide: () => this.testTide(), rescue: () => { const s = store.rescue(this.plot); if (s) { this.mark(); this.sand = s; this.done(); this.free = false; this.fit(); } this.p.note(''); }, changed: () => { this.dirty = true; },
      picked: () => { this.letGo(); if (this.o.tool === 'piece') this.p.note('Drag a box around what you want to pick up. It takes everything from the layer you chose upwards.', 7000); if (this.o.tool === 'tube') this.p.note(this.o.up ? 'Draw in the air with your finger, up and down, for arches, tails and tentacles.' : 'Draw along the layer with your finger.', 6000); },
      still: () => this.hold(!this.o.still), mirror: () => { this.o.mirror = { 0: 2, 2: 4, 4: 0 }[this.o.mirror]; if (this.o.mirror) this.p.note(this.o.mirror === 2 ? 'What you do on one side is done on the other side too.' : 'What you do is done on all four sides.', 4000); }, strain: () => { this.o.strain = !this.o.strain; this.dirty = true; if (this.o.strain) this.p.note('Green is strong. Yellow is near its limit. Red will not hold.', 6000); },
      hollow: () => { this.mark(); const n = hollow(this.sand); if (n) { this.done(); this.keep(); } else this.past.pop(); this.p.note(n ? `Took ${n.toLocaleString('en')} grains out of the inside. Undo brings them back.` : 'Nothing here is thick enough to hollow out.', 5000); }, spin: () => { if (this.o.piece) this.o.piece = turned(this.o.piece); }, drop: () => this.letGo() });
    this.cv = this.p.canvas; this.c = this.cv.getContext('2d', { alpha: false }); this.layer = document.createElement('canvas'); this.back = document.createElement('canvas'); this.fingers = new Map(); this.fx = []; this.sharp = 1; this.x = extras(this, this.p.root); this.input();
    addEventListener('pagehide', () => this.keep()); document.addEventListener('visibilitychange', () => document.hidden && this.keep()); addEventListener('resize', () => this.fit());
  }
  get open() { return !!this.plot; }
  // look: just to see the castle, close up.
  enter(plot, look) {
    this.o.testing = this.G.testing;    this.plot = plot; this.o.zone = plot.zone; let d = store.load(plot); this.locked = !!d?.locked; if (d && !d.locked && gone(plot, d, Date.now())) { store.wash(plot); d = null; } const worn = d && !d.locked && this.G.wear.of(plot); this.wall = Date.now(); this.debt = worn ? worn.debt && { ...worn.debt } : d && !d.locked ? owe(plot, wavesFrom(plot, d), this.wall) : null; this.sand = worn ? worn.sand.copy() : d && !d.locked ? d.sand : new Sand(plot.zone, 1 + (Math.random() * 1e6 | 0));
    this.finished = d?.f || 0; this.other = !!d?.other; this.still = this.other || !!this.finished && this.G.shared.on(plot); this.name = d?.name || ''; this.o.done = !!this.finished || this.other; this.o.bid = plot.zone === 'powder' && !!payFor(plot, this.G); this.due = plot.zone === 'path' && d && !d.locked ? due(plot, d) : Infinity; this.hits = 0; if (this.due < Date.now() - CLEAR) { store.clear(plot); this.enter(plot); return; } // someone was here while nobody looked
    this.p.tide(this.testName()); this.keptAt = 0; this.past = []; this.flood = null; this.edge = null; this.acc = 0; this.zoom = 1; this.px = this.py = 0; this.view.rot = this.o.rot = 0; this.view.angle = 0; this.free = false; this.o.layer = 1; this.o.k = 1; this.o.still = this.o.strain = false; this.o.mirror = 0; this.letGo(); this.backAt = 0; this.p.title(this.name || this.label0()); this.p.root.hidden = false; this.p.note(canDraw() ? '' : 'This browser cannot draw castles. Please update it.'); if (this.locked) this.p.note('This castle was made with a newer version. Please refresh the page. Your castle is safe.', 20000); if (canDraw() && !d && plot.zone === 'semi' && store.hasLost(plot)) this.p.note(`The tide took your last castle. <button data-act="rescue" ${pic('undo', 'Bring it back')}</button>`, 12000); this.grow = look ? 0 : 1; this.mode(this.finished || this.other || look ? 'play' : 'build'); this.p.show();
  }
  // On the Surf the sea keeps off until the castle is finished.
  get waits() { if (this.plot.zone !== 'wet' || this.finished) return false; return this.mine() || Date.now() < wavesFrom(this.plot, store.peek(this.plot) || { t: 0 }); }
  label0() { return `${NAMES[this.plot.zone]} #${this.plot.n}`; }
  mine() { return !this.finished && !this.locked && !this.other; } // may it still be changed?
  letGo() { this.o.piece = null; this.box = null; this.ghost = null; this.dirty = true; }
  // Hold still: nothing falls, and no water moves, until it is let go. Then the rules are back, and what cannot stand comes down. Undo brings it back.
  hold(on) { if (this.o.still === on) return; this.o.still = on; if (on) { this.p.note('Nothing falls while you build. Press it again to let go.', 5000); return; } this.sand.frozen = false; this.mark(); this.sand.quiet = 0; this.p.note('Let go. If something falls, Undo brings it back.', 5000); }
  rename(n) { if (!this.mine()) return; this.name = n; this.p.title(n || this.label0()); this.touched = true; this.keep(); }
  adopt(sand, name) { // a castle from a file
    if (!this.mine()) return false; if (this.before) this.testTide(); this.mark(); this.sand = sand; if (name) this.rename(name); this.mode('build'); this.done(); this.keep(); this.fit(); return true;
  }
  testName() { return this.plot.zone === 'path' ? 'Test visitor' : 'Test high tide'; }
  // On the free plots nobody owns a castle, so leaving finishes it for good. It asks first.
  ends() { return FREE[this.plot.zone] && this.mine() && (this.before || this.sand).built(); }
  async leave() { if (this.ends()) { const p = this.plot; if (!await this.p.ask(p.zone === 'wet' ? 'Finish this castle? Then the waves come, and nobody can change it any more, not even you.' : 'Finish this castle? Once it is finished, nobody can change it any more, not even you.', 'Finish it', 'Keep building', true)) return; if (this.plot !== p || !this.ends()) return; if (this.before) this.testTide(); this.finished = Date.now(); this.touched = true; } this.close(); }
  close() { this.x.close(); closePay(); if (this.before) this.testTide(); this.rest(); this.keep(); if (this.still && !this.hits) this.G.wear.back(this.plot, this.sand, this.debt); this.p.note(''); this.stopStroke(); this.plot = null; this.p.root.hidden = true; this.G.castles = null; }
  keep() { if (this.still) this.touched = false; if (this.debt) return; // it is saved once the waves it missed have been made up for
    if (this.plot && this.touched && !this.before && !this.locked && !this.hits) { if (!store.save(this.plot, this.sand, this.finished, this.name)) this.p.note('This phone is not letting the game save.'); if (this.plot.zone === 'path') this.due = this.sand.built() ? due(this.plot, { f: this.finished, t: Date.now() }) : Infinity; this.touched = false; } }
  // Lets what is still falling land before the castle is kept, because it will stand as it is left.
  rest() { const s = this.sand; if (this.o.still) { this.o.still = false; s.frozen = false; s.quiet = 0; this.touched = true; } if (!this.mine() && !this.touched || this.other || this.hits || !isDry(this.plot.zone)) return; const t = performance.now(); for (let i = 0; i < 200 && s.quiet <= 25 && performance.now() - t < 900; i++) if (s.step(TICK)) this.touched = true; }
  // A practice run: the castle is safe, and comes back at a touch.
  testTide() {
    if (this.before) { const s = this.before; this.before = null; this.flood = null; this.hits = 0; this.due = this.trueDue; s.sea = null; s.fury = 1; s.quiet = 0; this.sand = s; this.dirty = true; this.p.tide(this.testName()); return; }
    this.keep(); this.trueDue = this.due; if (this.plot.zone === 'path') { this.before = this.sand.copy(); this.due = Date.now() + 3000; this.p.tide('Stop'); return; } this.from = this.sand.sea ?? -99; this.before = this.sand.copy(); this.flood = 0; this.p.tide('Stop');
  }
  turn(n) { this.view.rot = this.o.rot = (this.o.rot + n) % 4; this.dirty = true; this.p.show(); }
  // In Play: walk around the castle. It keeps its place on the screen.
  walkAround(a) { const v = this.view, h = (N - 1) / 2, c = this.heart(), at = () => { const [X, Y] = v.back(c[0], c[1]); return [(X - Y) * v.hw, (X + Y - 2 * h) * v.hw * FLAT]; }, was = at(); v.angle = (v.angle + a) % (Math.PI * 2); const now = at(); this.free = true; this.px += was[0] - now[0]; this.py += was[1] - now[1]; this.fit(); }
  heart() { let x = 0, y = 0, n = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (this.sand.top(i, j) >= GROUND) { x += i; y += j; n++; } return n ? [x / n, y / n] : [(N - 1) / 2, (N - 1) / 2]; }
  zoomBy(k) { this.free = true; const z = clamp(this.zoom * k, .35, 8), q = z / this.zoom, mid = this.mid * this.d; this.px *= q; this.py = mid - this.base().y - (mid - this.base().y - this.py) * q; this.zoom = z; this.fit(); }
  mode(m) { if (m === 'build' && (this.finished || this.other)) return; if (m === 'build' && this.before) this.testTide(); this.o.mode = m; if (m === 'play' && this.o.still) { this.hold(false); this.p.show(); } this.letGo(); this.stopStroke(); this.free = false; this.view.angle = 0; if (m === 'play') this.view.rot = 0; else this.view.rot = this.o.rot; this.fit(); this.p.show(); }
  fit() {
    if (!this.plot) return; const d = Math.min(2, devicePixelRatio || 1), w = size.w, h = size.h, wide = w > h, build = this.o.mode === 'build'; for (const k of [this.cv, this.layer, this.back]) { k.width = Math.round(w * d); k.height = Math.round(h * d); }
    const room = wide ? { x: build ? 172 : 0, w: w - (build ? 318 : 0), y: 54, h: h - (build ? 74 : 116) } : { x: 0, w, y: build ? 104 : 60, h: h - (build ? h > 780 ? 520 : 470 : 126) }; // what the buttons leave free
    const base = Math.min(room.w / (2 * N + 1), room.h / (2 * N * FLAT + (build ? 18 : 26) * UP)) * (build ? 1 : .86);
    if (!this.free) { // stand back far enough to see the whole castle, top to bottom
      const h = this.sand.height(); this.zoom = Math.min(1, room.h / ((2 * N * FLAT + (h + 3) * UP) * base)); this.px = 0; this.py = (N * FLAT + .5) * base * d * (1 - this.zoom);
    }
    if (!this.free && !build) this.closeUp(room, base * d, d);
    this.mid = room.y + room.h / 2; { const k = build ? fine(this.zoom) : 1; if (Math.abs(k - this.o.k) > .01) { this.o.k = k; if (thick(this.o) === 2) this.o.layer = Math.floor(this.o.layer); this.p.show(); } } this.view.hw = base * d * this.zoom; this.view.cx = (room.x + room.w / 2) * d + this.px; this.view.cy = (room.y + room.h) * d - (N * FLAT + .5) * base * d + this.py - (build ? 0 : h * .03 * d); this.d = d; this.dirty = true; this.backAt = 0;
  }

  // In Play the castle is in the middle, and always seen from the same distance, so that grains look the same size. Only a very big one is seen from further back.
  closeUp(room, unit, d) {
    let l = 99, r = -99, t = 99, b = -99; const s = this.sand; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const z = s.top(x, y); if (z < GROUND) continue; const [X, Y] = this.view.back(x, y), u = X - Y, v = (X + Y - N + 1) * FLAT; l = Math.min(l, u - 1); r = Math.max(r, u + 1); t = Math.min(t, v - (z - GROUND + 1.5) * UP); b = Math.max(b, v + 1); } if (r < l) return;
    const hw = Math.min(room.w * d * .8 / (r - l), (room.h - 40) * d * .8 / (b - t), unit * SEEN); this.zoom = hw / unit; this.px = -(l + r) / 2 * hw; const cy = (room.y + room.h) * d - (N * FLAT + .5) * unit - size.h * .03 * d; this.py = (room.y + room.h * .53) * d - (t + b) / 2 * hw - cy;
  }

  // ---- fingers: one works the tool, two move and zoom
  input() {
    const cv = this.cv; for (const k of ['touchstart', 'contextmenu']) cv.addEventListener(k, e => e.preventDefault(), { passive: false }); // no magnifier or menu when a finger rests
    const pos = e => [e.clientX * this.d, e.clientY * this.d];
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, pos(e)); this.lastX = e.clientX; if (this.fingers.size === 1) this.start(...pos(e)); else if (this.fingers.size === 2) { if (this.stroke && performance.now() - this.stroke.t < 260 && this.stroke.marked) this.undo(); this.stopStroke(); this.pinch = this.pair(); this.twist = this.pinch.a; } });
    cv.addEventListener('pointermove', e => { if (!this.fingers.has(e.pointerId)) return; this.fingers.set(e.pointerId, pos(e)); if (this.fingers.size === 1) { if (this.o.mode === 'play') { const x = e.clientX; if (this.lastX !== undefined && !this.pinch) this.walkAround((this.lastX - x) * .008); this.lastX = x; } else this.drag(...pos(e)); } else if (this.pinch) { const q = this.pair(), z = clamp(this.zoom * q.d / this.pinch.d, .35, 8), k = z / this.zoom; const o = this.base(); this.px = q.x - o.x - (this.pinch.x - o.x - this.px) * k; this.py = q.y - o.y - (this.pinch.y - o.y - this.py) * k; this.zoom = z; this.free = true; let t = q.a - this.twist; t -= Math.PI * Math.round(t / Math.PI); if (Math.abs(t) > .6 && this.o.mode === 'build') { this.turn(t > 0 ? 3 : 1); this.twist = q.a; } let a = q.a - this.pinch.a; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); this.pinch = q; this.fit(); if (this.o.mode === 'play') this.walkAround(a); } });
    const up = e => { if (!this.fingers.delete(e.pointerId)) return; if (this.pinch) { if (!this.fingers.size) this.pinch = null; return; } this.end(e.type === 'pointerup'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { this.zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: true });
  }
  pair() { const [a, b] = [...this.fingers.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
  base() { return { x: this.view.cx - this.px, y: this.view.cy - this.py }; }
  mark() { this.past.push(this.sand.copy()); if (this.past.length > 15) this.past.shift(); }
  undo() { const s = this.past.pop(); if (s) { s.now = this.sand.now; s.quiet = 0; this.sand = s; this.done(); } }
  done() { this.dirty = this.touched = true; this.sand.quiet = 0; }
  start(px, py) {
    if (this.o.mode !== 'build') return; const o = this.o, hit = this.view.pick(this.sand, px, py); this.stroke = { t: performance.now(), px, py, hit, seen: new Set() }; const k = this.stroke;
    if (o.tool === 'look') { if (hit) { const d = describe(this.sand, hit); this.p.note(`<b>${d.title}</b><dl>${d.rows.map(([a, b, k]) => line(k, a, b)).join('')}</dl>`); } else this.p.note(''); return; }
    k.z = layerAt(o); if (o.tool === 'piece' && !o.piece) { const c = this.view.spot(px, py, k.z); k.box = [c.x, c.y, c.x, c.y]; this.box = k.box; return; } if (['bucket', 'stencil', 'shape', 'piece'].includes(o.tool)) { this.aim(px, py); return; }
    this.mark(); k.marked = true; if (o.tool === 'tube') { const c = hit && hit.z >= k.z ? hit : this.view.spot(px, py, k.z), [X, Y] = this.view.back(c.x, c.y); k.air = [X, Y, c.z, px, py]; k.last = [X, Y, c.z]; k.hold = true; } this.drag(px, py, true);
  }
  aim(px, py) { this.stroke.at = this.view.spot(px, py, this.stroke.z); this.ghost = outline(this.o, this.stroke.at); this.dirty = true; }
  drag(px, py, first) {
    const k = this.stroke, o = this.o; if (!k || o.tool === 'look') return; if (k.box) { const c = this.view.spot(px, py, k.z); k.box[2] = c.x; k.box[3] = c.y; this.dirty = true; return; } if (['bucket', 'stencil', 'shape', 'piece'].includes(o.tool)) { this.aim(px, py); return; } if (o.tool === 'tube') { this.tube(px, py); return; }
    if (o.tool === 'paint') { const n = first ? 1 : Math.max(1, Math.min(24, Math.ceil(Math.hypot(px - k.px, py - k.py) / (this.view.hw * reach(o))))); for (let i = 1; i <= n; i++) { const h = this.view.pick(this.sand, k.px + (px - k.px) * i / n, k.py + (py - k.py) * i / n); if (h) this.use({ hit: h, x: h.x, y: h.y }); } k.px = px; k.py = py; return; }
    if (o.tool === 'sand') { // fill in between two finger positions, always on the layer where the stroke began
      const n = first ? 1 : Math.max(1, Math.ceil(Math.hypot(px - k.px, py - k.py) / (this.view.hw * Math.max(.7, [1.2, 2, 3][o.size - 1] / o.k)))); for (let i = 1; i <= n; i++) { const c = this.view.spot(k.px + (px - k.px) * i / n, k.py + (py - k.py) * i / n, k.z); this.use(c); } k.px = px; k.py = py; return;
    }
    if (o.tool === 'knife') { if (!first && Math.hypot(px - k.px, py - k.py) < this.view.hw * 1.6 / Math.min(2, o.k)) return; k.px = px; k.py = py; const hit = this.view.pick(this.sand, px, py); if (hit) this.use({ hit }); return; }
    k.px = px; k.py = py; if (first) this.held();
  }
  // Follows the finger through the air: on the upright plane that faces you, or along the layer.
  tube(px, py) {
    const k = this.stroke, o = this.o, v = this.view, [X, Y, z, x0, y0] = k.air, d = (px - x0) / (2 * v.hw), to = o.up ? [X + d, Y - d, Math.max(GROUND, z - (py - y0) / (v.hw * UP))] : [...v.flat(px, py, z), z], from = k.last, n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / Math.max(.4, reach(o) * .5))); let any = 0;
    for (let i = 1; i <= Math.min(n, 200); i++) { const p = from.map((a, j) => a + (to[j] - a) * i / n), [x, y] = v.grid(p[0], p[1]); any += bead(this.sand, o, x, y, p[2]); } k.last = to; if (any) { this.done(); k.used = true; }
  }
  held() { // tools that keep working while the finger rests
    const k = this.stroke, tool = this.o.tool; if (tool === 'drip') { // it pours on one spot until the finger moves away
      if (!k.on || Math.hypot(k.px - k.ox, k.py - k.oy) > this.view.hw * 3) { k.on = this.view.pick(this.sand, k.px, k.py) || this.view.spot(k.px, k.py, GROUND); k.ox = k.px; k.oy = k.py; } this.use(k.on); this.pour(k.on); return;
    }
    const h = this.view.pick(this.sand, k.px, k.py), c = tool === 'shovel' && (!h || h.z < GROUND) || !h ? this.view.spot(k.px, k.py, GROUND - 1) : h; // a hole is dug where it opens, not where its walls are
    this.use(c); if (tool === 'water') this.pour(c); if (tool === 'pat') this.fx.push({ kind: 'pat', x: c.x, y: c.y, z: this.sand.top(c.x, c.y), size: this.o.size, age: 0 });
  }
  pour(c) { if (inside(c.x, c.y, 0)) this.stream = { kind: this.o.tool, x: c.x, y: c.y, size: this.o.size, colour: COLOURS[this.o.mat], until: performance.now() + 220 }; }
  use(c) { for (const [x, y] of mirrors(this.o, c.hit ? c.hit.x : c.x, c.hit ? c.hit.y : c.y)) { const q = { ...c, x, y, ...(c.hit ? { hit: { ...c.hit, x, y } } : {}) }; if (q.hit || inside(x, y, 0)) if (TOOLS[this.o.tool](this.sand, this.o, q)) { this.done(); this.stroke && (this.stroke.used = true); } } }
  end(ok) { const k = this.stroke; if (k?.box) { this.box = null; const got = ok && lift(this.sand, k.box, k.z); this.o.piece = got || null; this.stopStroke(); this.dirty = true; this.p.note(got ? `Now ${this.o.taking === 'move' ? 'move' : 'copy'} it: put your finger where it should go, and let go.` : 'There is nothing in that box.', 5000); this.p.show(); return; }
    if (k && ok && k.at) { this.mark(); if (TOOLS[this.o.tool](this.sand, this.o, k.at)) this.done(); else this.past.pop(); if (this.o.tool === 'piece' && this.o.taking === 'move') { this.letGo(); this.p.show(); } } if (k && k.marked && !k.used) this.past.pop(); this.stopStroke(); this.keep(); const tall = this.sand.height(); if (!this.free && tall !== this.seen) { this.seen = tall; this.fit(); } }
  stopStroke() { this.stroke = null; if (this.ghost) { this.ghost = null; this.dirty = true; } }

  // ---- every frame
  frame(dt, S) {
    if (this.grow < 1) { this.grow = Math.min(1, this.grow + dt / .5); this.fit(); const e = 1 - (1 - this.grow) ** 3, k = .3 + .7 * e, v = this.view, mx = size.w * this.d / 2, my = size.h * this.d * .62; v.cx = mx + (v.cx - mx) * k; v.cy = my + (v.cy - my) * k; v.hw *= k; } // walk up to it
    const s = this.sand, z = this.plot.zone; let ticked = false; this.acc += dt * 1000; const wall = Date.now(); if (this.stroke) this.debt = null;
    const waits = this.waits; if (waits) this.debt = null; else if (wall - this.wall > NAP && !this.before) this.debt = owe(this.plot, this.debt ? upTo(this.debt) : this.wall, wall); this.wall = wall; // the phone slept with the castle open
    if (this.debt && !this.before) { const from = performance.now(); s.face = this.view.rot; do { if (pay(s, this.debt)) this.dirty = this.touched = true; if (!this.debt.n) this.debt = null; } while (this.debt && performance.now() - from < 12); }
    if (this.flood !== null) { this.flood += dt; s.sea = Math.max(this.from, Math.min(9, -7 + this.flood * .5)); s.fury = 5; if (this.flood > 60) { this.flood = null; s.fury = 1; } }
    else if (!this.before) s.sea = isDry(z) || waits ? null : seaAt(wade(S, this.plot));
    s.face = this.view.rot; const goal = this.before && this.flood !== null ? s.sea / SLOPE + .5 : waits ? Math.min(-.3, wade(S, this.plot)) : wade(S, this.plot); this.edge = this.edge === null ? goal : this.edge + (goal - this.edge) * Math.min(1, dt * 3); this.up = (this.up || 0) + (this.runUp() - (this.up || 0)) * Math.min(1, dt * 7);
    this.visit(s); while (this.acc >= TICK) { this.acc -= TICK; if (this.stroke && this.o.mode === 'build' && (POURS[this.o.tool] || HOLDS[this.o.tool] && performance.now() - this.stroke.t > 280 && (this.beat = !this.beat))) this.held(); ticked = true; s.frozen = !this.before && (this.o.still || !!this.stroke?.hold); if (s.step(TICK)) this.dirty = this.touched = true; }
    if (this.acc > 1000) this.acc = 0; const waves = s.sea !== null && s.sea > -WAVE - SLOPE / 2 - .4, now = performance.now(), c = this.c;
    if (now - (this.keptAt || 0) > 4000) { this.keptAt = now; this.keep(); this.p.time(this.before ? null : this.left()); }
    if (now - this.backAt > (this.o.mode === 'play' || waves ? 30 : 450)) { this.backAt = now; const b = this.back.getContext('2d'); drawBackdrop(b, S, z, this.G.life, this.shore(), this.view.angle, 0, this.view.screen((N - 1) / 2, (N - 1) / 2, GROUND - .5)); }
    const base = S.base[z], amb = this.o.mode === 'build' ? mix(S.L.amb, [255, 255, 255], .3 * S.L.night) : S.L.amb, key = css(amb) + css(base); if (key !== this.lit) { this.lit = key; this.dirty = true; } this.view.local = base; this.view.sea = mix(S.base.shallow, S.base.sea, .35); const v = S.views[S.zonteK > .5 ? 1 : 0]; this.view.light(v.lamp, S.L.night);
    if (this.dirty || waves && ticked) { this.bake(amb); this.pace(dt); } // water only moves on a tick
    c.drawImage(this.back, 0, 0); c.drawImage(this.layer, 0, 0); this.dirty = false;
    if (this.o.mode === 'build') { if (this.o.layer > 1 && ['sand', 'bucket', 'stencil', 'shape', 'piece', 'tube'].includes(this.o.tool)) this.view.sheet(c, layerAt(this.o)); if (this.box) this.view.frame(c, this.box, layerAt(this.o)); if (this.ghost) this.view.ghost(c, this.ghost, css(COLOURS[this.o.mat])); }
    const who = this.due < Infinity && visitor(this.plot, (Date.now() - this.due) / 1000); if (who) { const k = 2 * N * this.view.hw / this.plot.w, l = (who.x - this.plot.x) * N / this.plot.w, [x, y] = this.view.screen(...this.view.back(N * .62 + l, N * .62 - l), GROUND); if (Math.cos(this.view.angle) < 0) who.dir = -who.dir; drawLit(c, this.who(S), who, x, y, k * 1.05, S.now, css(amb.map(q => q * .3), 1 - (amb[0] + amb[1] + amb[2]) / 765)); }
    drawEffects(c, this, dt, now);
  }
  who(S) { return kindFor(S.L.night > .5, this.due); }
  visit(s) { // feet on the castle; later the plot is swept clean
    const t = Date.now() - this.due; if (t < 0 || this.due === Infinity) return; const n = hitsBy(t / 1000); while (this.hits < n) { stamp(s, this.hits++); this.dirty = true; this.fx.push({ kind: 'pat', x: s.mid + HITS[this.hits - 1][1], y: s.mid + HITS[this.hits - 1][2], z: GROUND, size: 2, age: 0 }); }
    if (t > CLEAR && !this.before) { const p = this.plot; store.clear(p); this.stopStroke(); this.enter(p); }
  }
  // Everyone walking on the beach right now, and whether a castle there has just been stepped on.
  visitors(on) { const now = Date.now(), S = this.G.S; if (!on || !S) return []; const out = []; for (const { plot, at } of this.guests || []) { const v = visitor(plot, (now - at) / 1000); if (v) out.push({ ...v, y: plot.y + 4, kind: kindFor(S.L.night > .5, at) }); } return out; }
  changed() { const now = Date.now(), key = (this.guests || []).map(({ at }) => now - at > CLEAR ? 'x' : hitsBy((now - at) / 1000)).join(); const was = this.stage; this.stage = key; return was !== undefined && was !== key && !!this.guests?.length; }
  // If the phone cannot keep up, draw the sand a little softer.
  pace(dt) { this.slow = (this.slow || 0) * .9 + dt * 100; if (this.slow > 90 && this.sharp > .5) { this.sharp = this.sharp > .7 ? .7 : .5; this.slow = 0; } }
  bake(amb) { // the castle on its own sheet, lit like everything around it
    const L = this.layer.getContext('2d'), { width: w, height: h } = this.layer, v = this.view, q = this.sharp; v.amb = amb.map(k => k / 255); L.clearRect(0, 0, w, h); if (this.o.mode === 'build' && (this.sand.sea === null || this.sand.sea < 0)) v.sides(L);
    v.paint(L, this.sand, w, h, q, this.o.strain && this.o.mode === 'build' ? strain(this.sand) : null);
  }
  // The water's edge behind the plot, at the same place across the castle as on the beach map.
  // Each wave runs up from there and slides back, all along the beach at once.
  runUp() { // how much further up than the still water: in and out in one even swing, in time with the waves in the sand
    const s = this.sand; if (s.sea === null) return 0; const top = clamp((s.sea + SLOPE / 2 + WAVE + .3) / (SLOPE + .3 * WAVE), 0, 1.6), far = Math.max(0, top - this.edge); let t = ((s.now + this.acc) / 5200 - top / 1.7) % 1; t = (t + 1) % 1; if (t > .6) t -= 1; return far * (.5 + .5 * Math.cos(Math.PI * t / (t < 0 ? .4 : .6)));
  }
  shore(v = this.view, cv = this.back) { const y0 = v.screen(0, 0, GROUND - .5)[1], y1 = v.screen(N - 1, N - 1, GROUND - .5)[1], y = backdropY(cv, y0 + (y1 - y0) * (this.edge + (this.up || 0))); return clamp(Math.max(y, Math.min(250, backdropY(cv, y0) - 12)), 186, 640); }
  left() { if (this.plot.zone === 'path') return this.finished && this.due > Date.now() ? ['clock', 'Stands for', span(this.due - Date.now())] : null; if (this.plot.zone === 'powder') return null; if (this.waits) return ['tide', 'The sea waits until you finish', '']; const p = this.plot, t = this.G.t, here = wade(this.G.S, p) > WAVES; const at = reaches(t, here ? p.y + .05 * (SHORE_HIGH - SHORE_LOW) : p.y + (WAVES - .5) * p.h); return at === null || at <= t ? null : ['tide', here ? 'Gone in' : 'Water in', span(at - t)]; } // until the first wave, then until the sea is right over it
  // Something changed on the shared beach. ours: a castle of this phone was turned away and put aside.
  heard(k, why, ours) {
    const p = this.plot; if (!p || !this.G.shared.on(p) || k && k !== id(p) || ['kept', 'step'].includes(why)) return; const d = store.peek(p), say = t => this.p.note(t, 9000);
    if (ours || why === 'over') { this.leaveBe(p); say(why === 'over' ? 'The water was here first.' : `${why === 'one' || why === 'network' ? 'The beach is busy: one castle each here.' : why === 'signin' ? 'Sign in to build on a Villa.' : why === 'villa' ? 'One Villa is free. You have one already.' : why === 'removed' ? p.zone === 'powder' && this.G.shared.villa(p)?.mine === false ? 'This Villa has gone to a higher bid.' : 'This castle was taken down.' : 'Somebody built here first.'} Yours is kept. To use it on another plot, tap the three dots.`); return; }
    if (this.before || this.hits) return; if (!d?.other) { if (this.other && !(this.due < Date.now())) { this.leaveBe(p); say('The plot is free again.'); } return; }
    if (!this.other) { if (this.touched) return; this.leaveBe(p); say('Somebody else is building here.'); return; } // if we have built too, the server decides who was first
    const n = store.load(p); if (!n || n.locked) return; n.sand.now = this.sand.now; this.sand = n.sand; this.finished = n.f; this.name = n.name; this.due = p.zone === 'path' ? due(p, n) : Infinity; this.p.title(this.name || this.label0()); this.dirty = true; this.touched = false; if (!this.free) this.fit();
  }
  leaveBe(p) { this.touched = false; this.before = null; this.x.close(); this.stopStroke(); this.enter(p, true); }
  // Small pictures of every castle, for the beach. Only those that changed are drawn again, or all when the light has. A few at a time, so that the beach never stops moving; busy: how many are still to come. An old picture stays until the new one is there.
  pictures(k, S) {
    const v = S.views[S.zonteK > .5 ? 1 : 0], light = `${k}:${Math.round(S.zonteK * 8)}`; if (light !== this.light || Math.abs(S.t - this.litAt) > 3e5) { this.light = light; this.litAt = S.t; this.lamp = (this.lamp || 0) + 1; this.album ||= new Map(); }
    const album = new Map(), all = store.standing(), from = performance.now(); this.busy = 0; let drawn = 0; for (const g of all) {
      const old = this.album.get(g.plot), w = this.G.wear.of(g.plot), same = `${this.lamp}:${w ? `${g.same}:${w.v}` : g.same}`; if (old?.same === same) { album.set(g.plot, old); continue; } if (drawn && performance.now() - from > (this.G.load.on ? 120 : 12)) { if (old) album.set(g.plot, old); this.busy++; continue; } drawn++; const sand = w ? w.sand : g.sand(), { sea, now } = sand || {};
      album.set(g.plot, { same, bad: !sand, pic: sand && thumbnail(sand, g.plot, k, S.base[g.plot.zone], v.lamp, S.L.night, isDry(g.plot.zone) ? null : seaAt(wade(S, g.plot))) }); if (w) { sand.sea = sea; sand.now = now; }
    }
    this.album = album; this.guests = all.filter(g => g.at < Infinity && !album.get(g.plot)?.bad); this.stage = undefined; return all.map(g => album.get(g.plot)?.pic).filter(Boolean);
  }
}

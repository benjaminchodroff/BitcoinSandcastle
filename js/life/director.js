// Decides who appears and when. Add a creature: draw it in creatures.js, then add one line to CAST.
import * as draw from './creatures.js';
import { W, depth } from '../scene/layout.js';
import { css } from '../scene/palette.js';
import { wave, crest, WAVES } from '../scene/sea.js';
// every: average seconds between visits. speed: world units a second. y: [from, to]. size: sky things have no depth.
export const CAST = {
  gull: { every: 7, max: 9, speed: 34, y: [18, 118], size: .8, sky: 1, start: 5 },
  cloud: { every: 45, max: 5, speed: 5, y: [22, 75], size: 1, sky: 1, start: 3 },
  kite: { every: 80, max: 1, speed: 9, y: [35, 70], size: 1, sky: 1, day: 1, dir: 1 },
  plane: { every: 300, max: 1, speed: 62, y: [42, 62], size: 1, sky: 1, day: 1, dir: 1, tail: 380, rare: 1 },
  sailboat: { every: 26, max: 4, speed: 9, y: [166, 206], start: 3 },
  windsurfer: { every: 55, max: 2, speed: 38, y: [205, 240], day: 1, start: 1 },
  jetski: { every: 60, max: 1, speed: 95, y: [195, 235], day: 1 },
  dolphin: { every: 200, max: 1, speed: 30, y: [190, 215], rare: 1 },
  turtle: { every: 260, max: 1, speed: 8, y: [235, 255], rare: 1 },
  shark: { every: 280, max: 1, speed: 20, y: [200, 235], rare: 1 },
  squid: { every: 2400, max: 1, life: 14, y: [196, 206], rare: 1 },
  surfer: { every: 14, max: 4, day: 1 },
  crab: { every: 30, max: 3, speed: 16, y: [477, 484], start: 2, shore: 1 },
};
const pick = a => a[Math.random() * a.length | 0], span = ([a, b]) => a + Math.random() * (b - a);
export class Director {
  constructor() { this.all = []; for (const k in CAST) for (let i = 0; i < (CAST[k].start || 0); i++) this.add(k, Math.random() * W); }
  add(kind, x) {
    const d = CAST[kind], dir = d.dir || (Math.random() < .5 ? 1 : -1), tail = d.tail || 90;
    const e = { kind, dir, r: Math.random(), y: d.y && span(d.y), age: 0, x: x ?? (dir > 0 ? -80 : W + 80), tail };
    if (kind === 'squid') e.x = x ?? 200 + Math.random() * (W - 400);
    if (kind === 'surfer') Object.assign(e, { wave: null, x: x ?? 150 + Math.random() * (W - 300), falls: Math.random() < .4 ? .5 + Math.random() * .25 : 2, skin: pick(['#8d5a3b', '#c98d63', '#5b3a26', '#e3b08a']), suit: pick(['#1d3557', '#e0453a', '#19a08a', '#f0a92e']), board: pick(['#fff', '#ffd84a', '#ff8f6b', '#9be0e6']) });
    this.all.push(e); return e;
  }
  // Bring one into view now (testing panel).
  call(kind, S) { const e = this.add(kind, S.cam + S.vw * (kind === 'plane' ? .75 : .5)); if (CAST[kind].speed && kind !== 'plane') e.x -= e.dir * S.vw * .2; return e; }
  update(S, dt) {
    const night = S.L.night > .5;
    for (const k in CAST) { const d = CAST[k], n = this.all.filter(e => e.kind === k).length, q = night && k === 'gull' ? .25 : 1; if (n < d.max && !(d.day && night) && Math.random() < dt * q / d.every) this.add(k); }
    this.all = this.all.filter(e => {
      const d = CAST[e.kind]; if (e.kind === 'surfer') return this.surf(e, S, dt);
      if (d.life) { e.age += dt / d.life; return e.age < 1; }
      e.x += e.dir * d.speed * dt; return e.dir > 0 ? e.x < W + e.tail : e.x > -e.tail;
    });
  }
  surf(e, S, dt) {
    if (e.wave === null) { // wait for a fresh wave
      const used = this.all.map(o => o.kind === 'surfer' && o.wave); const w = Array.from({ length: WAVES }, (_, i) => wave(S, i)).find(w => w.p > .22 && w.p < .3 && !used.includes(w.id));
      if (!w) return true; e.wave = w.id; e.i = w.i;
    }
    const w = wave(S, e.i); if (w.id !== e.wave) return false;
    if (e.wiped) { e.wiped += dt / 1.6; return e.wiped < 5; }
    e.x += e.dir * 42 * dt; e.p = w.p; e.y = crest(w, e.x) + 5; if (w.p > e.falls) e.wiped = .001; return w.p < .8 && e.x > -40 && e.x < W + 40;
  }
  draw(c, S, layer) {
    const list = this.all.filter(e => { const d = CAST[e.kind], l = d.sky ? 'sky' : d.shore ? 'shore' : 'sea'; return l === layer && e.y !== undefined && e.x > S.cam - 480 && e.x < S.cam + S.vw + 480; }).sort((a, b) => a.y - b.y);
    for (const e of list) {
      const d = CAST[e.kind], s = d.size || depth(e.y) * (d.shore ? 1 : 1.25); if (layer === 'sky' && e.kind !== 'gull' && e.kind !== 'cloud' && S.L.night > .8) continue;
      c.save(); c.translate(e.x, e.y); c.scale(s * (e.dir < 0 ? -1 : 1), s); if (layer === 'sky') { e.tint = css(S.L.amb); e.dim = S.L.night > .6; } draw[e.kind](c, S.now, e); c.restore();
    }
  }
}

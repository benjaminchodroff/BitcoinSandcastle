// Decides who appears and when. Add a creature: draw it in creatures.js, then add one line to CAST.
import * as shared from './creatures.js';
import * as mamsha from './mamsha.js';
import * as zonte from './zonte.js';
import { W, depth } from '../scene/layout.js';
import { css, clamp } from '../scene/palette.js';
import { wave, crest, WAVES } from '../scene/sea.js';
// day: goes home before dark. at: seen at one beach only. months: seen in those months only (0 is January).
// every: average seconds between visits. speed: world units a second. y: [from, to]. size: sky things have no depth.
export const CAST = {
  gull: { day: 1, every: 7, max: 9, speed: 34, y: [18, 118], size: .8, sky: 1, start: 5 },
  cloud: { day: 1, every: 45, max: 5, speed: 5, y: [22, 75], size: 1, sky: 1, start: 3 },
  plane: { every: 300, max: 1, speed: 62, y: [42, 62], size: 1, sky: 1, day: 1, dir: 1, tail: 540, rare: 1 },
  sailboat: { day: 1, every: 26, max: 4, speed: 9, y: [166, 206], start: 3 },
  windsurfer: { every: 55, max: 2, speed: 38, y: [205, 240], day: 1, start: 1 },
  jetski: { every: 60, max: 1, speed: 95, y: [195, 235], day: 1 },
  dolphin: { every: 200, max: 1, speed: 30, y: [190, 215], rare: 1 },
  turtle: { every: 260, max: 1, speed: 8, y: [235, 255], rare: 1 },
  shark: { every: 280, max: 1, speed: 20, y: [200, 235], rare: 1 },
  squid: { every: 2400, max: 1, life: 14, y: [196, 206], rare: 1 },
  // Mamsha: the Gulf
  dhow: { day: 1, at: 'mamsha', every: 60, max: 2, speed: 7, y: [172, 200], start: 1 },
  flamingos: { at: 'mamsha', every: 150, max: 1, speed: 40, y: [40, 90], size: .8, sky: 1, day: 1, tail: 260, rare: 1 },
  dugong: { at: 'mamsha', every: 200, max: 1, speed: 6, y: [212, 236], rare: 1 },
  // Playa El Zonte: the Pacific
  pelicans: { at: 'zonte', every: 55, max: 1, speed: 48, y: [200, 232], day: 1, tail: 330, start: 1 },
  lancha: { day: 1, at: 'zonte', every: 70, max: 1, speed: 24, y: [184, 214], start: 1 },
  whale: { at: 'zonte', every: 240, max: 1, life: 13, y: [186, 204], months: [10, 11, 0, 1, 2], rare: 1 }, // humpbacks come for the winter
  surfer: { every: 14, max: 4, day: 1 },
  crab: { every: 90, max: 1, speed: 16, y: [451, 455], start: 1, shore: 1 },
};
const draw = { ...shared, ...mamsha, ...zonte };
const pick = a => a[Math.random() * a.length | 0], span = ([a, b]) => a + Math.random() * (b - a);
const here = (S, id) => S.views.find(v => v.id === id).a; // fades out as the beach changes
export const daylight = S => clamp((.55 - S.L.night) / .35); // 1 by day, fading to 0 as it gets dark
export class Director {
  constructor() { this.all = []; }
  settle(S) { this.home = S.zonteK > .5 ? 'zonte' : 'mamsha'; const light = daylight(S) > 0, was = this.light; this.light = light; if (this.ready && (was || !light)) return;
    const first = !this.ready; this.ready = true; for (const k in CAST) if ((first || CAST[k].day) && (light || !CAST[k].day) && (!CAST[k].at || CAST[k].at === this.home)) for (let i = 0; i < (CAST[k].start || 0); i++) this.add(k, Math.random() * W); }
  add(kind, x) {
    const d = CAST[kind], dir = d.dir || (Math.random() < .5 ? 1 : -1), tail = d.tail || 90;
    const e = { kind, dir, home: this.home, r: Math.random(), y: d.y && span(d.y), age: 0, x: x ?? (dir > 0 ? -80 : W + 80), tail };
    if (d.life) e.x = x ?? 200 + Math.random() * (W - 400);
    if (kind === 'surfer') Object.assign(e, { wave: null, x: x ?? 150 + Math.random() * (W - 300), falls: Math.random() < .4 ? .5 + Math.random() * .25 : 2, skin: pick(['#8d5a3b', '#c98d63', '#5b3a26', '#e3b08a']), suit: pick(['#1d3557', '#e0453a', '#19a08a', '#f0a92e']), board: pick(['#fff', '#ffd84a', '#ff8f6b', '#9be0e6']) });
    this.all.push(e); return e;
  }
  // Bring one into view now (testing panel).
  call(kind, S) { const e = this.add(kind, S.cam + S.vw * (kind === 'plane' ? .75 : .5)); if (CAST[kind].speed && kind !== 'plane') e.x -= e.dir * S.vw * .2; return e; }
  update(S, dt) {
    this.settle(S); const night = S.L.night > .5, month = new Date(S.t).getUTCMonth();
    for (const k in CAST) { const d = CAST[k], n = this.all.filter(e => e.kind === k).length; if (n < d.max && (!d.at || d.at === this.home) && (!d.months || d.months.includes(month)) && !(d.day && night) && Math.random() < dt / d.every) this.add(k); }
    this.all = this.all.filter(e => {
      const d = CAST[e.kind]; if (d.at && here(S, d.at) < .01 || d.day && !this.light) return false; if (e.kind === 'surfer') return this.surf(e, S, dt);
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
    const list = this.all.filter(e => { const d = CAST[e.kind], l = d.sky ? 'sky' : d.shore ? 'shore' : 'sea'; return l === layer && e.y !== undefined && !(S.plain && l === 'sea' && (e.kind === 'surfer' || e.y > S.shore - 16)) && e.x > S.cam - 100 && e.x < S.cam + S.vw + 560; }).sort((a, b) => a.y - b.y);
    for (const e of list) {
      const d = CAST[e.kind], s = d.size || depth(e.y) * (d.shore ? 1 : 1.25);       c.save(); c.globalAlpha = (d.at ? here(S, d.at) : 1) * (d.day ? daylight(S) : 1); c.translate(e.x, e.y); c.scale(s * (e.dir < 0 ? -1 : 1), s); if (layer === 'sky') e.tint = css(S.L.amb); draw[e.kind](c, S.now, e); c.restore();
    }
  }
}

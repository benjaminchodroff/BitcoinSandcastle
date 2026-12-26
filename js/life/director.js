// Decides who appears and when. Add a creature: draw it in creatures.js, then add one line to CAST.
import * as shared from './creatures.js';
import * as mamsha from './mamsha.js';
import * as zonte from './zonte.js';
import { W, HZ, depth } from '../scene/layout.js';
import { css, clamp } from '../scene/palette.js';
import { wave, crest, WAVES } from '../scene/sea.js';
// day: goes home before dark. at: seen at one beach only. months: seen in those months only (0 is January).
// every: average seconds between visits. life: stays this many seconds. dives: comes up and goes down. speed: world units a second. y: [from, to]. size: sky things have no depth.
export const CAST = {
  gull: { day: 1, every: 7, max: 9, speed: 34, y: [18, 118], size: .8, sky: 1, start: 5 },
  cloud: { day: 1, every: 45, max: 5, speed: 5, y: [22, 75], size: 1, sky: 1, start: 3 },
  plane: { every: 300, max: 1, speed: 62, y: [42, 62], size: 1, sky: 1, day: 1, dir: 1, tail: 540, rare: 1 },
  sailboat: { day: 1, every: 26, max: 4, speed: 9, y: [166, 206], start: 3 },
  windsurfer: { every: 55, max: 2, speed: 38, y: [205, 240], day: 1, start: 1 },
  jetski: { every: 60, max: 1, speed: 95, y: [195, 235], day: 1 },
  // Mamsha: the Gulf
  dhow: { day: 1, at: 'mamsha', every: 60, max: 2, speed: 7, y: [172, 200], start: 1 },
  // Playa El Zonte: the Pacific
  lancha: { day: 1, at: 'zonte', every: 70, max: 1, speed: 24, y: [184, 214], start: 1 },
  surfer: { every: 14, max: 4, day: 1 },
  crab: { every: 120, max: 1, speed: 16, y: [451, 455], shore: 1 },
  // Wild animals: one at a time, and minutes apart. wild: how often each comes, against the others at that beach. at is left out only for those that live in both seas.
  // The Arabian Gulf off Abu Dhabi has humpback dolphins, hawksbill turtles, dugongs, blacktip sharks and flamingos. El Salvador's Pacific has bottlenose dolphins, olive ridley turtles, brown pelicans, sharks, humpback whales in winter, and deep water for the squid.
  dolphin: { wild: 5, max: 1, speed: 30, y: [190, 215], rare: 1, day: 1 },
  turtle: { wild: 2, max: 1, speed: 5, life: 26, dives: 1, y: [235, 255], rare: 1, day: 1 },
  shark: { wild: .5, max: 1, speed: 14, life: 22, dives: 1, y: [200, 235], rare: 1, day: 1 },
  flamingos: { at: 'mamsha', wild: 3, max: 1, speed: 40, y: [40, 90], size: .8, sky: 1, day: 1, tail: 260, rare: 1 },
  dugong: { at: 'mamsha', wild: 1.5, max: 1, speed: 3, life: 24, y: [212, 236], rare: 1, day: 1 },
  pelicans: { at: 'zonte', wild: 5, max: 1, speed: 48, y: [200, 232], day: 1, tail: 330, rare: 1 },
  whale: { at: 'zonte', wild: 2, max: 1, life: 13, y: [186, 204], months: [10, 11, 0, 1, 2], rare: 1, day: 1 }, // humpbacks come for the winter
  squid: { at: 'zonte', wild: .08, max: 1, life: 14, y: [196, 206], rare: 1 },
};
import { Touch } from './touch.js';
const draw = { ...shared, ...mamsha, ...zonte };
export const REST = [240, 540]; // seconds of empty sea between one animal and the next
const pick = a => a[Math.random() * a.length | 0], span = ([a, b]) => a + Math.random() * (b - a);
const here = (S, id) => S.views.find(v => v.id === id).a; // fades out as the beach changes
export const daylight = S => clamp((.55 - S.L.night) / .35) * (1 - (S.storm || 0)); // 1 by day, fading to 0 as it gets dark
export class Director {
  constructor() { this.all = []; this.touch = new Touch(this); }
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
    this.settle(S); this.touch.step(dt); const night = S.L.night > .5 || S.storm > .2, month = new Date(S.t).getUTCMonth();
    this.wild(S, dt, night, month); for (const k in CAST) { const d = CAST[k]; if (!d.every) continue; const n = this.all.filter(e => e.kind === k).length; if (n < d.max && (!d.at || d.at === this.home) && (!d.months || d.months.includes(month)) && !(d.day && night) && Math.random() < dt / d.every) this.add(k); }
    this.all = this.all.filter(e => {
      if (e.gone) return false; const moved = this.touch.move(e, dt), d = CAST[e.kind]; if (d.at && here(S, d.at) < .01 || d.day && !this.light) return false; if (e.kind === 'surfer') return this.surf(e, S, dt);
      if (d.life) { e.age += dt / d.life; e.x += e.dir * (d.speed || 0) * dt; return e.age < 1; }
      if (!moved) e.x += e.dir * d.speed * dt * (e.lean ?? 1); return e.dir > 0 ? e.x < W + e.tail : e.x > -e.tail;
    });
  }
  // One wild animal at a time, where the player is looking, then a long rest.
  wild(S, dt, night, month) {
    if (this.all.some(e => CAST[e.kind].wild)) { this.rest = span(REST); return; } this.rest = (this.rest ?? span([50, 150])) - dt; if (this.rest > 0) return; this.rest = span(REST);
    const may = Object.keys(CAST).filter(k => { const d = CAST[k]; return d.wild && (!d.at || d.at === this.home) && (!d.months || d.months.includes(month)) && !(d.day && (night || !this.light)); }); let r = Math.random() * may.reduce((a, k) => a + CAST[k].wild, 0); for (const k of may) if ((r -= CAST[k].wild) <= 0) { const e = this.add(k); if (CAST[k].life) e.x = S.cam + S.vw * (.2 + .6 * Math.random()); return; }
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
  size(e) { const d = CAST[e.kind]; return d.size || depth(e.y) * (d.shore ? 1 : 1.25); }
  // What is under a finger. shore: only what is on the sand.
  at(x, y, shore, pad) { return this.touch.find(x, y, k => !!CAST[k].shore === !!shore, e => this.size(e), pad && Math.max(10, pad)); } // pad: how far beside it still counts
  draw(c, S, layer) {
    if (!S.plain) this.touch.draw(c, S, layer);
    const list = this.all.filter(e => { const d = CAST[e.kind], l = e.dive && e.y > HZ - 14 ? 'sea' : d.sky ? 'sky' : d.shore ? 'shore' : 'sea'; return l === layer && !e.under && e.y !== undefined && !(S.plain && l === 'sea' && (e.kind === 'surfer' || e.y > (S.limit ? S.limit(e.x - S.cam) : S.shore - 16))) && e.x > S.cam - 100 && e.x < S.cam + S.vw + 560; }).sort((a, b) => a.y - b.y);
    for (const e of list) {
      const d = CAST[e.kind], s = this.size(e); c.save(); c.globalAlpha = (d.at ? here(S, d.at) : 1) * (d.day ? daylight(S) : 1) * (d.dives ? clamp(Math.min(e.age, 1 - e.age) * 9) : 1); c.translate(e.x, e.y); c.scale(s * (e.dir < 0 ? -1 : 1) * (e.lean ?? 1), s * (1 - (e.dig || 0))); e.tint = layer === 'sky' ? css(S.L.amb) : '#fff'; draw[e.kind](c, S.now, e); c.restore();
    }
  }
}

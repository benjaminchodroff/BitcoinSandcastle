import { beachAt, nextSpin, nextSun, sun, BEACHES, DAY, HOUR } from './world.js';
import { W, H, PLOTS, inDiamond } from './scene/layout.js';
import { makeState, drawScene } from './scene/scene.js';
import { plotFree } from './scene/sand.js';
import { PROPS, stands } from './scene/props.js';
import { blow } from './scene/storm.js';
import { Director } from './life/director.js';
import { Sound } from './sound.js';
import { Handover, REAL, PEEK, QUICK } from './handover.js';
import { setupUI } from './ui/dom.js';
import { Loading } from './ui/loading.js';
import { size, measure } from './ui/size.js';
import { Yard } from './build/yard.js';
import { Walk } from './comb/walk.js';
import { Dive } from './dive/dive.js';
import { Surf } from './surf/surf.js';
import { duty } from './pay/pay.js';
import { keepFresh } from './net/fresh.js';
import { link } from './net/link.js';
import { Account } from './net/account.js';
import { SignIn } from './ui/signin.js';
import { Install } from './ui/install.js';
import { Ad } from './ui/ad.js';
import { Wear } from './build/wear.js';
import * as castles from './build/store.js';

const cv = document.getElementById('beach'), c = cv.getContext('2d', { alpha: false }), q = new URLSearchParams(location.search);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const G = {
  offset: q.get('t') ? Date.parse(q.get('t')) - Date.now() : 0, fast: false, peek: false, t: 0, cam: 0, vw: 1168, now: 0, glide: 0, storm: 0,
  life: new Director(), sound: new Sound(store),
  load: new Loading(),
  get radio() { return this.sound.radio; }, get beach() { return this.turn.id; }, get k01() { return this.turn.k; },
  get isLive() { return !this.offset && !this.fast; },
  setTime(t) { this.offset = t - Date.now(); this.cut = true; }, goLive() { this.offset = 0; this.fast = false; this.peek = false; this.cut = true; }, setFast(v) { this.fast = v; },
  togglePeek() { this.peek = !this.peek; this.peeked = true; },
  jump(k) { // two minutes before the moment itself
    const [what, id] = k.split('-'), start = Math.floor((this.t + 4 * HOUR) / DAY) * DAY - 4 * HOUR; this.fast = false;
    const e = nextSun(BEACHES[id], start, what === 'sunrise' ? 1 : -1); this.setTime(e - (what === 'sunrise' ? -2 : 4) * 6e4); this.t = Date.now() + this.offset; this.peek = beachAt(this.t) !== id;
  },
  testing: q.has('test') || q.has('t'), // ?test at the end of the address shows the testing buttons
  tap(id) { const p = id.startsWith('plot:') && PLOTS.find(p => id.startsWith(`plot:${p.zone}:${p.n}:`)); if (id === 'radio') this.sound.toggle(); else if (p && this.castles?.some(k => k.plot === p) && !(this.shared.boss && !this.shared.get(p)?.mine)) { this.ui.hide(); this.yard.enter(p, true); } else if ((id === 'dive' || id === 'surf') && !(this.S?.L.night > .5)) { this.ui.hide(); this[id].enter(); } else this.ui.show(id); }, // diving and surfing are free: no card first, unless it is dark
};
G.t = Date.now() + G.offset; G.live = beachAt(G.t); if (q.has('peek')) G.peek = true;
const shown = () => G.peek ? (G.live === 'mamsha' ? 'zonte' : 'mamsha') : G.live;
G.turn = new Handover(shown()); G.radio.tune(G.beach);
G.shared = link(G, store); G.wear = new Wear(castles); G.account = new Account(G.shared, store); G.signIn = new SignIn(G); G.ad = new Ad(G); G.shared.onad = d => G.ad.hear(d); G.shared.onduty = on => { duty.on = on; }; G.install = new Install(); G.ui = setupUI(G); G.yard = new Yard(G); G.walk = new Walk(G); G.dive = new Dive(G); G.surf = new Surf(G); G.castles = null; G.life.touch.loud = () => G.sound.want;

function resize() {
  measure(); const { w, h } = size, d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const mid = G.cam + G.vw / 2; G.k = cv.height / H; G.vw = Math.min(W, cv.width / G.k); if (cv.width / G.k > W) G.k = cv.width / W;
  G.cam = (G.ready ? mid : W / 2) - G.vw / 2; G.ready = true; clampCam();
}
const clampCam = () => { G.cam = Math.min(W - G.vw, Math.max(0, G.cam)); };
addEventListener('resize', resize); resize();

// Drag to look along the beach, tap to touch things.
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cam: G.cam, moved: false }; drag.lx = e.clientX; drag.lt = e.timeStamp; G.glide = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) drag.moved = true; if (drag.moved) { const k = cv.height / size.h / G.k, dt = Math.max(1, e.timeStamp - drag.lt); G.glide = .6 * -(e.clientX - drag.lx) * k / dt * 1000 + .4 * G.glide; drag.lx = e.clientX; drag.lt = e.timeStamp; G.cam = drag.cam - dx * k; clampCam(); } });
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('touchend', e => e.preventDefault(), { passive: false }); // or the same tap would also press a button of the card that it has just opened
cv.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; if (d.moved) { if (e.timeStamp - d.lt > 80) G.glide = 0; return; }
  const b = cv.getBoundingClientRect(), x = cv.width / b.width / G.k, y = cv.height / b.height / G.k; touch(G.cam + (e.clientX - b.left) * x, (e.clientY - b.top) * y);
});
// A finger is as big as it is, however small the beach is drawn: held sideways, a phone shows everything at less than half the size. px: on the screen; the answer is in the units of the beach.
const finger = px => px * H / size.h;
const prop = (x, y, more = 0) => PROPS.filter(p => stands(p, G.S)).map(p => ({ p, d: Math.max(p.x + p.hit[0] - x, x - p.x - p.hit[0] - p.hit[2], p.y + p.hit[1] - y, y - p.y - p.hit[1] - p.hit[3], 0) })).filter(o => o.d <= more).sort((a, b) => a.d - b.d)[0]?.p;
// A tap goes to whatever is in front: the things on the beach, a crab, castles and plots, the palms, then the sea and the sky.
function touch(x, y) {
  const T = G.life.touch, crab = !prop(x, y) && G.life.at(x, y, true, finger(9)); if (crab) { T.tap(crab, x); return; } const id = hit(x, y); if (id) { G.tap(id); return; }
  const by = prop(x, y, finger(16)); if (by) { G.tap(by.id); return; } // just beside it
  G.ui.hide(); const e = G.life.at(x, y, false, finger(22)); if (e?.kind !== 'gull' && T.palm(x, y, G.S.zonteK)) return; if (T.tap(e, x) === 'surf') G.tap('surf');
}
export function hit(x, y) {
  const p = prop(x, y); if (p) return p.id;
  const reach = q => plotFree(G.S, q) || q.zone === 'wet' && (d => !!d?.s && !d.f && !d.other)(castles.peek(q)); // you can always go back to what you are building on the Surf
  const k = [...G.castles || []].reverse().find(({ plot: q, h }) => reach(q) && y > q.y + q.h / 2 + 8 - h && y < q.y + q.h / 2 && Math.abs(x - q.x) < q.w * .42), s = PLOTS.find(p => reach(p) && inDiamond(p, x, y)) || k?.plot; return s && `plot:${s.zone}:${s.n}:${s.y}`;
}

let prev = performance.now();
function frame(ms) {
  requestAnimationFrame(frame); // first, so that a mistake further on costs one picture and does not stop the game
  if (measure()) dispatchEvent(new Event('resize')); // after turning, a phone can change its size late, and without telling
  const dt = Math.min(.1, (ms - prev) / 1000); prev = ms; G.now += dt * 1000;
  if (!drag && Math.abs(G.glide) > 4) { G.cam += G.glide * dt; G.glide *= Math.exp(-3.2 * dt); clampCam(); } // the beach keeps sliding after a flick
  if (G.fast) G.offset += dt * DAY / 90;
  G.t = Date.now() + G.offset; G.live = beachAt(G.t);
  const to = shown(), T = G.turn;
  if (G.cut) { if (to !== T.id || T.busy) T.snap(to); G.cut = false; }           // testing: moved the clock
  else if (!T.busy && to !== T.id) { T.start(to, G.t, G.fast ? QUICK : G.peeked ? PEEK : REAL); G.peeked = false; }
  const times = T.update(dt, G.t); G.radio.tune(G.surf.open && G.surf.ready ? 'surf' : T.id); // surfing has its own tune, once it starts
  if (!G.spinAt || G.t > G.spinAt || !G.isLive) G.spinAt = nextSpin(G.t);
  G.storm = blow(G.storm, !G.shared.duty || G.badWeather, dt); G.S = makeState({ storm: G.storm, t: G.t, times, now: G.now, zonteK: T.k, cam: G.cam, vw: G.vw, music: G.radio.playing, spinFrom: T.from, spin: T.spin, beach: T.id, castles: G.castles, visitors: G.yard.visitors(!G.yard.open) });
  G.life.update(G.S, dt);
  if (G.surf.open) { G.surf.frame(dt, G.S); return; }
  if (G.dive.open) { G.dive.frame(dt, G.S); return; }
  if (G.walk.open) { G.walk.frame(dt, G.S); return; }
  if (G.yard.open) { G.yard.frame(dt, G.S); return; }
  if (G.wear.tick(G.S, dt) | G.yard.changed()) G.castles = null;
  if (!G.castles || G.yard.busy || G.castleK !== G.k || G.t - G.castleT > 6e5 || G.t < G.castleT) { G.castleK = G.k; G.castleT = G.t; G.castles = G.yard.pictures(G.k, G.S); }
  if (G.load.on) { G.load.step(G.castles.length, G.castles.length + G.yard.busy); if (!G.yard.busy) G.load.end(!G.testing, G); }
  c.setTransform(G.k, 0, 0, G.k, 0, 0); if (!G.load.on || !G.yard.busy) drawScene(c, G.S, G.life); G.ui.refresh();
}
navigator.storage?.persist?.().catch?.(() => {}); // ask the browser not to tidy castles away
window.game = G; // handy in the browser console, and used by the browser tests
keepFresh(G); G.hit = hit; G.sun = sun;
Promise.race([document.fonts.load('30px Marcellus'), new Promise(r => setTimeout(r, 1500))]).finally(() => { requestAnimationFrame(frame); document.documentElement.dataset.ready = '1'; });

import { beachAt, nextSpin, nextSun, sun, BEACHES, DAY, HOUR, SPIN_ALT } from './world.js';
import { W, H, PLOTS, inDiamond } from './scene/layout.js';
import { makeState, drawScene } from './scene/scene.js';
import { smooth } from './scene/palette.js';
import { plotFree } from './scene/sand.js';
import { PROPS } from './scene/props.js';
import { Director } from './life/director.js';
import { Radio } from './music.js';
import { setupUI } from './ui/dom.js';

const cv = document.getElementById('beach'), c = cv.getContext('2d', { alpha: false }), q = new URLSearchParams(location.search);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const SPIN_MS = 3200;
const G = {
  offset: q.get('t') ? Date.parse(q.get('t')) - Date.now() : 0, fast: false, peek: false, t: 0, cam: 0, vw: 1168, now: 0, glide: 0,
  life: new Director(), radio: new Radio(), wantMusic: store.get('music') !== 'off', turn: 1, spinFrom: 'mamsha', from: 0, to: 0,
  get isLive() { return !this.offset && !this.fast; },
  setTime(t) { this.offset = t - Date.now(); }, goLive() { this.offset = 0; this.fast = false; this.peek = false; }, setFast(v) { this.fast = v; },
  togglePeek() { this.peek = !this.peek; },
  jump(k) { // two minutes before the moment itself
    const [what, id] = k.split('-'), start = Math.floor((this.t + 4 * HOUR) / DAY) * DAY - 4 * HOUR; this.fast = false;
    const e = nextSun(BEACHES[id], start, what === 'sunrise' ? 1 : -1); this.setTime(e - (what === 'sunrise' ? -2 : 4) * 6e4); this.t = Date.now() + this.offset; this.peek = beachAt(this.t) !== id;
  },
  tap(id) { if (id === 'radio') this.toggleMusic(); else this.ui.show(id); },
  toggleMusic() { if (this.radio.on) { this.radio.stop(); this.wantMusic = false; } else { this.radio.start(); this.wantMusic = true; } store.set('music', this.wantMusic ? 'on' : 'off'); },
};
G.t = Date.now() + G.offset; G.live = beachAt(G.t); if (q.has('peek')) G.peek = true;
const shown = () => G.peek ? (G.live === 'mamsha' ? 'zonte' : 'mamsha') : G.live;
G.beach = shown(); G.from = G.to = G.beach === 'zonte' ? 1 : 0; G.spinFrom = G.beach; G.radio.tune(G.beach);
G.ui = setupUI(G);

function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const mid = G.cam + G.vw / 2; G.k = cv.height / H; G.vw = Math.min(W, cv.width / G.k); if (cv.width / G.k > W) G.k = cv.width / W;
  G.cam = (G.ready ? mid : W / 2) - G.vw / 2; G.ready = true; clampCam();
}
const clampCam = () => { G.cam = Math.min(W - G.vw, Math.max(0, G.cam)); };
addEventListener('resize', resize); resize();

// Drag to look along the beach, tap to touch things.
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cam: G.cam, moved: false }; drag.lx = e.clientX; drag.lt = e.timeStamp; G.glide = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) drag.moved = true; if (drag.moved) { const k = cv.height / innerHeight / G.k, dt = Math.max(1, e.timeStamp - drag.lt); G.glide = .6 * -(e.clientX - drag.lx) * k / dt * 1000 + .4 * G.glide; drag.lx = e.clientX; drag.lt = e.timeStamp; G.cam = drag.cam - dx * k; clampCam(); } });
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; if (d.moved) { if (e.timeStamp - d.lt > 80) G.glide = 0; return; }
  const k = cv.height / innerHeight / G.k, id = hit(G.cam + e.clientX * k, e.clientY * k); if (id) G.tap(id); else G.ui.hide();
  if (id !== 'radio') firstSound();
});
export function hit(x, y) {
  const p = PROPS.find(p => x >= p.x + p.hit[0] && x <= p.x + p.hit[0] + p.hit[2] && y >= p.y + p.hit[1] && y <= p.y + p.hit[1] + p.hit[3]); if (p) return p.id;
  const s = PLOTS.find(p => plotFree(G.S, p) && inDiamond(p, x, y)); return s && `plot:${s.zone}:${s.n}:${s.y}`;
}
// Phones only allow sound after a tap, so the radio comes on with the first one unless it was switched off.
function firstSound() { if (G.wantMusic && !G.radio.on) G.radio.start(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { G.paused = G.radio.on; G.radio.stop(); } else if (G.paused) { G.radio.start(); G.paused = false; } });

let prev = performance.now();
function frame(ms) {
  const dt = Math.min(.1, (ms - prev) / 1000); prev = ms; G.now += dt * 1000;
  if (!drag && Math.abs(G.glide) > 4) { G.cam += G.glide * dt; G.glide *= Math.exp(-3.2 * dt); clampCam(); } // the beach keeps sliding after a flick
  if (G.fast) G.offset += dt * DAY / 90;
  G.t = Date.now() + G.offset; G.live = beachAt(G.t);
  const b = shown(); if (b !== G.beach) { G.spinFrom = G.beach; G.from = G.k01 ?? G.to; G.to = b === 'zonte' ? 1 : 0; G.beach = b; G.turn = 0; G.radio.tune(b); }
  G.turn = Math.min(1, G.turn + dt * 1000 / SPIN_MS); const e = smooth(G.turn); G.k01 = G.from + (G.to - G.from) * e;
  if (!G.spinAt || G.t > G.spinAt || G.t < G.spinPrev || !G.isLive) { G.spinAt = nextSpin(G.t); G.spinPrev = lastSpin(G.t); }
  G.S = makeState({ t: G.t, now: G.now, zonteK: G.k01, cam: G.cam, vw: G.vw, music: G.radio.on, spinFrom: G.spinFrom, spin: G.turn < 1 ? e * Math.PI * 5 : G.spinFrom === G.beach ? 0 : Math.PI, spinProgress: (G.t - G.spinPrev) / (G.spinAt - G.spinPrev) });
  G.life.update(G.S, dt); c.setTransform(G.k, 0, 0, G.k, 0, 0); drawScene(c, G.S, G.life); G.ui.refresh();
  requestAnimationFrame(frame);
}
const lastSpin = t => nextSun(BEACHES.mamsha, t - DAY, beachAt(t) === 'mamsha' ? 1 : -1, SPIN_ALT);
window.game = G; // handy in the browser console, and used by the browser tests
G.hit = hit; G.sun = sun;
Promise.race([document.fonts.load('30px "Caveat Brush"'), new Promise(r => setTimeout(r, 1500))]).finally(() => { requestAnimationFrame(frame); document.documentElement.dataset.ready = '1'; });

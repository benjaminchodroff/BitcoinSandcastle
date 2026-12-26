// Puts one frame together from the state S, back to front.
import { W, H, HZ, shoreAt } from './layout.js';
import { light, blendBase, mix, css, clamp } from './palette.js';
import { sun, moon, tide, dayBar, BEACHES } from '../world.js';
import { drawSky, drawFar } from './sky.js';
import { drawSea, drawEdgeFoam, drawGlitter } from './sea.js';
import { drawSand, drawPlots, drawPath, drawWetTrace } from './sand.js';
import { drawAround } from './around.js';
import { acrossHorizon } from './horizon.js';
import { drawKite } from '../life/kite.js';
import { drawWalker } from '../life/walkers.js';
import { PROPS, drawPlanting, drawLights } from './props.js';

// t: game time. now: animation clock. zonteK: 0 Mamsha, 1 El Zonte, between while the sign turns.
// times: what each beach's sky shows, which runs ahead of or behind t during a handover.
export function makeState({ t, times, now, zonteK, cam, vw, music, spin, spinFrom, beach, castles, visitors }) {
  const views = [['mamsha', 1 - zonteK], ['zonte', zonteK]].map(([id, a]) => ({ id, a, loc: BEACHES[id], t: times[id], sun: sun(BEACHES[id], times[id]), moon: moon(BEACHES[id], times[id]) }));
  for (const v of views) v.lamp = v.sun.alt > -5 ? v.sun : v.moon.alt > 4 && v.moon.lit > .12 ? v.moon : { rel: -50, alt: 38 }; // what castles are lit by: the sun, then the moon, then starlight
  const [m, z] = views.map(v => light(v.sun.alt)), L = {};
  for (const k of ['top', 'mid', 'low', 'amb']) L[k] = mix(m[k], z[k], zonteK);
  L.night = m.night + (z.night - m.night) * zonteK;
  const S = { castles, visitors, t, now, zonteK, cam, vw, music, spin, spinFrom, views, bar: dayBar(views.find(v => v.id === beach).sun), L, base: blendBase(zonteK), tide: tide(t) };
  S.shore = shoreAt(S.tide);
  const v = views[zonteK > .5 ? 1 : 0], a = v.sun.rel * Math.PI / 180;
  S.lamp = { k: clamp((v.sun.alt + 1) / 8), dy: Math.cos(a), dx: -Math.sin(a) * clamp(1.6 / Math.max(.15, Math.tan(Math.max(1, v.sun.alt) * Math.PI / 180)), .2, 3) };
  return S;
}
const drawCastles = (c, S, want) => { for (const k of S.castles || []) if (want(k.plot.zone) && k.plot.y + 6 > S.shore) c.drawImage(k.img, k.x, k.y, k.w, k.h); };
export function drawScene(c, S, life) {
  drawSky(c, S); drawFar(c, S);
  c.save(); c.translate(-S.cam, 0);
  life.draw(c, S, 'sky');
  c.save(); c.beginPath(); c.rect(0, HZ, W, H); c.clip(); drawSand(c, S); drawWetTrace(c, S); drawSea(c, S); drawEdgeFoam(c, S); drawPath(c, S); drawPlots(c, S); c.restore();
  acrossHorizon(c, S, x => life.draw(x, S, 'sea')); drawKite(c, S); drawPlanting(c, S); life.touch.draw(c, S, 'sand');
  drawCastles(c, S, z => z !== 'powder');
  for (const v of S.visitors || []) drawWalker(c, v.kind, v, v.x, v.y, 1.05, S.now);
  for (const p of PROPS) { if (p.x < S.cam - 120 || p.x > S.cam + S.vw + 120) continue; c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); p.draw(c, S); c.restore(); }
  life.draw(c, S, 'shore'); drawCastles(c, S, z => z === 'powder');
  c.restore();
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, HZ, S.vw, H - HZ); c.restore();
  drawGlitter(c, S);
  c.save(); c.translate(-S.cam, 0); drawLights(c, S); c.restore();
}
// The sea and sky behind one open plot: closer in, with nothing but sand in front.
const CLOSE = 1.27;
// shore: where the water's edge crosses the screen, in pixels.
export const backdropY = (cv, px) => (px - (45 - HZ * CLOSE) * cv.height / H) / (cv.height / H * CLOSE);
// angle: how far the player has walked around the castle. Close to straight on, the two pictures melt into each other.
export function drawBackdrop(c, S0, zone, life, shore, angle = 0, pan = 0, heart = [c.canvas.width / 2, c.canvas.height / 2]) {
  const k = c.canvas.height / H * CLOSE, vw = c.canvas.width / k, S = { ...S0, vw, cam: Math.max(0, (W - vw) / 2) - pan, pan: pan * .45, plain: zone, shore, heart: [heart[0] / k, backdropY(c.canvas, heart[1])] }; // heart: where the middle of the plot is on the screen
  c.setTransform(k, 0, 0, k, 0, (45 - HZ * CLOSE) * c.canvas.height / H);
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle)) * 180 / Math.PI, off = Math.abs(turn); if (off > .3) { drawAround(c, S, life, angle); if (off < 9) { const over = document.createElement('canvas'); over.width = c.canvas.width; over.height = c.canvas.height; drawBackdrop(over.getContext('2d'), S0, zone, life, shore, 0, turn * W / 180); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - off / 9; c.drawImage(over, 0, 0); c.globalAlpha = 1; } c.setTransform(1, 0, 0, 1, 0, 0); return; }
  drawSky(c, S); drawFar(c, S); c.save(); c.translate(-S.cam, 0); life.draw(c, S, 'sky');
  c.save(); c.beginPath(); c.rect(0, HZ, W, H); c.clip(); drawSand(c, S); drawSea(c, S); drawEdgeFoam(c, S); c.restore(); acrossHorizon(c, S, x => life.draw(x, S, 'sea')); c.restore();
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, HZ, vw, H); c.restore(); drawGlitter(c, S); c.setTransform(1, 0, 0, 1, 0, 0);
}

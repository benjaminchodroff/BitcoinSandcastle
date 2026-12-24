// Puts one frame together from the state S, back to front.
import { W, H, HZ, shoreAt } from './layout.js';
import { light, blendBase, mix, css, clamp } from './palette.js';
import { sun, moon, tide, dayBar, BEACHES } from '../world.js';
import { drawSky, drawFar, onScreen } from './sky.js';
import { drawSea, drawEdgeFoam, drawGlitter } from './sea.js';
import { drawSand, drawPlots, drawWetTrace } from './sand.js';
import { acrossHorizon } from './horizon.js';
import { drawKite } from '../life/kite.js';
import { PROPS, drawPlanting, drawLights } from './props.js';

// t: game time. now: animation clock. zonteK: 0 Mamsha, 1 El Zonte, between while the sign turns.
// times: what each beach's sky shows, which runs ahead of or behind t during a handover.
export function makeState({ t, times, now, zonteK, cam, vw, music, spin, spinFrom, volcano, beach }) {
  const views = [['mamsha', 1 - zonteK], ['zonte', zonteK]].map(([id, a]) => ({ id, a, sun: sun(BEACHES[id], times[id]), moon: moon(BEACHES[id], times[id]) }));
  const [m, z] = views.map(v => light(v.sun.alt)), L = {};
  for (const k of ['top', 'mid', 'low', 'amb']) L[k] = mix(m[k], z[k], zonteK);
  L.night = m.night + (z.night - m.night) * zonteK;
  const S = { t, now, zonteK, cam, vw, music, spin, spinFrom, volcano, views, bar: dayBar(views.find(v => v.id === beach).sun), L, base: blendBase(zonteK), tide: tide(t) };
  S.shore = shoreAt(S.tide);
  const v = views[zonteK > .5 ? 1 : 0], p = onScreen(S, v.sun, 17);
  S.lamp = { k: clamp((v.sun.alt + 1) / 8), dx: (vw / 2 - p.x) / vw * 2 * clamp(1.6 / Math.max(.15, Math.tan(Math.max(1, v.sun.alt) * Math.PI / 180)), .2, 3) };
  return S;
}
export function drawScene(c, S, life) {
  drawSky(c, S); drawFar(c, S);
  c.save(); c.translate(-S.cam, 0);
  life.draw(c, S, 'sky');
  c.save(); c.beginPath(); c.rect(0, HZ, W, H); c.clip(); drawSand(c, S); drawWetTrace(c, S); drawSea(c, S); drawEdgeFoam(c, S); drawPlots(c, S); c.restore();
  acrossHorizon(c, S, x => life.draw(x, S, 'sea')); drawKite(c, S); drawPlanting(c, S);
  for (const p of PROPS) { if (p.x < S.cam - 120 || p.x > S.cam + S.vw + 120) continue; c.save(); c.translate(p.x, p.y); c.scale(p.s, p.s); p.draw(c, S); c.restore(); }
  life.draw(c, S, 'shore');
  c.restore();
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, HZ, S.vw, H - HZ); c.restore();
  drawGlitter(c, S);
  c.save(); c.translate(-S.cam, 0); drawLights(c, S); c.restore();
}

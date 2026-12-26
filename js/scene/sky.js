import { W, HZ } from './layout.js';
import { css, mix, clamp } from './palette.js';
import { drawStars } from './stars.js';
import { drawClouds } from './storm.js';
import { mamshaCoast, zonteCoast } from './coast.js';

export function drawSky(c, S) {
  const g = c.createLinearGradient(0, 0, 0, HZ), L = S.L;
  g.addColorStop(0, css(L.top)); g.addColorStop(.55, css(L.mid)); g.addColorStop(1, css(L.low));
  c.fillStyle = g; c.fillRect(0, 0, S.vw, HZ + 1);
  c.save(); c.beginPath(); c.rect(0, 0, S.vw, HZ); c.clip();
  const clear = 1 - .92 * (S.storm || 0); if (clear > .3) for (const b of S.views) if (b.a > .01) drawStars(c, S, b);
  for (const b of S.views) if (b.a > .01) { c.globalAlpha = b.a * clear; drawMoon(c, S, b); drawSun(c, S, b); }
  c.restore(); drawClouds(c, S);
}
// The whole length of the beach takes in half the horizon, 180 degrees, so the sun and moon keep their place in the sky as you look along it.
// When they are behind the beach they are off the edge. They cross the horizon at the real minute.
export const DEGREE = W / 180;
export function onScreen(S, p, r) { return { x: W / 2 + p.rel * DEGREE - S.cam, y: HZ + r - (HZ + r - 26) * (p.f > 0 ? Math.pow(p.f, .62) : p.f) }; }

function drawSun(c, S, b) {
  const r = 17, p = onScreen(S, b.sun, r), low = clamp(1 - b.sun.alt / 14);
  if (b.sun.alt < -14) return;
  const glow = c.createRadialGradient(p.x, Math.min(p.y, HZ + 6), 4, p.x, Math.min(p.y, HZ + 6), 90 + 190 * low), k = clamp((b.sun.alt + 12) / 11);
  glow.addColorStop(0, `rgba(255,${225 - 50 * low | 0},${170 - 90 * low | 0},${.75 * k})`); glow.addColorStop(.35, `rgba(255,${190 - 60 * low | 0},110,${.28 * k})`); glow.addColorStop(1, 'rgba(255,150,90,0)');
  c.fillStyle = glow; c.fillRect(0, 0, S.vw, HZ);
  if (p.y - r > HZ) return;
  c.fillStyle = css(mix([255, 250, 225], [255, 196, 92], low * low)); c.beginPath(); c.ellipse(p.x, p.y, r * (1 + .1 * low), r * (1 - .06 * low), 0, 0, 7); c.fill();
}
function drawMoon(c, S, b) {
  const r = 12, m = b.moon, p = onScreen(S, m, r); if (m.f < 0) return;
  const day = .25 + .75 * S.L.night; c.save(); c.globalAlpha *= day; c.translate(p.x, p.y);
  if (S.L.night > .1) { const g = c.createRadialGradient(0, 0, r, 0, 0, 60); g.addColorStop(0, `rgba(210,225,255,${.35 * m.lit})`); g.addColorStop(1, 'rgba(210,225,255,0)'); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); }
  c.rotate(-.35); if (m.phase > .5) c.scale(-1, 1);
  c.fillStyle = 'rgba(190,205,235,.14)'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  const k = Math.cos(m.phase * 2 * Math.PI); // lit limb on the right, then the terminator ellipse
  c.fillStyle = '#f4f1e2'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, Math.PI * 1.5, k > 0); c.fill();
  c.fillStyle = 'rgba(160,160,150,.35)'; if (m.lit > .5) for (const [x, y, q] of [[3, -4, 2.4], [5, 3, 1.8], [1, 5, 1.5]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
  c.restore();
}

// Far shore of each beach, tinted by the light of the hour.
export function drawFar(c, S) {
  const tint = (col, haze = .3) => css(mix(col.map((v, i) => v * S.L.amb[i] / 255), S.L.low, haze));
  const x0 = 28 - S.cam * .55 + (S.pan || 0);
  for (const b of S.views) {
    if (b.a < .01) continue; c.save(); c.globalAlpha = b.a; c.translate(x0, 0);
    (b.id === 'mamsha' ? mamshaCoast : zonteCoast)(c, S, tint, b.a);
    c.restore();
  }
}

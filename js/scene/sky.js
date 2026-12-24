import { W, HZ } from './layout.js';
import { css, mix, clamp } from './palette.js';
const stars = Array.from({ length: 130 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: ((i * 0.7548777) % 1) * .9, r: .5 + (i * .37 % 1) * .9, s: i * 1.7 }));

export function drawSky(c, S) {
  const g = c.createLinearGradient(0, 0, 0, HZ), L = S.L;
  g.addColorStop(0, css(L.top)); g.addColorStop(.55, css(L.mid)); g.addColorStop(1, css(L.low));
  c.fillStyle = g; c.fillRect(0, 0, S.vw, HZ + 1);
  if (L.night > .15) {
    c.fillStyle = '#fff';
    for (const s of stars) { c.globalAlpha = (L.night - .15) * (.55 + .4 * Math.sin(S.now * .0015 + s.s)); c.beginPath(); c.arc(s.x * S.vw, s.y * HZ, s.r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  c.save(); c.beginPath(); c.rect(0, 0, S.vw, HZ); c.clip();
  for (const b of S.views) if (b.a > .01) { c.globalAlpha = b.a; drawMoon(c, S, b); drawSun(c, S, b); }
  c.restore();
}
// Position on screen: rises from the sea on the left, sets into it on the right, at the real minute.
export function onScreen(S, p, r) { return { x: S.vw * (.5 + (p.u - .5) * .6), y: HZ + r - (HZ + r - 26) * (p.f > 0 ? Math.pow(p.f, .62) : p.f) }; }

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
  const x0 = -S.cam * .55;
  for (const b of S.views) {
    if (b.a < .01) continue; c.save(); c.globalAlpha = b.a; c.translate(x0, 0);
    if (b.id === 'mamsha') {
      c.fillStyle = tint([120, 150, 175], .45);
      const T = [[40, 34, 22], [66, 58, 14], [84, 44, 20], [112, 76, 13], [129, 52, 22], [158, 88, 15], [178, 66, 18], [202, 40, 30], [240, 56, 14], [262, 30, 34], [1165, 30, 26], [1196, 50, 16], [1218, 70, 15], [1240, 42, 24], [1270, 60, 14], [1290, 34, 30], [1330, 52, 16], [1352, 76, 14], [1372, 40, 26]];
      T.forEach(([x, h, w], i) => { c.beginPath(); if (i % 3 === 1) { c.moveTo(x, HZ); c.lineTo(x, HZ - h + 8); c.quadraticCurveTo(x + w * .2, HZ - h - 6, x + w, HZ - h + 14); c.lineTo(x + w, HZ); } else if (i % 3 === 2) c.ellipse(x + w / 2, HZ, w / 2, h, 0, Math.PI, 0); else c.rect(x, HZ - h, w, h); c.fill(); });
      c.fillRect(20, HZ - 6, 300, 6); c.fillRect(1140, HZ - 5, 400, 5);
      if (S.L.night > .1) { c.globalAlpha = b.a * S.L.night; c.fillStyle = '#ffd98a'; T.forEach(([x, h, w], i) => { for (let y = 8; y < h - 12; y += 7) for (let q = 3; q < w - 3; q += 5) if ((i * 7 + y * 3 + q * 5) % 11 < 4) c.fillRect(x + q, HZ - y, 1.7, 2); }); }
    } else {
      c.fillStyle = tint([95, 125, 135], .5); c.beginPath(); c.moveTo(440, HZ); c.lineTo(590, HZ - 62); c.lineTo(606, HZ - 58); c.lineTo(622, HZ - 63); c.lineTo(810, HZ); c.fill();
      c.fillStyle = tint([62, 120, 72], .18); c.beginPath(); c.moveTo(1140, HZ); c.bezierCurveTo(1180, HZ - 40, 1210, HZ - 36, 1240, HZ - 74); c.bezierCurveTo(1290, HZ - 104, 1360, HZ - 80, 1500, HZ - 96); c.lineTo(1500, HZ); c.fill();
      c.beginPath(); c.moveTo(-60, HZ - 50); c.bezierCurveTo(60, HZ - 74, 120, HZ - 30, 230, HZ); c.lineTo(-60, HZ); c.fill();
      c.fillStyle = tint([92, 78, 70], .12); c.beginPath(); c.moveTo(1143, HZ); c.lineTo(1180, HZ - 17); c.lineTo(1250, HZ - 15); c.lineTo(1300, HZ - 24); c.lineTo(1500, HZ - 20); c.lineTo(1500, HZ); c.fill();
      if (S.L.night > .1) { c.globalAlpha = b.a * S.L.night; c.fillStyle = '#ffc56e'; for (let i = 0; i < 12; i++) c.fillRect(1235 + i * 19, HZ - 34 - (i * 13 % 22), 2, 2); }
    }
    c.restore();
  }
}

import { W, HZ, shoreAt } from './layout.js';
import { css, mix, clamp, smooth } from './palette.js';
import { onScreen } from './sky.js';
import { drawCaps } from './storm.js';
export const WAVES = 6, PERIOD = 27000;
// One set of rolling waves. p runs from 0 (far out) to 1 (up the sand); it breaks around .72.
const far = shore => Math.min(220, HZ + (shore - HZ) * .47); // where waves first show
export function wave(S, i) {
  const p = ((S.now / PERIOD + i / WAVES) % 1 + 1) % 1, shore = S.shore;
  return { i, p, y: far(shore) + (shore + 7 - far(shore)) * Math.pow(p, .92), id: Math.floor(S.now / PERIOD + i / WAVES) * WAVES + i };
}
export const crest = (w, x) => w.y + (Math.sin(x * .0085 + w.i * 2.1) * 7 + Math.sin(x * .023 + w.i) * 2.5) * (.4 + w.p * .7);

export function drawSea(c, S) {
  const B = S.base, g = c.createLinearGradient(0, HZ, 0, S.shore);
  g.addColorStop(0, css(mix(B.deep, B.sea, .18))); g.addColorStop(.32, css(B.deep)); g.addColorStop(.5, css(B.sea)); g.addColorStop(.82, css(mix(B.sea, B.shallow, .75))); g.addColorStop(1, css(B.shallow));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, HZ); c.lineTo(W, HZ); for (let x = W; x >= 0; x -= 20) c.lineTo(x, edge(S, x)); c.fill();
  c.fillStyle = 'rgba(255,255,255,.13)'; // small chop far out
  for (let i = 0; i < 150; i++) { const y = HZ + 5 + (i * .6180339 % 1) ** 1.4 * 100, x = ((i * 137.5 + S.now * .004 * (1 + i % 3)) % W), l = 6 + (y - HZ) * .22; c.globalAlpha = .5 + .5 * Math.sin(S.now * .0012 + i * 2); c.fillRect(x, y, l, 1.1); }
  c.globalAlpha = 1; drawCaps(c, S);
  const ws = Array.from({ length: WAVES }, (_, i) => wave(S, i)).sort((a, b) => a.p - b.p);
  for (const w of ws) drawWave(c, S, w);
}
export function edge(S, x) { // where the water meets the sand, with the swash running up and back
  const s = Math.sin(S.now / PERIOD * WAVES * Math.PI * 2 + Math.sin(x * .004) * 1.2);
  return S.shore + s * 6 * (1 + .5 * (S.storm || 0)) + Math.sin(x * .011) * 5 + Math.sin(x * .031 + 2) * 2;
}
function drawWave(c, S, w) {
  const vis = smooth(w.p * 6) * smooth((1 - w.p) * 9), h = 3 + 22 * (1 + .6 * (S.storm || 0)) * smooth(w.p / .7) * (1 - smooth((w.p - .72) / .25)), brk = smooth((w.p - .5) / .16);
  const x0 = Math.floor((S.cam - 40) / 20) * 20, x1 = x0 + Math.ceil((S.vw + 100) / 140) * 140, line = (dy, rev) => { if (rev) for (let x = x1; x >= x0; x -= 7) c.lineTo(x, crest(w, x) + dy(x)); else for (let x = x0; x <= x1; x += 7) c.lineTo(x, crest(w, x) + dy(x)); };
  c.save(); c.beginPath(); c.moveTo(x0, HZ); c.lineTo(x1, HZ); for (let x = x1; x >= x0; x -= 20) c.lineTo(x, edge(S, x)); c.clip();
  const B = S.base; c.globalAlpha = vis;
  c.fillStyle = css(mix(B.sea, B.deep, .45), .55); c.beginPath(); line(() => 0); line(() => h, true); c.fill();          // the dark face
  c.fillStyle = css(mix(B.shallow, [255, 255, 255], .5), .7); c.beginPath(); line(() => -h * .16); line(() => h * .22, true); c.fill(); // sunlit lip
  if (brk > 0) { // white water, rolling
    c.globalAlpha = vis * brk; c.fillStyle = '#ffffff'; const j = x => Math.sin(x * .09 + S.now * .004 + w.i) * 2.2 + Math.sin(x * .19 - S.now * .006) * 1.6;
    c.beginPath(); line(x => -3 + j(x)); line(x => 5 + h * .5 * brk + j(x * 1.3), true); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; for (let x = Math.ceil(x0 / 17) * 17; x < x1; x += 17) { const q = Math.sin(x * 7.7 + w.id); c.beginPath(); c.ellipse(x + q * 6, crest(w, x) + h * .6 + 9 + q * 6, 6 + q * 3, 1.8, 0, 0, 7); c.fill(); }
  }
  if (S.L.night > .3 && w.p > .35 && S.zonteK > .5) { // glowing plankton
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = vis * S.L.night; c.strokeStyle = 'rgba(40,190,255,.75)'; c.lineWidth = 2 + 4 * brk; c.beginPath(); line(() => 1); c.stroke();
  }
  c.restore();
}
export function drawEdgeFoam(c, S) {
  for (const [dy, a, lw] of [[0, .85, 2.6], [-6, .35, 1.4]]) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = lw; c.beginPath(); for (let x = -12; x <= W + 12; x += 12) c.lineTo(x, edge(S, x) + dy + Math.sin(x * .13 + S.now * .001) * 1.3); c.stroke(); }
}
// The path of sun or moon light on the water, drawn in screen space after the light tint.
export function drawGlitter(c, S) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of S.views) for (const [p, r, col, k] of [[b.sun, 17, [255, 170, 90], clamp((b.sun.alt + 1.2) / 2) * clamp(1.15 - b.sun.alt / 40)], [b.moon, 12, [170, 195, 235], b.moon.f > 0 ? S.L.night * b.moon.lit * .7 : 0]]) {
    if (k * b.a < .02 || S.storm > .95) continue; const s = onScreen(S, p, r), n = 46;
    for (let i = 0; i < n; i++) {
      const q = i / n, y = HZ + 1 + q * q * (S.shore - HZ - 12), wd = (10 + 46 * q) * (.55 + .45 * Math.sin(S.now * .002 + i * 2.4)), x = s.x + Math.sin(S.now * .0011 + i * 1.9) * (4 + 20 * q);
      c.fillStyle = css(col, k * b.a * (1 - (S.storm || 0)) * (.6 - .5 * q)); c.beginPath(); c.ellipse(x, y, wd, 1 + 1.6 * q, 0, 0, 7); c.fill();
    }
  }
  c.restore();
}

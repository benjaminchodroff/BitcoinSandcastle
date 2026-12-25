import { W, H, HZ, SEMI, POWDER, PLOTS } from './layout.js';
import { css, mix, BASE, clamp } from './palette.js';
import { edge } from './sea.js';
let grain = {};
export const grainOf = id => speckle(id);
function speckle(id) { // fine grains, drawn once per beach
  if (grain[id]) return grain[id]; const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .55 ? BASE[id].speckD : BASE[id].speckL; const z = .5 + r() * 1.1; c.fillRect(r() * 256, r() * 256, z, z); }
  return grain[id] = k;
}
export function drawSand(c, S) {
  const B = S.base, wob = (x, k) => Math.sin(x * .009 + k) * 5 + Math.sin(x * .027 + k * 3) * 2;
  c.fillStyle = css(B.powder); c.fillRect(0, HZ + 100, W, H);
  const band = (y, col, k, a = 1) => { c.fillStyle = css(col, a); c.beginPath(); c.moveTo(0, HZ + 100); c.lineTo(W, HZ + 100); for (let x = W; x >= 0; x -= 20) c.lineTo(x, y + wob(x, k)); c.fill(); };
  if (S.plain) { c.fillStyle = css(B[S.plain]); c.fillRect(0, HZ + 50, W, H); band(S.shore + 20, mix(B[S.plain], B.wet, .5), 3); band(S.shore + 13, B.wet, 3.1); }
  else {
    band(POWDER + 5, mix(B.semi, B.powder, .5), 1); band(POWDER - 1, B.semi, 1.2);
    band(Math.max(SEMI, S.shore + 14) + 5, mix(B.semi, B.wet, .5), 3); band(Math.max(SEMI, S.shore + 14) - 1, B.wet, 3.1);
  }
  const sheen = c.createLinearGradient(0, S.shore, 0, S.shore + 26); sheen.addColorStop(0, css(mix(S.L.low, [255, 255, 255], .3), .45)); sheen.addColorStop(1, css(S.L.low, 0)); c.fillStyle = sheen; c.fillRect(0, S.shore - 14, W, 40);
  for (const b of S.views) if (b.a > .01) { c.globalAlpha = b.a; c.fillStyle = c.createPattern(speckle(b.id), 'repeat'); c.fillRect(0, S.plain ? S.shore : SEMI - 70, W, H); }
  c.globalAlpha = 1; c.strokeStyle = css(mix(B.powder, B.wet, .35), .35); c.lineWidth = 1.5; // wind ripples in the powder
  for (let i = 0; i < 26; i++) { const x = (i * 263) % W, y = POWDER + 16 + (i * 41) % 80; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 4, x + 48, y + 1); c.stroke(); }
}
// Footprints along the Path, where people walk.
export function drawPath(c, S) {
  c.fillStyle = css(mix(S.base.powder, S.base.wet, .5), .4); for (let i = 0; i < 150; i++) { const x = 60 + i * 11.4, y = 448 + Math.sin(i * .21) * 2.4 + (i % 2 ? 2.2 : -2.2); if (x < S.cam - 10 || x > S.cam + S.vw + 10 || Math.sin(i * .37) > .82) continue; c.beginPath(); c.ellipse(x, y, 2.7, 1.1, .08, 0, 7); c.fill(); }
}
export function plotFree(S, p) { return p.y + p.h / 2 < 1000 && p.y - p.h * .1 > S.shore; }
export function drawPlots(c, S) {
  const dark = S.zonteK;
  for (const p of PLOTS) {
    if (!plotFree(S, p) || p.x + p.w < S.cam || p.x - p.w > S.cam + S.vw) continue;
    const a = clamp((p.y - S.shore) / 14), d = o => { c.beginPath(); c.moveTo(p.x, p.y - p.h / 2 + o); c.lineTo(p.x + p.w / 2, p.y + o); c.lineTo(p.x, p.y + p.h / 2 + o); c.lineTo(p.x - p.w / 2, p.y + o); c.closePath(); };
    c.globalAlpha = a; d(0); c.fillStyle = `rgba(255,255,255,${.1 + .02 * dark})`; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = dark > .5 ? 'rgba(20,16,16,.45)' : 'rgba(120,85,40,.32)'; d(1.2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; d(0); c.stroke();
    if (p.zone === 'powder') { // one small peg at the front corner marks a plot for sale
      c.fillStyle = '#8a5b32'; c.fillRect(p.x - 1.5, p.y + p.h / 2 - 9, 3, 11);
    }
    c.globalAlpha = 1;
  }
}
export function drawWetTrace(c, S) { c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= W; x += 16) c.lineTo(x, edge(S, x) + 4); c.stroke(); }

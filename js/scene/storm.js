// Bad weather, while payments are down: a dark sky, rain, white caps and a red flag. It is only a picture. The tide, the castles and the games stay as they are.
// S.storm: 0 fine, 1 storm, and between while it comes and goes.
import { W, H, HZ } from './layout.js';
import { css, mix, clamp } from './palette.js';
const rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
// The same moment in a storm: other colours for the sky, the light and the sea.
export function stormy(S) {
  const k = S.storm; if (!k || S.wet) return S; const day = 1 - S.L.night, to = (night, noon) => mix(night, noon, day), L = { ...S.L }, base = { ...S.base };
  L.top = mix(L.top, to([9, 13, 24], [52, 63, 78]), k * .94); L.mid = mix(L.mid, to([15, 21, 34], [84, 98, 112]), k * .94); L.low = mix(L.low, to([26, 34, 48], [138, 150, 156]), k * .92); L.amb = L.amb.map((v, i) => v * (1 - k * [.27, .21, .14][i]));
  for (const [n, c] of [['deep', [36, 62, 82]], ['sea', [56, 94, 108]], ['shallow', [112, 144, 146]]]) base[n] = mix(base[n], c, k * .8); return { ...S, L, base, wet: true };
}
// Low clouds from one end to the other, with now and then a soft light inside them. It comes up and goes slowly, and never flashes.
export function drawClouds(c, S) {
  const k = S.storm; if (!k) return; const cam = S.cam * .3 - (S.pan || 0) * .3, wind = S.now * .006, day = 1 - S.L.night; c.save(); c.beginPath(); c.rect(0, 0, S.vw, HZ); c.clip();
  const bolt = Math.floor(S.now / 14000), p = S.now % 14000 / 1600, lit = p < 1 && rnd(bolt) > .35 ? Math.sin(p * Math.PI) ** 2 : 0;
  for (let row = 0; row < 3; row++) {
    const gap = 74, y = [70, 38, 6][row], speed = [.6, 1, 1.5][row], at = cam * (1 + row * .3) + wind * speed, n0 = Math.floor(at / gap) - 1; c.globalAlpha = k * [.55, .8, 1][row]; c.fillStyle = css(mix(S.L.mid, mix([8, 11, 20], [44, 53, 66], day), [.3, .6, .9][row])); c.beginPath();
    for (let i = n0; i * gap - at < S.vw + gap; i++) { const q = rnd(i + row * 50), x = i * gap - at + q * 30; for (const [dx, dy, r] of [[-26, 2, 26], [4, -6, 34 + q * 10], [34, 4, 24]]) { c.moveTo(x + dx + r * 1.5, y + dy + q * 8); c.ellipse(x + dx, y + dy + q * 8, r * 1.5, r * .62, 0, 0, Math.PI * 2); } } c.fill();
  }
  if (lit) { const x = S.vw * (.15 + .7 * rnd(bolt + 9)), g = c.createRadialGradient(x, 50, 4, x, 50, 170); c.globalAlpha = k * lit; g.addColorStop(0, 'rgba(226,234,255,.42)'); g.addColorStop(1, 'rgba(226,234,255,0)'); c.fillStyle = g; c.fillRect(x - 170, 0, 340, HZ); }
  c.restore();
}
export function drawCaps(c, S) { // broken water far out
  const k = S.storm; if (!k) return; c.save(); c.fillStyle = '#eef5f6';
  for (let i = 0; i < 90; i++) { const life = (S.now / 3400 + rnd(i)) % 1, n = Math.floor(S.now / 3400 + rnd(i)), y = HZ + 8 + rnd(i + n * 3.3) ** 1.3 * (S.shore - HZ - 70), x = rnd(i * 2.3 + n) * W - life * 16, l = 4 + (y - HZ) * .11; if (x < S.cam - 30 || x > S.cam + S.vw + 30) continue; c.globalAlpha = k * Math.sin(life * Math.PI) * .75; c.beginPath(); c.moveTo(x - l * 1.6, y); c.quadraticCurveTo(x - l * .3, y - l * .42, x + l * 1.3, y + .4); c.quadraticCurveTo(x, y + l * .16, x - l * 1.6, y); c.fill(); }
  c.restore();
}
export function drawRain(c, S) {
  const k = S.storm; if (!k) return; c.save(); c.strokeStyle = `rgba(222,233,242,${.3 * k * (1 - .4 * S.L.night)})`; c.lineWidth = 1; c.beginPath(); const n = Math.round(S.vw / 8);
  for (let i = 0; i < n; i++) { const l = 13 + rnd(i) * 13, y = (rnd(i + 200) * 600 + S.now * (.62 + rnd(i) * .3)) % 600 - 30, x = ((rnd(i + 400) * (S.vw + 160) - y * .2 - S.cam * .8) % (S.vw + 160) + S.vw + 160) % (S.vw + 160) - 40; c.moveTo(x, y); c.lineTo(x - l * .2, y + l); } c.stroke(); c.restore();
}
// How the wind bends a palm, on top of its usual sway.
export const gust = (S, x) => (S.storm || 0) * (-7 + Math.sin(S.now * .0034 + x) * 5 + Math.sin(S.now * .0091 + x * 2) * 2);
// The lifeguard's board, with a red flag beside it. The flag blows away from the plots.
export function lifeguard(c, S) {
  const w = S.now; c.lineCap = 'round'; c.strokeStyle = '#e9edef'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-27, 0); c.lineTo(-27, -124); c.stroke(); c.strokeStyle = 'rgba(60,72,82,.45)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-25.8, 0); c.lineTo(-25.8, -123); c.stroke();
  const f = i => Math.sin(w * .011 - i * 1.5) * 2.2 * i / 3; c.fillStyle = '#d3302a'; c.beginPath(); c.moveTo(-28, -123); for (let i = 1; i <= 3; i++) c.lineTo(-28 - i * 9.5, -123 + f(i) + i); for (let i = 3; i >= 0; i--) c.lineTo(-28 - i * 9.5, -103 + f(i) + i * .4); c.fill(); c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.moveTo(-37.5, -122 + f(1)); c.lineTo(-45, -121 + f(1.8)); c.lineTo(-45, -102 + f(1.8)); c.lineTo(-37.5, -102.600 + f(1)); c.fill();
  for (const x of [-18, 20]) { c.fillStyle = '#aab4bb'; c.fillRect(x, -14, 3, 14); } board(c);
}
export function board(c) {
  c.fillStyle = '#f7f9f9'; c.beginPath(); c.roundRect(-31, -45, 62, 34, 2.5); c.fill(); c.strokeStyle = 'rgba(60,72,82,.5)'; c.lineWidth = .8; c.stroke(); c.fillStyle = '#d3302a'; c.beginPath(); c.roundRect(-31, -45, 62, 5, [2.5, 2.5, 0, 0]); c.fill();
  c.fillStyle = '#12395a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 12.8px Figtree, system-ui, sans-serif'; c.fillText('Lifeguard', 0, -32); c.fillText('off duty', 0, -19);
}
// One step towards the weather there should be.
export const blow = (now, bad, dt) => now + clamp((bad ? 1 : 0) - now, -dt / 5, dt / 5);

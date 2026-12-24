import { W, H } from './layout.js';
import { clamp } from './palette.js';
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// The fixed things on the beach. `hit` is [left, top, width, height] around x,y.
export const PROPS = [
  { id: 'ad1', x: 300, y: 470, hit: [-66, -98, 132, 104], label: 'Advert board, left', draw: adBoard },
  { id: 'surf', x: 560, y: 468, hit: [-34, -92, 68, 100], label: 'Surfboard', draw: surfboards },
  { id: 'radio', x: 700, y: 474, hit: [-34, -44, 68, 56], label: 'Radio', draw: radio },
  { id: 'sign', x: 850, y: 474, hit: [-90, -112, 180, 122], label: 'Beach sign', draw: sign },
  { id: 'dive', x: 1090, y: 470, hit: [-36, -84, 72, 92], label: 'Dive flag and tank', draw: dive },
  { id: 'ad2', x: 1370, y: 470, hit: [-66, -98, 132, 104], label: 'Advert board, right', draw: adBoard },
];
export function shadow(c, S, x, y, w, h) { // falls away from the sun
  const L = S.lamp; if (L.k < .03) return;
  const dx = clamp(L.dx * h, -90, 90); c.fillStyle = `rgba(30,20,40,${.24 * L.k})`;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2 + dx, y + 9); c.lineTo(x - w / 2 + dx, y + 9); c.fill();
}
const wood = (c, x, y, w, h, base = '#a8733f') => {
  c.fillStyle = base; box(c, x, y, w, h, 3); c.fill(); c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 1;
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + 3, y + h * i / 3); c.lineTo(x + w - 3, y + h * i / 3 + 1); c.stroke(); }
  c.fillStyle = 'rgba(255,235,200,.25)'; c.fillRect(x + 2, y + 1, w - 4, 2);
};
function sign(c, S) {
  shadow(c, S, 0, 0, 120, 90);
  c.fillStyle = '#7b4f2a'; c.fillRect(-5, -104, 10, 106); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(1, -104, 4, 106);
  const k = Math.cos(S.spin), z = k >= 0 === (S.spinFrom === 'mamsha'), back = z ? 'mamsha' : 'zonte';
  c.save(); c.scale(Math.max(.04, Math.abs(k)), 1);
  wood(c, -86, -98, 172, 58, k >= 0 ? '#b8824a' : '#ad7842');
  c.fillStyle = '#fff6df'; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (back === 'mamsha') { c.font = '36px "Caveat Brush"'; c.fillText('Mamsha', 0, -73); c.font = '13px "Caveat Brush"'; c.fillText('Abu Dhabi', 0, -50); }
  else { c.font = '29px "Caveat Brush"'; c.fillText('Playa El Zonte', 0, -73); c.font = '13px "Caveat Brush"'; c.fillText('El Salvador', 0, -50); }
  c.restore();
  // little sun on a rail: how long until the next spin
  c.strokeStyle = '#5d3b1e'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, -28); c.lineTo(40, -28); c.stroke();
  c.fillStyle = '#ffc83d'; c.beginPath(); c.arc(-40 + 80 * S.spinProgress, -28, 5.5, 0, 7); c.fill(); c.strokeStyle = '#e08a1e'; c.lineWidth = 1.5; c.stroke();
}
function adBoard(c, S) {
  shadow(c, S, 0, 0, 110, 80); c.fillStyle = '#7b4f2a';
  for (const x of [-44, 38]) { c.beginPath(); c.moveTo(x, -92); c.lineTo(x + 3.5, -98); c.lineTo(x + 7, -92); c.lineTo(x + 7, 0); c.lineTo(x + 3.5, 5); c.lineTo(x, 0); c.fill(); }
  wood(c, -62, -88, 124, 62, '#c49a63'); c.fillStyle = '#b9322c'; c.font = '35px "Caveat Brush"'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.save(); c.rotate(-.03); c.fillText('Rent Me', 1, -57); c.restore();
}
function surfboards(c, S) {
  shadow(c, S, 0, 0, 40, 80);
  for (const [x, r, a, b] of [[-13, -.1, '#ff7a45', '#fff3dc'], [12, .09, '#1fa7a0', '#ffd35c']]) {
    c.save(); c.translate(x, 0); c.rotate(r); c.fillStyle = b; c.beginPath(); c.moveTo(0, -88); c.bezierCurveTo(15, -62, 13, -16, 6, 3); c.lineTo(-6, 3); c.bezierCurveTo(-13, -16, -15, -62, 0, -88); c.fill();
    c.save(); c.clip(); c.fillStyle = a; c.fillRect(-20, -62, 40, 12); c.fillRect(-20, -46, 40, 4); c.fillRect(-20, -12, 40, 20); c.restore();
    c.strokeStyle = 'rgba(60,30,10,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -84); c.lineTo(0, 0); c.stroke(); c.restore();
  }
}
function dive(c, S) {
  shadow(c, S, 0, 0, 36, 70); c.fillStyle = '#d9d4c8'; c.fillRect(-15, -82, 3, 84);
  const f = Math.sin(S.now * .005) * 3; c.fillStyle = '#d8322c'; c.beginPath(); c.moveTo(-12, -82); c.quadraticCurveTo(8, -86 + f, 28, -80 + f); c.lineTo(28, -55 + f); c.quadraticCurveTo(8, -60 + f, -12, -56); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(-9, -79); c.lineTo(25, -58 + f); c.stroke();
  c.fillStyle = '#f2b632'; box(c, 4, -38, 16, 40, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(7, -33, 3, 28); c.fillStyle = '#4b4f58'; c.fillRect(9, -44, 6, 7); c.fillRect(4, -22, 16, 4);
  c.fillStyle = '#23303d'; box(c, -34, -10, 24, 12, 5); c.fill(); c.fillStyle = '#8fd6ea'; box(c, -31, -8, 18, 7, 3); c.fill();
}
function radio(c, S) {
  shadow(c, S, 0, 2, 50, 26); const beat = S.music ? Math.abs(Math.sin(S.now * .0072)) : 0;
  c.strokeStyle = '#c9ccd0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(18, -30); c.lineTo(32, -56); c.stroke();
  c.strokeStyle = '#7a2f26'; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(0, -46, 18, -32); c.stroke();
  c.fillStyle = '#d9503f'; box(c, -29, -33, 58, 35, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-27, -5, 54, 5);
  c.fillStyle = '#f8ead0'; box(c, -25, -29, 27, 27, 4); c.fill(); c.fillStyle = '#4a2b22'; c.beginPath(); c.arc(-11.5, -15.5, 9.5 + beat, 0, 7); c.fill(); c.fillStyle = '#84604f'; c.beginPath(); c.arc(-11.5, -15.5, 3.5 + beat, 0, 7); c.fill();
  c.fillStyle = S.music ? '#ffe28a' : '#8d7f69'; box(c, 6, -28, 19, 9, 2); c.fill(); c.fillStyle = '#b9322c'; c.fillRect(S.zonteK > .5 ? 19 : 11, -27, 1.6, 7);
  c.fillStyle = '#f8ead0'; for (const x of [11, 20]) { c.beginPath(); c.arc(x, -10, 3.6, 0, 7); c.fill(); }
  if (S.music) for (let i = 0; i < 3; i++) { const q = (S.now * .00035 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#7a2f26'; c.lineWidth = 2.5; c.font = '700 20px Figtree, sans-serif'; c.textAlign = 'center'; const x = -4 + i * 9 + Math.sin(q * 6 + i) * 8, y = -40 - q * 44; c.strokeText('♪♫♪'[i], x, y); c.fillText('♪♫♪'[i], x, y); c.globalAlpha = 1; }
}

// Scenery that changes with the beach.
export function drawPlanting(c, S) {
  for (const b of S.views) { if (b.a < .01) continue; c.save(); c.globalAlpha = b.a;
    if (b.id === 'mamsha') { for (const [x, y, s] of [[40, 474, 1.05], [168, 462, .85], [1530, 463, .9], [1655, 476, 1.1]]) palm(c, S, x, y, s, '#3f8a4a', false); for (const x of [450, 980, 1240]) lamp(c, S, x, 466); umbrella(c, S, 1190, 474, '#f4f0e6', '#2a9db0'); umbrella(c, S, 420, 476, '#f4f0e6', '#e9a23b'); }
    else { rocks(c, 1560, 452); rocks(c, 70, 455); for (const [x, y, s] of [[34, 474, 1.15], [150, 460, .9], [1600, 470, 1.15]]) palm(c, S, x, y, s, '#2f8f3c', true); hut(c, S, 1230, 472); lantern(c, 985, 468); lantern(c, 445, 468); }
    c.restore(); }
}
function palm(c, S, x, y, s, green, coco) {
  c.save(); c.translate(x, y); shadow(c, S, 0, 0, 16, 90); c.scale(s, s); const sw = Math.sin(S.now * .0009 + x) * 3;
  c.strokeStyle = coco ? '#8b6b4b' : '#93724c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(coco ? 16 : 3, -50, coco ? 12 + sw : sw, -104); c.stroke();
  c.strokeStyle = 'rgba(50,30,10,.3)'; c.lineWidth = 1.5; for (let i = 1; i < 9; i++) { c.beginPath(); c.moveTo(-4 + (coco ? i * 1.4 : 0), -i * 11); c.lineTo(5 + (coco ? i * 1.4 : 0), -i * 11 - 2); c.stroke(); }
  c.translate((coco ? 12 : 0) + sw, -104);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.02 + i * .12), l = 46 + (i % 3) * 5, ex = Math.cos(a) * l, ey = Math.sin(a) * l * .7 + 22; c.fillStyle = i % 2 ? green : coco ? '#247531' : '#33753e'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * .55, ey - 34, ex, ey); c.quadraticCurveTo(ex * .5, ey - 19, 0, 0); c.fill(); }
  c.fillStyle = coco ? '#6b4526' : '#c9752d'; for (const [a, b] of [[-5, 4], [4, 5], [0, 8]]) { c.beginPath(); c.arc(a, b, coco ? 4.5 : 3, 0, 7); c.fill(); } c.restore();
}
const lamp = (c, S, x, y) => { c.save(); c.translate(x, y); shadow(c, S, 0, 0, 6, 80); c.fillStyle = '#4e5963'; c.fillRect(-2, -84, 4, 85); c.fillRect(-2, -86, 18, 3); c.fillStyle = '#fff1c4'; c.fillRect(8, -83, 9, 3); c.restore(); };
const lantern = (c, x, y) => { c.fillStyle = '#74502d'; c.fillRect(x - 2, y - 50, 4, 52); c.fillRect(x - 2, y - 50, 16, 3); c.fillStyle = '#ffcf70'; c.beginPath(); c.ellipse(x + 13, y - 40, 5, 7, 0, 0, 7); c.fill(); };
function umbrella(c, S, x, y, a, b) {
  c.save(); c.translate(x, y); shadow(c, S, 0, 0, 60, 50); c.fillStyle = '#e8e2d4'; c.fillRect(-1.5, -58, 3, 59);
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(0, -66); c.quadraticCurveTo(-40 + i * 13.3, -60, -40 + i * 13.3, -40); c.lineTo(-40 + (i + 1) * 13.3, -40); c.quadraticCurveTo(-40 + (i + 1) * 13.3, -60, 0, -66); c.fill(); }
  c.fillStyle = b; c.beginPath(); c.moveTo(14, -2); c.lineTo(46, -7); c.lineTo(56, -18); c.lineTo(60, -16); c.lineTo(50, -1); c.lineTo(18, 5); c.fill(); c.restore();
}
function hut(c, S, x, y) {
  c.save(); c.translate(x, y); shadow(c, S, 0, 0, 84, 60); c.fillStyle = '#7c5632'; for (const k of [-38, 34]) c.fillRect(k, -50, 5, 51); c.fillRect(-38, -20, 77, 5); c.fillStyle = '#d8b06a'; c.beginPath(); c.moveTo(-56, -42); c.quadraticCurveTo(-20, -60, 0, -86); c.quadraticCurveTo(20, -60, 56, -42); c.fill();
  c.strokeStyle = 'rgba(110,75,30,.45)'; c.lineWidth = 1.5; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 2, -78); c.quadraticCurveTo(i * 5, -58, i * 10, -43); c.stroke(); } c.restore();
}
function rocks(c, x, y) { for (const [a, b, w, h] of [[-46, 4, 60, 28], [0, 0, 78, 42], [44, 7, 50, 22]]) { c.fillStyle = '#3c3839'; c.beginPath(); c.moveTo(x + a - w / 2, y + b); c.lineTo(x + a - w * .3, y + b - h * .8); c.lineTo(x + a + w * .1, y + b - h); c.lineTo(x + a + w * .42, y + b - h * .5); c.lineTo(x + a + w / 2, y + b); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x + a - w * .3, y + b - h * .8); c.lineTo(x + a + w * .1, y + b - h); c.lineTo(x + a, y + b - h * .55); c.fill(); } }

export function drawLights(c, S) { // after dark, over the tint
  if (S.L.night < .05) return; c.save(); c.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, a, rgb = '255,165,70') => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (const b of S.views) { const k = b.a * S.L.night; if (k < .02) continue; if (b.id === 'mamsha') for (const x of [450, 980, 1240]) { glow(x + 12, 384, 26, .8 * k); glow(x + 12, 462, 90, .2 * k); } else for (const [x, y] of [[998, 428], [458, 428], [1230, 432]]) { const f = .9 + .1 * Math.sin(S.now * .01 + x); glow(x, y, 20, .9 * k * f); glow(x, y + 30, 100, .2 * k * f); } }
  glow(850, 405, 120, .13 * S.L.night); if (S.music) glow(715, 450, 34, .5 * S.L.night); glow(300, 412, 85, .12 * S.L.night); glow(1370, 412, 85, .12 * S.L.night);
  c.restore();
}

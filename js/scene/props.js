import { LINE, PLACES } from './layout.js';
import { clamp } from './palette.js';
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// The fixed things on the beach. s: size. hit: [left, top, width, height] of the touch area around x,y.
export const PROPS = [
  { id: 'ad', s: .8, hit: [-52, -80, 104, 86], label: 'Advert board', draw: adBoard },
  { id: 'sign', s: .8, hit: [-71, -84, 142, 90], label: 'Beach sign', draw: sign },
  { id: 'radio', s: .85, hit: [-32, -48, 64, 56], label: 'Radio', draw: radio },
  { id: 'dive', s: .76, hit: [-26, -66, 53, 74], label: 'Dive flag and tank', draw: dive },
  { id: 'surf', s: .76, hit: [-26, -70, 57, 78], label: 'Surfboard', draw: surfboards },
].map(p => ({ ...p, x: PLACES[p.id], y: LINE }));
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
  if (back === 'mamsha') { c.font = '36px "Caveat Brush"'; c.fillText('Mamsha', 0, -73); c.font = '16px "Caveat Brush"'; c.fillText('Abu Dhabi', 0, -50); }
  else { c.font = '29px "Caveat Brush"'; c.fillText('Playa El Zonte', 0, -73); c.font = '16px "Caveat Brush"'; c.fillText('El Salvador', 0, -50); }
  c.restore();
  // the rail: the sun crosses from sunrise to sunset, then the moon through the night
  c.strokeStyle = '#5d3b1e'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, -26); c.lineTo(40, -26); c.stroke();
  const x = -40 + 80 * S.bar.f; c.beginPath(); c.arc(x, -26, 7, 0, 7); c.fillStyle = S.bar.day ? '#ffc83d' : '#33405f'; c.fill(); c.strokeStyle = S.bar.day ? '#e08a1e' : '#202a44'; c.lineWidth = 1.5; c.stroke();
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

// Scenery that changes with the beach: just palms at each end, to keep the sand clear.
export function drawPlanting(c, S) {
  for (const b of S.views) {
    if (b.a < .01) continue; c.save(); c.globalAlpha = b.a; const z = b.id === 'zonte', green = z ? '#2f8f3c' : '#3f8a4a';
    palm(c, S, 8, LINE - 6, 1.25, green, z); palm(c, S, 46, LINE + 4, 1.7, green, z); palm(c, S, 1792, LINE - 6, 1.35, green, z); palm(c, S, 1752, LINE + 4, 1.6, green, z); c.restore();
  }
}
function palm(c, S, x, y, s, green, coco) {
  c.save(); c.translate(x, y); shadow(c, S, 0, 0, 16, 90); c.scale(s, s); const sw = Math.sin(S.now * .0009 + x) * 3;
  c.strokeStyle = coco ? '#8b6b4b' : '#93724c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(coco ? 16 : 3, -50, coco ? 12 + sw : sw, -104); c.stroke();
  c.strokeStyle = 'rgba(50,30,10,.3)'; c.lineWidth = 1.5; for (let i = 1; i < 9; i++) { c.beginPath(); c.moveTo(-4 + (coco ? i * 1.4 : 0), -i * 11); c.lineTo(5 + (coco ? i * 1.4 : 0), -i * 11 - 2); c.stroke(); }
  c.translate((coco ? 12 : 0) + sw, -104);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.02 + i * .12), l = 46 + (i % 3) * 5, ex = Math.cos(a) * l, ey = Math.sin(a) * l * .7 + 22; c.fillStyle = i % 2 ? green : coco ? '#247531' : '#33753e'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * .55, ey - 34, ex, ey); c.quadraticCurveTo(ex * .5, ey - 19, 0, 0); c.fill(); }
  c.fillStyle = coco ? '#6b4526' : '#c9752d'; for (const [a, b] of [[-5, 4], [4, 5], [0, 8]]) { c.beginPath(); c.arc(a, b, coco ? 4.5 : 3, 0, 7); c.fill(); } c.restore();
}

export function drawLights(c, S) { // after dark, over the tint
  if (S.L.night < .05) return; c.save(); c.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, a, rgb = '255,165,70') => { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const at = id => PROPS.find(p => p.id === id), night = S.L.night, s = at('sign'), a = at('ad'), r = at('radio');
  if (!S.bar.day) { // the moon on the rail glows, so it can be read in the dark
    const x = s.x + (-40 + 80 * S.bar.f) * s.s, y = s.y - 26 * s.s; glow(x, y, 15, .5 * night, '190,210,255');
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = night; c.fillStyle = '#f4f1e2'; c.beginPath(); c.arc(x, y, 4.6, -1.9, 1.9 + .6); c.arc(x - 2.6, y - .6, 4.2, 1.5, -1.3, true); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
  }
  glow(s.x, s.y - 50, 130, .24 * night); glow(a.x, a.y - 46, 95, .2 * night); if (S.music) glow(r.x + 13, r.y - 20, 36, .5 * night);
  c.restore();
}

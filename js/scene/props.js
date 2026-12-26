import { LINE, PLACES } from './layout.js';
import { clamp } from './palette.js';
import { INK, strength } from './shade.js';
import { lifeguard, board, gust } from './storm.js';
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
// Things put away for now. Take one off this list, and it is back on the beach. Nothing of theirs is deleted: finds, photos and totals are kept.
export const AWAY = ['dive'];
// The fixed things on the beach. s: size. hit: [left, top, width, height] of the touch area around x,y.
export const PROPS = [
  { id: 'ad', s: .8, hit: [-52, -80, 104, 86], label: 'Advert board', draw: adBoard },
  { id: 'sign', s: .8, hit: [-71, -84, 142, 90], label: 'Beach sign', draw: sign },
  { id: 'radio', s: .85, hit: [-32, -48, 64, 56], label: 'Radio', draw: radio },
  { id: 'guard', s: .85, hit: [-32, -46, 64, 50], label: 'Lifeguard off duty', draw: lifeguard, when: S => S.storm > .4 },
  { id: 'comb', s: 1.12, y: 500, hit: [-38, -66, 78, 74], label: 'Bucket and metal detector', draw: comb },
  { id: 'dive', s: 1.12, y: 500, hit: [-44, -96, 85, 104], label: 'Dive flag and tank', draw: dive },
  { id: 'surf', s: 1.12, y: 502, hit: [-42, -102, 90, 110], label: 'Surfboard', draw: surfboards },
].filter(p => !AWAY.includes(p.id)).map(p => ({ ...p, x: PLACES[p.id], y: p.y || LINE }));
export const stands = (p, S) => !p.when || !!S && p.when(S); // some are there only at times
export function shadow(c, S, x, y, w, h) { // for somebody small who moves about. What stands still is in shade.js
  const f = S.falls, dx = f.dx * h, dy = Math.abs(f.dy) < .1 ? .1 * h : f.dy * h; c.fillStyle = `rgba(${INK},${strength(S.L.night)})`;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2 + dx, y + dy); c.lineTo(x - w / 2 + dx, y + dy); c.fill();
}
function comb(c, S) { // a bucket of shells, with a metal detector leaning on it
  c.lineCap = 'round'; c.strokeStyle = '#39424a'; c.lineWidth = 3; c.beginPath(); c.moveTo(24, -4); c.lineTo(4, -52); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(6, -47); c.lineTo(13, -50); c.stroke(); c.fillStyle = '#f0a92e'; box(c, 6, -44, 10, 7, 2); c.fill(); c.strokeStyle = '#2b3238'; c.lineWidth = 4; c.beginPath(); c.ellipse(25, -3, 12, 4, 0, 0, 7); c.stroke();
  c.fillStyle = '#2a88b5'; c.beginPath(); c.moveTo(-28, -27); c.lineTo(0, -27); c.lineTo(-4, 1); c.lineTo(-24, 1); c.fill(); c.fillStyle = '#4aa7d2'; c.fillRect(-28.5, -29, 29, 5); c.fillStyle = '#f0b9a0'; c.beginPath(); c.arc(-20, -29, 6, Math.PI, 0); c.fill(); c.fillStyle = '#f6ead4'; c.beginPath(); c.arc(-9, -29, 5.5, Math.PI, 0); c.fill(); c.fillStyle = '#e07b45'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.5 : 6.5; c.lineTo(-14 + Math.cos(a) * r, -13 + Math.sin(a) * r); } c.fill(); c.strokeStyle = '#dfe6ea'; c.lineWidth = 1.8; c.beginPath(); c.arc(-14, -29, 13.5, Math.PI, 0); c.stroke();
}
const FACE = { // each side of the beach sign: the stone, the inlaid letters, the names
  mamsha: { stone: ['#fbf8f1', '#e6dfd0'], vein: 'rgba(176,160,130,.35)', ink: '#12395a', name: 'Mamsha', place: 'Abu Dhabi', size: 31, gap: 1.6 },
  zonte: { stone: ['#4a474b', '#2b292d'], vein: 'rgba(150,146,152,.22)', ink: '#f6efe0', name: 'Playa El Zonte', place: 'El Salvador', size: 20.5, gap: .5 },
};
function spaced(c, text, x, y, gap) { let w = -gap; for (const ch of text) w += c.measureText(ch).width + gap; c.textAlign = 'left'; let u = x - w / 2; for (const ch of text) { c.fillText(ch, u, y); u += c.measureText(ch).width + gap; } }
function letters(c, F) { c.fillStyle = F.ink; c.textBaseline = 'middle'; c.font = `700 ${F.size}px Figtree, system-ui, sans-serif`; spaced(c, F.name, 0, -75, F.gap); c.font = '500 11.5px Figtree, system-ui, sans-serif'; spaced(c, F.place, 0, -52, 1.1); }
const facing = S => Math.cos(S.spin) >= 0 ? S.spinFrom : S.spinFrom === 'mamsha' ? 'zonte' : 'mamsha';
const steel = (c, x, y, w, h) => { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#f1f3f4'); g.addColorStop(.45, '#c3cace'); g.addColorStop(1, '#858f97'); c.fillStyle = g; c.fillRect(x, y, w, h); };
function sign(c, S) { // a slab of stone in a thin steel edge, turning on one post
  steel(c, -3.5, -102, 7, 103); c.fillStyle = '#7d868d'; box(c, -13, -2, 26, 4, 1.5); c.fill();
  const F = FACE[facing(S)], k = Math.max(.03, Math.abs(Math.cos(S.spin))); c.save(); c.scale(k, 1);
  c.fillStyle = '#c9d0d4'; box(c, -87, -99, 174, 62, 3); c.fill(); const g = c.createLinearGradient(-80, -99, 60, -37); g.addColorStop(0, F.stone[0]); g.addColorStop(1, F.stone[1]); c.fillStyle = g; box(c, -85, -97, 170, 58, 2); c.fill();
  c.save(); c.clip(); c.strokeStyle = F.vein; c.lineWidth = 1; for (const [x, y, w] of [[-90, -84, 120], [-30, -44, 130], [10, -92, 90], [-84, -58, 60]]) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * .3, y - 7, x + w * .6, y + 8, x + w, y - 2); c.stroke(); } c.restore();
  letters(c, F); c.restore(); track(c, S);
}
function track(c, S) { // a slim light line: the sun crosses from sunrise to sunset, then the moon through the night
  c.lineCap = 'round'; c.strokeStyle = '#8e989f'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-44, -25); c.lineTo(44, -25); c.stroke(); const x = -44 + 88 * S.bar.f;
  c.strokeStyle = S.bar.day ? '#ffd676' : '#b9cdf5'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-44, -25); c.lineTo(x, -25); c.stroke();
  c.fillStyle = S.bar.day ? '#ffc02e' : '#26324d'; c.beginPath(); c.arc(x, -25, 6.2, 0, 7); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.stroke();
}
// A slim glass-fronted light box on steel legs. The art window is 2:1, the same shape as the 1200 x 600 picture.
export const ART = { x: -56, y: -92, w: 112, h: 56, pic: null }; // pic: what is on it, see ui/ad.js
function adBoard(c, S) {
  for (const x of [-40, 36]) { steel(c, x, -34, 4, 35); c.fillStyle = '#7d868d'; box(c, x - 5, -1, 14, 3, 1); c.fill(); }
  const f = c.createLinearGradient(0, -98, 0, -30); f.addColorStop(0, '#fbfcfc'); f.addColorStop(.5, '#d5dbdf'); f.addColorStop(1, '#a9b2b9'); // brushed steel case
  c.fillStyle = f; box(c, -61, -97, 122, 66, 4); c.fill(); c.strokeStyle = 'rgba(70,84,95,.55)'; c.lineWidth = .8; c.stroke();
  artPanel(c); 
  c.save(); box(c, ART.x, ART.y, ART.w, ART.h, 1.5); c.clip(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-34, -92); c.lineTo(-8, -92); c.lineTo(-38, -36); c.lineTo(-64, -36); c.fill(); c.beginPath(); c.moveTo(0, -92); c.lineTo(7, -92); c.lineTo(-23, -36); c.lineTo(-30, -36); c.fill(); c.restore(); // light on the glass
  c.strokeStyle = 'rgba(40,52,62,.5)'; c.lineWidth = 1; box(c, ART.x, ART.y, ART.w, ART.h, 1.5); c.stroke();
}
function artPanel(c) { // the renter's picture, once it is here
  if (ART.pic) { c.save(); box(c, ART.x, ART.y, ART.w, ART.h, 1.5); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(ART.pic, ART.x, ART.y, ART.w, ART.h); c.restore(); return; }
  const g = c.createLinearGradient(ART.x, ART.y, ART.x + ART.w, ART.y + ART.h); g.addColorStop(0, '#0f3d5e'); g.addColorStop(1, '#1b7f95'); c.fillStyle = g; box(c, ART.x, ART.y, ART.w, ART.h, 1.5); c.fill();
  c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 23px Figtree, system-ui, sans-serif'; c.fillText('Rent Me', 0, -63);
}
function surfboards(c, S) {
  for (const [x, r, a, b] of [[-13, -.1, '#ff7a45', '#fff3dc'], [12, .09, '#1fa7a0', '#ffd35c']]) {
    c.save(); c.translate(x, 0); c.rotate(r); c.fillStyle = b; c.beginPath(); c.moveTo(0, -88); c.bezierCurveTo(15, -62, 13, -16, 6, 3); c.lineTo(-6, 3); c.bezierCurveTo(-13, -16, -15, -62, 0, -88); c.fill();
    c.save(); c.clip(); c.fillStyle = a; c.fillRect(-20, -62, 40, 12); c.fillRect(-20, -46, 40, 4); c.fillRect(-20, -12, 40, 20); c.restore();
    c.strokeStyle = 'rgba(60,30,10,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -84); c.lineTo(0, 0); c.stroke(); c.restore();
  }
}
function dive(c, S) {
  c.fillStyle = '#d9d4c8'; c.fillRect(-15, -82, 3, 84);
  const f = Math.sin(S.now * .005) * 3; c.fillStyle = '#d8322c'; c.beginPath(); c.moveTo(-12, -82); c.quadraticCurveTo(8, -86 + f, 28, -80 + f); c.lineTo(28, -55 + f); c.quadraticCurveTo(8, -60 + f, -12, -56); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(-9, -79); c.lineTo(25, -58 + f); c.stroke();
  c.fillStyle = '#f2b632'; box(c, 4, -38, 16, 40, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(7, -33, 3, 28); c.fillStyle = '#4b4f58'; c.fillRect(9, -44, 6, 7); c.fillRect(4, -22, 16, 4);
  c.fillStyle = '#23303d'; box(c, -34, -10, 24, 12, 5); c.fill(); c.fillStyle = '#8fd6ea'; box(c, -31, -8, 18, 7, 3); c.fill();
}
function radio(c, S) {
  const beat = S.music ? Math.abs(Math.sin(S.now * .0072)) : 0;
  c.strokeStyle = '#c9ccd0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(18, -30); c.lineTo(32, -56); c.stroke();
  c.strokeStyle = '#7a2f26'; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -32); c.quadraticCurveTo(0, -46, 18, -32); c.stroke();
  c.fillStyle = '#d9503f'; box(c, -29, -33, 58, 35, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-27, -5, 54, 5);
  c.fillStyle = '#f8ead0'; box(c, -25, -29, 27, 27, 4); c.fill(); c.fillStyle = '#4a2b22'; c.beginPath(); c.arc(-11.5, -15.5, 9.5 + beat, 0, 7); c.fill(); c.fillStyle = '#84604f'; c.beginPath(); c.arc(-11.5, -15.5, 3.5 + beat, 0, 7); c.fill();
  c.fillStyle = S.music ? '#ffe28a' : '#8d7f69'; box(c, 6, -28, 19, 9, 2); c.fill(); c.fillStyle = '#b9322c'; c.fillRect(S.zonteK > .5 ? 19 : 11, -27, 1.6, 7);
  c.fillStyle = '#f8ead0'; for (const x of [11, 20]) { c.beginPath(); c.arc(x, -10, 3.6, 0, 7); c.fill(); }
  if (S.music) for (let i = 0; i < 3; i++) { const q = (S.now * .00035 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#7a2f26'; c.lineWidth = 2.5; c.font = '700 20px Figtree, sans-serif'; c.textAlign = 'center'; const x = -4 + i * 9 + Math.sin(q * 6 + i) * 8, y = -40 - q * 44; c.strokeText('♪♫♪'[i], x, y); c.fillText('♪♫♪'[i], x, y); c.globalAlpha = 1; }
}

// Scenery that changes with the beach: just palms at each end, to keep the sand clear.
export const PALMS = [[8, LINE - 6, 1.25], [46, LINE + 4, 1.7], [1792, LINE - 6, 1.35], [1752, LINE + 4, 1.6]]; // x, y, size
export const crown = ([x, y, s], zonteK) => [x + (zonteK > .5 ? 12 : 0) * s, y - 104 * s]; // where the leaves start
// Everything upright that stands still, with its foot, for its shadow. look: changes when its outline does.
const STILL = { now: 0, music: false, storm: 0 };
export function standing(S) {
  const z = S.zonteK > .5, turn = Math.abs(Math.cos(S.spin)); return [...PALMS.map(([x, y, s], i) => ({ id: `palm${i}`, x, y, s, look: z ? 'z' : 'm', draw: c => palm(c, { ...S, ...STILL }, 0, 0, 1, '#000', z, 0) })), ...PROPS.filter(p => stands(p, S)).map(p => ({ id: p.id, x: p.x, y: p.y, s: p.s, look: p.id === 'sign' ? turn.toFixed(1) : '', draw: c => p.draw(c, { ...S, ...STILL }) }))];
}
export function drawPlanting(c, S, over) {
  for (const b of S.views) {
    if (b.a < .01) continue; c.save(); c.globalAlpha = b.a; const z = b.id === 'zonte', green = z ? '#2f8f3c' : '#3f8a4a';
    for (const p of PALMS) palm(c, S, p[0], p[1], p[2], green, z, p.shake || 0); if (over) PALMS.forEach(([x, y, s], i) => over({ id: `palm${i}`, x, y, s })); c.restore();
  }
}
function palm(c, S, x, y, s, green, coco, shake) {
  c.save(); c.translate(x, y); c.scale(s, s); const sw = Math.sin(S.now * .0009 + x) * 3 + Math.sin(S.now * .032) * 6 * shake * shake + gust(S, x);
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
  c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, night * 1.5); c.translate(a.x, a.y); c.scale(a.s, a.s); artPanel(c); c.restore(); // the box is lit from inside
  if (S.storm > .4) { const g = at('guard'); c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, night * 1.2); c.translate(g.x, g.y); c.scale(g.s, g.s); board(c); c.restore(); }
  if (!S.bar.day) { // the moon on the rail glows, so it can be read in the dark
    const x = s.x + (-44 + 88 * S.bar.f) * s.s, y = s.y - 25 * s.s; glow(x, y, 15, .5 * night, '190,210,255');
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = night; c.fillStyle = '#f4f1e2'; c.beginPath(); c.arc(x, y, 4.6, -1.9, 1.9 + .6); c.arc(x - 2.6, y - .6, 4.2, 1.5, -1.3, true); c.fill(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
  }
  { const F = FACE[facing(S)], k = Math.max(.03, Math.abs(Math.cos(S.spin))); glow(s.x, s.y - 54, 125, .2 * night, '255,214,160'); // washed by hidden lights, so the name reads after dark
    c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, night * 1.4); c.translate(s.x, s.y); c.scale(s.s * k, s.s); const g = c.createLinearGradient(0, -97, 0, -39); g.addColorStop(0, F === FACE.mamsha ? '#cfc3ac' : '#353338'); g.addColorStop(1, F === FACE.mamsha ? '#fff3dc' : '#6a5f58'); c.fillStyle = g; box(c, -85, -97, 170, 58, 2); c.fill(); letters(c, F); c.restore(); } glow(a.x, a.y - 51, 100, .22 * night, '190,225,255'); if (S.music) glow(r.x + 13, r.y - 20, 36, .5 * night);
  c.restore();
}

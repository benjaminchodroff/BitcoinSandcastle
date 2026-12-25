// Paints a dive: the sea from reef.js, and in it the gear, the animals, the diver and the light.
import { FINDS } from '../comb/finds.js';
import { clamp } from '../scene/palette.js';
import { GEAR, AIM, WARN } from './rules.js';
import { gear, liftbag } from './gear.js';
import { draw as drawCut } from './cut.js';
import { draw as drawSquid, arms } from './squid.js';
import { dark, gloom, haze } from './reef.js';
import { diver } from './diver.js';
const HIDDEN = { stonefish: .82, scorpionfish: .86 }; // they look like the stones they lie on
export function paint(D, S, dt) {
  const { c, k, cam } = D, w = D.cv.width, h = D.cv.height, j = D.shake > 0 ? Math.sin(S.now * .09) * D.shake * 7 : 0, V = { x0: cam.x - w / k / 2 + j, y0: cam.y - h / k / 2 + j * .6 }; V.x1 = V.x0 + w / k; V.y1 = V.y0 + h / k; const T = S.now, inside = (o, m) => o.x > V.x0 - m && o.x < V.x1 + m && o.y > V.y0 - m && o.y < V.y1 + m, R = D.reef;
  c.setTransform(k, 0, 0, k, -V.x0 * k, -V.y0 * k); R.water(c, V, T); const big = D.wild.filter(o => FINDS[o.kind].size > 4), rest = D.wild.filter(o => !big.includes(o));
  const put = o => { const f = FINDS[o.kind], z = f.size || 1; if (!inside(o, 24 * z + 30)) return; c.save(); c.translate(o.x, o.y); c.scale((o.dir || 1) * z, z); c.globalAlpha = HIDDEN[o.kind] || 1; f.draw(c, T * (o.fast || 1)); c.restore(); };
  big.forEach(put); R.wreck(c, V); R.fish(c, V, T, dt, D);
  for (const o of D.mates.all.values()) { c.save(); c.globalAlpha = .55 * o.show; for (const b of o.bags) if (inside(b, 60)) liftbag(c, b.x, b.y, .7, T); if (inside(o, 60)) { c.translate(o.x, o.y); c.scale(.72, .72); c.translate(-o.x, -o.y); diver(c, o, T); } c.restore(); } // others, farther away
  R.ground(c, V, T); rest.forEach(put); D.hazards.forEach(put);
  for (const o of D.gear) if (!o.gone && inside(o, 130)) { c.save(); c.translate(o.x, o.y + 4); gear(c, o.kind, T, o.turn, 'back'); if (o.trapped) { c.save(); c.translate(0, -32); c.rotate(Math.sin(T * .011 + o.turn) * .14); const z = Math.min(1.7, FINDS[o.animal].size); c.scale(z, z); FINDS[o.animal].draw(c, T * 1.8); c.restore(); } gear(c, o.kind, T, o.turn, 'front'); c.restore(); }
  for (const o of D.loot) if (inside(o, 30)) { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.scale(1.25, 1.25); FINDS[o.kind].draw(c, 0); c.restore(); const a = .5 + .5 * Math.sin(T * .006); c.fillStyle = `rgba(255,250,210,${a})`; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 2 : 11 * a; c.lineTo(o.x + 12 + Math.cos(i * .785) * r, o.y - 15 + Math.sin(i * .785) * r); } c.fill(); }
  D.away.forEach(put); for (const o of D.rising) if (inside(o, 200)) { c.save(); c.translate(o.x, o.y + 4); gear(c, o.kind, T, o.turn); c.restore(); liftbag(c, o.x, o.y - 58, o.full, T); }
  const q = D.squid; if (q && inside(q, 330)) drawSquid(c, q, D, T); diver(c, D, T); if (q?.mood === 'hold') arms(c, q, D, T); if (D.tangled > 0) { c.strokeStyle = 'rgba(200,226,214,.9)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 5; i++) c.ellipse(D.x, D.y, 34, 12, i * .66 + Math.sin(T * .01) * .1, 0, 6.3); c.stroke(); }
  if (D.ink) for (let i = 0; i < 14; i++) { const a = D.ink.age, z = i * 2.4; c.fillStyle = `rgba(16,12,26,${.62 * (1 - a)})`; c.beginPath(); c.arc(D.ink.x + Math.cos(z) * (20 + i * 5) * (1 + a * 1.6), D.ink.y + Math.sin(z) * (14 + i * 4) * (1 + a * 1.6), 30 + a * 46, 0, 7); c.fill(); }
  R.surface(c, V, T, S); haze(c, V, D.beach, D.level, D); dark(c, V, S, D, D.beach);
  c.lineWidth = 1.2; for (const b of D.bubbles) if (inside(b, 10)) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.fillStyle = 'rgba(210,240,250,.22)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); c.stroke(); }
  const g = gloom(D.beach, D.y, S.L.night); for (let i = 0; i < 46; i++) { const x = V.x0 + ((i * 137.5 + T * .004 * (1 + i % 3) - V.x0 * .9) % (V.x1 - V.x0) + (V.x1 - V.x0)) % (V.x1 - V.x0), y = V.y0 + ((i * 71.3 + Math.sin(T * .0005 + i) * 12 - V.y0 * .9) % (V.y1 - V.y0) + (V.y1 - V.y0)) % (V.y1 - V.y0), glow = g > .5 && Math.hypot(x - D.x, y - D.y) < 130; if (y < 6) continue; c.fillStyle = glow ? 'rgba(110,255,226,.85)' : 'rgba(255,255,255,.24)'; c.beginPath(); c.arc(x, y, glow ? 1.8 : 1.1, 0, 7); c.fill(); } // specks in the water, that glow when stirred in the dark
  if (q && (q.mood === 'watch' || q.mood === 'hunt') && inside(q, 60)) { const x = q.x + Math.cos(q.a) * 15, y = q.y + Math.sin(q.a) * 15, l = c.createRadialGradient(x, y, 1, x, y, 34); l.addColorStop(0, 'rgba(255,205,60,.85)'); l.addColorStop(1, 'rgba(255,180,40,0)'); c.fillStyle = l; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); } // its eye shines in the dark
  for (const f of D.fx) { c.save(); c.translate(f.x, f.y - f.age * 54); c.scale(1.2 + f.age, 1.2 + f.age); c.globalAlpha = clamp((1 - f.age) * 2); FINDS[f.kind].draw(c, 0); c.restore(); }
  if (!D.cutting && !D.over) for (const o of D.gear) if (!o.gone && inside(o, 40) && Math.hypot(o.x - D.x, o.y - D.y) < 330) { c.strokeStyle = `rgba(255,255,255,${.4 + .3 * Math.sin(T * .006)})`; c.lineWidth = 2.4; c.beginPath(); c.arc(o.x, o.y - 32, 66, 0, 7); c.stroke(); if (o.done >= GEAR[o.kind].cuts) liftbag(c, o.x, o.y - 70, 0, T); }
  if (D.aim) { const o = D.aim.o, z = 26 + (FINDS[o.what].size || 1) * 12, p = clamp(D.aim.t / AIM), s = z * (1.25 - p * .25), b = s * .34; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(o.x + x * s, o.y + y * (s * .72 - b)); c.lineTo(o.x + x * s, o.y + y * s * .72); c.lineTo(o.x + x * (s - b), o.y + y * s * .72); } c.stroke(); c.strokeStyle = '#f7931a'; c.lineWidth = 4; c.beginPath(); c.moveTo(o.x - s * .6, o.y + s * .72 + 10); c.lineTo(o.x - s * .6 + s * 1.2 * p, o.y + s * .72 + 10); c.stroke(); }
  c.setTransform(1, 0, 0, 1, 0, 0); if (D.cutting) drawCut(c, D.cutting, w, h, T, D.beach === 'zonte' ? '#2c6f82' : '#4fa3ad');
  if (D.hurt > 0) { const r = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .6); r.addColorStop(0, 'rgba(200,30,30,0)'); r.addColorStop(1, `rgba(200,30,30,${D.hurt * .55})`); c.fillStyle = r; c.fillRect(0, 0, w, h); } if (D.flash > 0) { c.fillStyle = `rgba(255,255,255,${D.flash * .8})`; c.fillRect(0, 0, w, h); }
  const s = `${Math.ceil(D.air * 100)}%`; if (s !== D.shown) { D.shown = s; D.$('#air span').textContent = `Air ${s}`; D.$('#air i').style.width = s; D.$('#air').classList.toggle('low', D.air <= WARN[0]); } const m = String(D.score); if (m !== D.shownScore) D.$('#depth b').textContent = D.shownScore = m;
}

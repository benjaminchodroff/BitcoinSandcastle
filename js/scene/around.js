// The beach from one castle when you turn around: the sea ahead, the shore running off to each side, and a sand cliff behind an endless beach.
// Everything on the ground is placed by its distance, and the player walks in a circle around the castle. A line that runs along the beach shows as a
// straight line through one point on the horizon. From behind, the sea is on the player's side: it comes in from the bottom of the picture, towards the castle.
import { HZ, W } from './layout.js';
import { css, mix, clamp, smooth } from './palette.js';
import { drawSky, drawFar, DEGREE } from './sky.js';
import { drawGlitter } from './sea.js';
import { grainOf } from './sand.js';
import { acrossHorizon } from './horizon.js';
const R = Math.PI / 180, F = DEGREE / R, turnBy = a => ((a + 180) % 360 + 360) % 360 - 180, BACK = 40, TALL = 2.15; // BACK: how far down the picture the cliff's foot is, seen straight on. TALL: its height, against the eye's
let veil;
const wob = (l, k) => Math.sin(l * 1.7 + k) * .5 + Math.sin(l * 4.1 + k * 2.3) * .3 + Math.sin(l * 9.7 + k) * .2;
// angle: how far the castle has been turned, in radians. The sea has moved that far to the right.
export function drawAround(c, S0, life, angle) {
  const deg = angle / R, cos = Math.cos(angle), sin = Math.sin(angle), S = { ...S0, views: S0.views.map(v => ({ ...v, loc: { ...v.loc, faces: v.loc.faces - deg }, sun: { ...v.sun, rel: turnBy(v.sun.rel + deg) }, moon: { ...v.moon, rel: turnBy(v.moon.rel + deg) } })) }, { vw } = S, mid = vw / 2, B = S.base, [hx, hy] = S.heart, Yc = Math.max(30, hy - HZ), m0 = Yc / Math.max(4, S.shore - HZ); // Yc: how far below the horizon the castle stands. m0: from the player to the shore, straight on, against the way to the castle
  const sea = x => cos + (x - mid) / F * sin; // above 0: this way lies the sea. Below: the land
  const away = k => m0 / k - 1 + sea(hx); // a line along the beach. k: 1 is the water's edge, less is further out, more is further up the sand. Below 0, that line is behind the player
  const xs = []; for (let x = -8; x <= vw + 8; x += 8) xs.push(x); const along = (x, m) => { const q = sea(x) || 1e-6; return m / m0 * ((x - mid) / F * cos - sin) / Math.abs(q); };
  const line = (k, bump) => { const m = away(k) || 1e-6; return xs.map(x => { const y = Math.min(900, Math.max(0, Yc * sea(x) / m)); return [x, HZ + y + (bump && y > 0 && y < 900 ? bump(along(x, m), y) : 0)]; }); };
  const water = (k, bump, col) => fill(away(k) > 0 ? xs.map(x => [x, HZ]) : xs.map(x => [x, 1100]), line(k, bump), col), thick = (k1, k2) => { let d = 0; for (const x of [0, mid, vw]) { const [p, q] = [k1, k2].map(k => clamp(Yc * sea(x) / (away(k) || 1e-6), 0, 420)); d = Math.max(d, Math.abs(p - q)); } return d; }, strip = (k1, k2, b1, b2, col) => { const f = Math.min(1, 26 / (thick(k1, k2) || 1)) / 2, m = (k1 + k2) / 2, h = k2 - k1; k1 = m - h * f; k2 = m + h * f; if (away(k1) > 0 === away(k2) > 0) fill(line(k1, b1), line(k2, b2), col); }; // all the sea beyond a line, and what lies between two, which never gets too thick close to the player
  const fill = (a, b, col) => { c.fillStyle = col; c.beginPath(); a.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); for (let i = b.length - 1; i >= 0; i--) c.lineTo(...b[i]); c.fill(); };
  drawSky(c, S); const seaward = Math.abs(sin) < 1e-3 ? (cos > 0 ? [0, vw] : [0, 0]) : sin > 0 ? [clamp(mid - cos / sin * F, 0, vw), vw] : [0, clamp(mid - cos / sin * F, 0, vw)];
  if (seaward[1] > seaward[0]) { // the far coast, fading out where the shore meets the horizon
    veil ||= document.createElement('canvas'); if (veil.width !== c.canvas.width || veil.height !== c.canvas.height) { veil.width = c.canvas.width; veil.height = c.canvas.height; } const v = veil.getContext('2d'), [a, b] = seaward; v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, veil.width, veil.height); v.setTransform(c.getTransform());
    v.save(); v.beginPath(); v.rect(0, 0, vw, HZ + 1); v.clip(); drawFar(v, { ...S, pan: turnBy(deg) * DEGREE }); v.restore(); const g = v.createLinearGradient(sin > 0 ? a - 60 : b + 60, 0, sin > 0 ? a + 170 : b - 170, 0), edge = a > 0 || b < vw; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); v.globalCompositeOperation = 'destination-in'; v.fillStyle = edge ? g : '#000'; v.fillRect(-10, -300, vw + 20, 900); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(veil, 0, 0); c.restore();
  }
  const cam = S.cam - turnBy(deg) * DEGREE, L = { ...S, cam, limit: x => away(.7) > 0 ? HZ + Yc * sea(x) / away(.7) : HZ + (sea(x) > 0 ? 200 : 0) }; c.save(); c.translate(-cam, 0); life.draw(c, L, 'sky'); c.restore();
  // the sand, darker where it is wet
  c.fillStyle = css(B[S.plain]); c.fillRect(0, HZ, vw, 600); const wash = .035 * Math.sin(S.now / 4500 * Math.PI * 2), rim = (l, y) => Math.min(y, 160) * .05 * wob(l, 1);
  for (let i = 1; i <= 12; i++) water(1.5 - i * .025, rim, css(mix(B[S.plain], B.wet, i / 12)));
  c.save(); c.beginPath(); c.rect(0, HZ, vw, 600); c.clip(); for (const b of S.views) if (b.a > .01) { c.globalAlpha = b.a; c.fillStyle = c.createPattern(grainOf(b.id), 'repeat'); c.translate(-deg * 6, 0); c.fillRect(deg * 6, HZ + 8, vw, 600); c.translate(deg * 6, 0); } c.restore();
  // the sea, in bands from the horizon to the shore, then its waves
  const tone = k => k < .32 ? mix(mix(B.deep, B.sea, .18), B.deep, k / .32) : k < .5 ? mix(B.deep, B.sea, (k - .32) / .18) : k < .82 ? mix(B.sea, mix(B.sea, B.shallow, .75), (k - .5) / .32) : mix(mix(B.sea, B.shallow, .75), B.shallow, (k - .82) / .18);
  for (let i = 39; i >= 0; i--) water(i === 39 ? 1 + wash : (i + 1) / 40, i === 39 ? rim : null, css(tone((i + 1) / 40 - .015)));
  for (let i = 0; i < 6; i++) {
    const p = ((S.now / 27000 + i / 6) % 1 + 1) % 1, k = .3 + .7 * p ** .92, vis = smooth(p * 6) * smooth((1 - p) * 9), brk = smooth((p - .5) / .16), h = .02 + .09 * smooth(p / .7) * (1 - smooth((p - .72) / .25)), Y = y => Math.min(y, 160), b = (l, y) => Y(y) * .035 * wob(l * .8, i * 2.1);
    c.globalAlpha = vis; strip(k, k + h, b, b, css(mix(B.sea, B.deep, .45), .5)); strip(k - h * .16, k + h * .22, b, b, css(mix(B.shallow, [255, 255, 255], .5), .7)); if (brk > 0) { c.globalAlpha = vis * brk; strip(k - .015, k + .03 + h * .5, (l, y) => b(l, y) + Y(y) * .018 * wob(l * 5, S.now * .003 + i), (l, y) => b(l, y) + Y(y) * .03 * wob(l * 6, S.now * .002 - i), '#ffffff'); }
  } c.globalAlpha = 1; strip(.985 + wash, 1.01 + wash, rim, rim, 'rgba(255,255,255,.85)');
  if (seaward[1] > seaward[0]) acrossHorizon(c, S, q => { q.save(); q.translate(-cam, 0); life.draw(q, L, 'sea'); q.restore(); });
  cliff(c, S, xs, sea, x => ((x - mid) / F * cos - sin) / Math.abs(sea(x) || 1e-6), Yc / (Math.max(1.6, Yc / BACK - 1) - sea(hx)));
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, HZ, vw, 600); c.restore();
  if (seaward[1] > seaward[0]) { c.save(); c.beginPath(); xs.forEach((x, i) => c[i ? 'lineTo' : 'moveTo'](x, away(1) > 0 ? HZ : 1100)); for (const [x, y] of line(1).reverse()) c.lineTo(x, y); c.clip(); drawGlitter(c, S); c.restore(); }
}
// Mamsha has a low cliff of pale sand behind the beach, El Zonte a dark one with green on top.
const KINDS = { mamsha: { face: [226, 196, 146], low: [196, 160, 112], band: [178, 140, 96], top: [238, 214, 170], green: null }, zonte: { face: [122, 98, 78], low: [88, 70, 58], band: [70, 55, 47], top: [96, 120, 66], green: [62, 122, 62] } };
function cliff(c, S, xs, sea, along, BACK) {
  const pts = xs.map(x => ({ x, q: -sea(x), l: along(x) })).filter(p => p.q > .004); if (pts.length < 2) return; const lit = v => css(v.map((a, i) => a * S.L.amb[i] / 255)), foot = p => HZ + BACK * p.q * (1 + .05 * wob(p.l * 1.3, 2)), head = p => { const h = TALL * (1 + .1 * wob(p.l * 1.1, 5) + .04 * wob(p.l * 5, 1)); return HZ - BACK * p.q * (h - 1); };
  const shape = (a, b, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, a(p))); for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i].x, b(pts[i])); c.fill(); }, at = (p, k) => foot(p) + (head(p) - foot(p)) * k;
  for (const v of S.views) { // above the horizon the evening tint is not laid on afterwards, so the cliff brings its own; below, it is taken off again
    if (v.a < .01) continue; const K = KINDS[v.id]; c.save(); c.globalAlpha = v.a;
    for (const [clip, ink] of [[[0, 0, S.vw, HZ], lit], [[0, HZ, S.vw, 600], css]]) {
      c.save(); c.beginPath(); c.rect(...clip); c.clip(); shape(p => foot(p) + BACK * p.q * .16, p => at(p, .1), ink(mix(K.low, K.face, .3))); shape(foot, head, ink(K.face)); shape(foot, p => at(p, .3 + .06 * wob(p.l * 3, 4)), ink(K.low));
      for (const [k, w] of [[.46, .035], [.62, .05], [.78, .025]]) { c.globalAlpha = v.a * .55; shape(p => at(p, k + .02 * wob(p.l * 2, k * 20)), p => at(p, k + w + .02 * wob(p.l * 2, k * 20)), ink(K.band)); } c.globalAlpha = v.a * .28;
      let was = null; for (const p of pts) { const n = Math.floor(p.l * 9); if (n !== was && was !== null && p.q > .15) { const r = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1, w = 3 + 9 * r * p.q; c.fillStyle = ink(r > .5 ? K.band : K.top); c.beginPath(); c.moveTo(p.x - w * .3, at(p, .97)); c.lineTo(p.x + w * .4, at(p, .97)); c.lineTo(p.x + w, at(p, .06)); c.lineTo(p.x - w * .7, at(p, .02)); c.fill(); } was = n; } // gullies
      c.globalAlpha = v.a; shape(p => at(p, .93), head, ink(K.top)); if (K.green) for (const p of pts) { const r = Math.abs(Math.sin(Math.floor(p.l * 14) * 78.233) * 43758.5453) % 1; c.fillStyle = ink(mix(K.green, K.top, r)); c.beginPath(); c.ellipse(p.x, head(p), 7, (3 + 8 * r) * clamp(p.q, .1, 1), 0, 0, 7); c.fill(); } c.restore();
    } c.restore();
  }
}

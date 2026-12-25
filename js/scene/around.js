// The beach from one castle when you turn around: the sea ahead, the shore running off to each side, and a sand cliff behind an endless beach.
// Everything on the ground is placed by its distance. A line that runs along the beach shows as a straight line through one point on the horizon.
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
  const deg = angle / R, cos = Math.cos(angle), sin = Math.sin(angle), S = { ...S0, views: S0.views.map(v => ({ ...v, loc: { ...v.loc, faces: v.loc.faces - deg }, sun: { ...v.sun, rel: turnBy(v.sun.rel + deg) }, moon: { ...v.moon, rel: turnBy(v.moon.rel + deg) } })) }, { vw } = S, mid = vw / 2, B = S.base, depth = S.shore - HZ;
  const sea = x => cos + (x - mid) / F * sin; // above 0: this way lies the sea. Below: the land
  const along = x => { const u = (x - mid) / F, q = sea(x) || 1e-6; return (u * cos - sin) / Math.abs(q); }; // how far along the beach a point of the shoreline is, in distances to it
  const xs = []; for (let x = -8; x <= vw + 8; x += 8) xs.push(x); const line = (k, bump = () => 0) => xs.map(x => { const y = depth * sea(x) * k; return [x, HZ + Math.max(0, y) + (y > 0 ? bump(x, y) : 0)]; });
  const fill = (a, b, col) => { c.fillStyle = col; c.beginPath(); a.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); for (let i = b.length - 1; i >= 0; i--) c.lineTo(...b[i]); c.fill(); }, flat = xs.map(x => [x, HZ]);
  drawSky(c, S); const seaward = Math.abs(sin) < 1e-3 ? (cos > 0 ? [0, vw] : [0, 0]) : sin > 0 ? [clamp(mid - cos / sin * F, 0, vw), vw] : [0, clamp(mid - cos / sin * F, 0, vw)];
  if (seaward[1] > seaward[0]) { // the far coast, fading out where the shore meets the horizon
    veil ||= document.createElement('canvas'); if (veil.width !== c.canvas.width || veil.height !== c.canvas.height) { veil.width = c.canvas.width; veil.height = c.canvas.height; } const v = veil.getContext('2d'), [a, b] = seaward; v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.clearRect(0, 0, veil.width, veil.height); v.setTransform(c.getTransform());
    v.save(); v.beginPath(); v.rect(0, 0, vw, HZ + 1); v.clip(); drawFar(v, { ...S, pan: turnBy(deg) * DEGREE }); v.restore(); const g = v.createLinearGradient(sin > 0 ? a - 60 : b + 60, 0, sin > 0 ? a + 170 : b - 170, 0), edge = a > 0 || b < vw; g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); v.globalCompositeOperation = 'destination-in'; v.fillStyle = edge ? g : '#000'; v.fillRect(-10, -300, vw + 20, 900); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(veil, 0, 0); c.restore();
  }
  const cam = S.cam - turnBy(deg) * DEGREE, L = { ...S, cam, limit: x => HZ + depth * sea(x) * .7 }; c.save(); c.translate(-cam, 0); life.draw(c, L, 'sky'); c.restore();
  // the sand, darker where it is wet
  c.fillStyle = css(B[S.plain]); c.fillRect(0, HZ, vw, 600); const wash = .035 * Math.sin(S.now / 4500 * Math.PI * 2), rim = (x, y) => y * .05 * wob(along(x), 1);
  for (const [k, col] of [[1.42, mix(B[S.plain], B.wet, .3)], [1.32, mix(B[S.plain], B.wet, .6)], [1.2, B.wet]]) fill(flat, line(k, rim), css(col));
  c.save(); c.beginPath(); c.rect(0, HZ, vw, 600); c.clip(); for (const b of S.views) if (b.a > .01) { c.globalAlpha = b.a; c.fillStyle = c.createPattern(grainOf(b.id), 'repeat'); c.translate(-deg * 6, 0); c.fillRect(deg * 6, HZ + 8, vw, 600); c.translate(deg * 6, 0); } c.restore();
  // the sea, in bands from the horizon to the shore, then its waves
  if (seaward[1] > seaward[0]) {
    const tone = k => k < .32 ? mix(mix(B.deep, B.sea, .18), B.deep, k / .32) : k < .5 ? mix(B.deep, B.sea, (k - .32) / .18) : k < .82 ? mix(B.sea, mix(B.sea, B.shallow, .75), (k - .5) / .32) : mix(mix(B.sea, B.shallow, .75), B.shallow, (k - .82) / .18);
    for (let i = 13; i >= 0; i--) { const k = (i + 1) / 14; fill(flat, line(i === 13 ? 1 + wash : k, i === 13 ? rim : undefined), css(tone(k - .04))); }
    for (let i = 0; i < 6; i++) { const p = ((S.now / 27000 + i / 6) % 1 + 1) % 1, k = .3 + .7 * p ** .92, vis = smooth(p * 6) * smooth((1 - p) * 9), brk = smooth((p - .5) / .16), h = .02 + .09 * smooth(p / .7) * (1 - smooth((p - .72) / .25)), b = (x, y) => y * .035 * wob(along(x) * .8, i * 2.1);
      c.globalAlpha = vis; fill(line(k, b), line(k + h, b), css(mix(B.sea, B.deep, .45), .5)); fill(line(k - h * .16, b), line(k + h * .22, b), css(mix(B.shallow, [255, 255, 255], .5), .7)); if (brk > 0) { c.globalAlpha = vis * brk; fill(line(k - .015, (x, y) => b(x, y) + y * .018 * wob(along(x) * 5, S.now * .003 + i)), line(k + .03 + h * .5, (x, y) => b(x, y) + y * .03 * wob(along(x) * 6, S.now * .002 - i)), '#ffffff'); } } c.globalAlpha = 1;
    fill(line(.985 + wash, rim), line(1.01 + wash, rim), 'rgba(255,255,255,.85)');
    acrossHorizon(c, S, q => { q.save(); q.translate(-cam, 0); life.draw(q, L, 'sea'); q.restore(); });
  }
  cliff(c, S, xs, sea, along);
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(S.L.amb); c.fillRect(0, HZ, vw, 600); c.restore();
  if (seaward[1] > seaward[0]) { c.save(); c.beginPath(); flat.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); for (const [x, y] of line(1).reverse()) c.lineTo(x, y); c.clip(); drawGlitter(c, S); c.restore(); }
}
// Mamsha has a low cliff of pale sand behind the beach, El Zonte a dark one with green on top.
const KINDS = { mamsha: { face: [226, 196, 146], low: [196, 160, 112], band: [178, 140, 96], top: [238, 214, 170], green: null }, zonte: { face: [122, 98, 78], low: [88, 70, 58], band: [70, 55, 47], top: [96, 120, 66], green: [62, 122, 62] } };
function cliff(c, S, xs, sea, along) {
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

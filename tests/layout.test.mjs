import test from 'node:test'; import assert from 'node:assert/strict';
import { PLOTS, inDiamond, W } from '../js/scene/layout.js'; import { PROPS } from '../js/scene/props.js';
test('no sign or gear covers a plot', () => {
  for (const p of PROPS) for (let x = p.x + p.hit[0]; x <= p.x + p.hit[0] + p.hit[2]; x += 2) for (let y = p.y + p.hit[1]; y <= p.y + p.hit[1] + p.hit[3]; y += 2)
    for (const q of PLOTS) assert.ok(!inDiamond(q, x, y), `${p.id} covers ${q.zone} plot ${q.n}`);
});
test('plots do not overlap each other', () => {
  for (const a of PLOTS) for (const b of PLOTS) if (a !== b && a.zone === b.zone) assert.ok(Math.abs(a.x - b.x) / ((a.w + b.w) / 2) + Math.abs(a.y - b.y) / ((a.h + b.h) / 2) >= 1, `${a.zone} ${a.n} and ${b.n}`);
  for (const zone of ['wet', 'semi', 'path']) for (const p of PLOTS.filter(p => p.zone === zone)) assert.ok(p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= W);
});
test('every plot can be scrolled fully into view, clear of the edges', () => { for (const p of PLOTS) assert.ok(p.x - p.w / 2 >= 85 && p.x + p.w / 2 <= W - 85, `${p.zone} ${p.n}`); });
test('the kite stays on a string of one length, in the sky, and the kid stands clear of the plots', async () => {
  const { kiteAt, KID, STRING } = await import('../js/life/kite.js');
  for (let t = 0; t < 6e5; t += 250) { const k = kiteAt(t); assert.ok(Math.abs(Math.hypot(k.x - k.hx, k.y - k.hy) - STRING) < .01); assert.ok(k.y > 15 && k.y < 95, k.y); }
  for (let x = KID.x - 8; x <= KID.x + 8; x += 2) for (let y = KID.y - 40; y <= KID.y; y += 2) for (const q of PLOTS) assert.ok(!inDiamond(q, x, y), `${q.zone} ${q.n}`);
});
test('the Path lies between the Beach and the Villas, and touches neither', () => { const of = z => PLOTS.filter(p => p.zone === z), low = Math.min(...of('path').map(p => p.y - p.h / 2)), high = Math.max(...of('path').map(p => p.y + p.h / 2)); for (const p of of('semi')) assert.ok(p.y + p.h / 2 < low, p.n); for (const p of of('powder')) assert.ok(p.y - p.h / 2 > high, p.n); assert.ok(of('path').length >= 12); });

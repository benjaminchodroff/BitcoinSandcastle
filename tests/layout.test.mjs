import test from 'node:test'; import assert from 'node:assert/strict';
import { PLOTS, inDiamond, W } from '../js/scene/layout.js'; import { PROPS } from '../js/scene/props.js';
test('no sign or gear covers a plot', () => {
  for (const p of PROPS) for (let x = p.x + p.hit[0]; x <= p.x + p.hit[0] + p.hit[2]; x += 2) for (let y = p.y + p.hit[1]; y <= p.y + p.hit[1] + p.hit[3]; y += 2)
    for (const q of PLOTS) assert.ok(!inDiamond(q, x, y), `${p.id} covers ${q.zone} plot ${q.n}`);
});
test('plots do not overlap each other', () => {
  for (const a of PLOTS) for (const b of PLOTS) if (a !== b && a.zone === b.zone) assert.ok(Math.abs(a.x - b.x) / ((a.w + b.w) / 2) + Math.abs(a.y - b.y) / ((a.h + b.h) / 2) >= 1, `${a.zone} ${a.n} and ${b.n}`);
  for (const zone of ['wet', 'semi']) for (const p of PLOTS.filter(p => p.zone === zone)) assert.ok(p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= W);
});

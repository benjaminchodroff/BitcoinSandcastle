import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/world.js';
const { mamsha, zonte } = W.BEACHES, near = (t, iso, min) => assert.ok(Math.abs(t - Date.parse(iso)) < min * 6e4, `${new Date(t).toISOString()} vs ${iso}`);
const D = Date.parse('2026-12-23T20:00Z'); // midnight in the UAE

test('sunrise and sunset', () => {
  near(W.nextSun(mamsha, D, 1), '2026-12-24T07:03+04:00', 3);
  near(W.nextSun(mamsha, D, -1), '2026-12-24T17:40+04:00', 3);
  near(W.nextSun(zonte, D + 12 * W.HOUR, 1), '2026-12-24T06:17-06:00', 3);
  near(W.nextSun(zonte, D + 12 * W.HOUR, -1), '2026-12-24T17:37-06:00', 3);
});
test('full moon on 24 December 2026', () => assert.ok(W.moon(mamsha, D).lit > .99));
test('Mamsha sunrise, Mamsha sunset and El Zonte sunset are on screen every day of the year', () => {
  for (let i = 0; i < 366; i++) {
    const t = D + i * W.DAY;
    for (const [loc, dir] of [[mamsha, 1], [mamsha, -1], [zonte, -1]]) {
      const e = W.nextSun(loc, t, dir);
      for (const m of [-15, 0, 15]) assert.equal(W.beachAt(e + m * 6e4), loc.id, new Date(e).toISOString() + m);
    }
  }
});
test('two spins a day', () => {
  let n = 0, b = W.beachAt(D);
  for (let t = D; t < D + 30 * W.DAY; t += 3e5) { const c = W.beachAt(t); if (c !== b) n++; b = c; }
  assert.equal(n, 60);
});
test('tides match published tables', () => {
  const near2 = (id, iso, h) => assert.ok(Math.abs(W.tideHeight(id, Date.parse(iso)) - h) < .08, `${iso} ${W.tideHeight(id, Date.parse(iso))} vs ${h}`);
  near2('mamsha', '2026-12-25T13:20+04:00', 1.93); near2('mamsha', '2026-12-25T20:42+04:00', -.14); near2('mamsha', '2026-07-16T08:45+04:00', -.08);
  near2('zonte', '2026-12-25T03:01-06:00', 2.34); near2('zonte', '2026-12-25T09:28-06:00', -.04); near2('zonte', '2025-12-19T01:56-06:00', 1.94);
});
test('the blended tide never jumps', () => {
  for (let t = D; t < D + 60 * W.DAY; t += 3e5) assert.ok(Math.abs(W.tide(t + 3e5) - W.tide(t)) < .05, new Date(t).toISOString());
});
test('the volcano smokes often and erupts about twice a day', async () => {
  const { volcano } = await import('../js/scene/volcano.js'); let smoke = 0, n = 0, eruptions = 0, was = 0;
  for (let t = D; t < D + 60 * W.DAY; t += 3e4) { const v = volcano(t); n++; if (v.smoke > .5) smoke++; if (v.fire > .5 && !was) eruptions++; was = v.fire > .5; }
  assert.ok(smoke / n > .35 && smoke / n < .65, smoke / n); assert.ok(eruptions / 60 > 1 && eruptions / 60 < 3, eruptions / 60);
});
test('the bar on the sign runs with the sun, then the moon, at both beaches', () => {
  for (const loc of [mamsha, zonte]) {
    const rise = W.nextSun(loc, D, 1), set = W.nextSun(loc, rise, -1), next = W.nextSun(loc, set, 1), at = t => W.dayBar(W.sun(loc, t)), ok = (t, day, f) => { const b = at(t); assert.equal(b.day, day); assert.ok(Math.abs(b.f - f) < .02, `${b.f} vs ${f}`); };
    ok(rise + 6e4, true, 0); ok((rise + set) / 2, true, .5); ok(set - 6e4, true, 1); ok(set + 6e4, false, 0); ok((set + next) / 2, false, .5); ok(next - 6e4, false, 1);
  }
});
test('the sun stands where it really is, seen from each beach', () => { const dir = (loc, day, up) => W.sun(loc, W.nextSun(loc, Date.parse(day), up)), is = (a, b) => assert.ok(Math.abs(a - b) < 2, `${a} ${b}`);
  is(dir(mamsha, '2026-12-24T00:00+04:00', 1).az, 115); is(dir(mamsha, '2026-12-24T00:00+04:00', -1).az, 245); is(dir(mamsha, '2026-06-21T00:00+04:00', -1).az, 296); is(dir(zonte, '2026-12-24T00:00-06:00', -1).az, 246); is(dir(zonte, '2026-06-21T00:00-06:00', -1).az, 294);
  assert.ok(Math.abs(dir(mamsha, '2026-12-24T00:00+04:00', 1).rel) > 90); assert.ok(dir(mamsha, '2026-06-21T00:00+04:00', -1).rel < 0); for (let d = 0; d < 365; d += 5) { const r = W.sun(zonte, W.nextSun(zonte, D + d * W.DAY, -1)).rel; assert.ok(r > 0 && r < 91, r); } }); // Mamsha: sunrise is behind you in winter, summer sunsets are over the sea to the left. El Zonte: every sunset is over the sea, to the right

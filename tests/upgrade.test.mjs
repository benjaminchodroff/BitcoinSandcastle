// Nobody may ever lose a castle to a new version.
// tests/saves holds real castles saved by every version released. Add one whenever the format changes. Never edit or delete any.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { Sand, FORMAT, N, TALL, GROUND } from '../js/build/sand.js';
const dir = new URL('./saves/', import.meta.url), zones = { villa: 'powder', beach: 'semi', surf: 'wet' }, files = readdirSync(dir).filter(f => f.endsWith('.txt')), read = f => readFileSync(new URL(f, dir), 'utf8');
const KNOWN = { 'v1-beach.txt': [92, '0246f7ce485e'], 'v1-villa.txt': [651, '32fe328fc311'], 'v2-villa.txt': [7726, '28ea9b2b8eb8'] }; // grains, and a fingerprint of the file
test('every sample is still here, unchanged', () => { for (const f in KNOWN) assert.equal(createHash('sha256').update(read(f)).digest('hex').slice(0, 12), KNOWN[f][1], f); assert.ok(files.some(f => f.startsWith('v' + FORMAT)), 'add a sample saved by the current format'); });
for (const f of files) test(`opens ${f}, with nothing missing, and it stands`, () => {
  const text = read(f), zone = zones[f.split('-')[1].split('.')[0]], s = Sand.load(text, zone), v1 = text[0] === '1'; assert.ok(KNOWN[f], 'list it in KNOWN'); assert.equal(s.count(), KNOWN[f][0] * (v1 ? 8 : 1)); // the first version had grains twice as big, so each became eight
  const again = Sand.load(s.save(), zone); assert.deepEqual(again.mat, s.mat); assert.deepEqual(again.coarse, s.coarse); const n = s.count(), h = s.height(); for (let i = 0; i < 100; i++) s.step(); assert.ok(s.count() > n * .97 && s.height() > h * .85, `${n} to ${s.count()}, ${h} to ${s.height()}`); });
test('colours and grain survive', () => { const s = Sand.load(read('v1-villa.txt'), 'powder'), seen = new Set(); for (let i = N * N * GROUND; i < N * N * TALL; i++) if (s.mat[i]) seen.add(s.mat[i] + (s.coarse[i] ? 'c' : 'f')); for (const k of ['1f', '3f', '4f', '2c']) assert.ok(seen.has(k), k); });
test('a castle from a newer version, or damaged, is refused rather than emptied', () => { for (const t of ['3pzz.5', '', null, '2p', '2p5.1', read('v2-villa.txt').slice(0, 200), '{"x":1}']) assert.throws(() => Sand.load(t, 'powder')); });

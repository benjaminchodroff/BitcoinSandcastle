// Opens the game in a real browser at phone size and checks what a player would do.
// npm run test:browser   (first time: npm install, then npx playwright install chromium)
// Screenshots are saved to tests/shots.
import { mkdir } from 'node:fs/promises'; import assert from 'node:assert/strict'; import { serve } from '../tools/serve.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const dir = new URL('./shots/', import.meta.url).pathname; await mkdir(dir, { recursive: true });
const port = 8123, server = await serve(port), browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !m.location().url.includes('cdn.jsdelivr.net') && errors.push(m.text()));
const go = async t => { await page.goto(`http://localhost:${port}/?t=${encodeURIComponent(t)}`); await page.waitForFunction(() => window.game?.S); await page.waitForTimeout(300); };
const G = f => page.evaluate(f), tap = async (x, y) => { const p = await page.evaluate(([x, y]) => { const s = innerHeight / 540; return [(x - game.cam) * s, y * s]; }, [x, y]); await page.touchscreen.tap(...p); await page.waitForTimeout(150); };
let failed = 0; const test = async (name, f) => { try { await f(); console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '\n    ', e.message); } };

await test('title', async () => { await go('2026-12-24T13:00+04:00'); assert.equal(await page.title(), 'Bitcoin Sandcastle'); });
await test('radio starts on the first tap and a tap on it turns it off', async () => {
  assert.equal(await G(() => game.radio.on), false); await tap(850, 200); assert.equal(await G(() => game.radio.on), true);
  await tap(1040, 430); assert.equal(await G(() => game.radio.on), false); await tap(850, 200); assert.equal(await G(() => game.radio.on), false);
  await tap(1040, 430); assert.equal(await G(() => game.radio.on), true); });
for (const [n, x, y, title] of [['sign', 850, 372, 'Mamsha'], ['surfboard', 625, 405, 'Surfing'], ['dive flag', 1250, 375, 'Scuba diving'], ['powder plot', 782, 479, 'Powder sand, plot 6']])
  await test(`${n} opens its card`, async () => { await tap(x, y); assert.equal(await page.textContent('#cardTitle'), title); await page.click('#cardClose'); });
await test('peek turns the sign and the music, and back', async () => { await tap(850, 372); await page.click('#cardAction'); await page.waitForTimeout(3500); assert.deepEqual(await G(() => [game.beach, game.radio.beach, game.k01]), ['zonte', 'zonte', 1]); await tap(850, 372); await page.click('#cardAction'); await page.waitForTimeout(200); assert.equal(await G(() => game.beach), 'mamsha'); });
await test('dragging looks along the beach', async () => { const a = await G(() => game.cam); await page.mouse.move(600, 200); await page.mouse.down(); await page.mouse.move(400, 200, { steps: 4 }); await page.mouse.up(); assert.ok(await G(() => game.cam) > a + 100); });
await test('the sign spins by itself after sunset', async () => { await go('2026-12-24T18:04:58+04:00'); const s = await G(() => (game.spinAt - game.t) / 1000); await page.evaluate(s => game.setTime(game.t + s * 1000 - 500), s); await page.waitForTimeout(1500); await page.screenshot({ path: dir + 'spin.png' }); assert.equal(await G(() => game.beach), 'zonte'); });
for (const [n, t] of [['mamsha-sunrise', '2026-12-24T07:20+04:00'], ['mamsha-noon', '2026-12-24T12:20+04:00'], ['mamsha-sunset', '2026-12-24T17:25+04:00'], ['zonte-morning', '2026-12-24T19:30+04:00'], ['zonte-sunset', '2026-12-25T03:22+04:00'], ['zonte-night', '2026-12-25T05:30+04:00']])
  await test(`picture: ${n}`, async () => { await go(t); assert.equal(await G(() => game.beach), n.split('-')[0]); await page.screenshot({ path: `${dir}${n}.png` }); });
await test('every rare visitor draws', async () => { await go('2026-12-24T12:20+04:00'); await G(() => ['plane', 'dolphin', 'turtle', 'shark', 'squid'].forEach(k => game.life.call(k, game.S))); await page.waitForTimeout(6000); await page.screenshot({ path: dir + 'visitors.png' }); });
await test('front row powder plot opens its card', async () => { await go('2026-12-24T12:20+04:00'); await tap(850, 512); assert.equal(await page.textContent('#cardTitle'), 'Powder sand, plot 19'); });
await test('upright phone: hint, swipe with glide, cards fit, then turn', async () => {
  await page.setViewportSize({ width: 390, height: 844 }); await go('2026-12-24T12:20+04:00'); assert.ok(await page.isVisible('#turn')); await page.screenshot({ path: dir + 'upright.png' });
  const a = await G(() => game.cam); await page.mouse.move(330, 300); await page.mouse.down(); await page.mouse.move(130, 300, { steps: 5 }); await page.mouse.up(); const b = await G(() => game.cam); assert.ok(b > a + 60); await page.waitForTimeout(500); assert.ok(await G(() => game.cam) > b + 5);
  await G(() => { game.glide = 0; game.cam = 725; }); await page.waitForTimeout(100); await tap(850, 372); const r = await page.locator('#card').boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= 390 && r.y > 0 && r.y + r.height <= 844); assert.ok(await page.isHidden('#turn')); await page.screenshot({ path: dir + 'upright-card.png' }); await page.click('#cardClose');
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(200); assert.ok(await page.isHidden('#turn')); assert.ok(await G(() => game.vw) > 1100); });
await test('draws quickly', async () => { const ms = await page.evaluate(async () => { const { drawScene } = await import('./js/scene/scene.js'); const c = document.createElement('canvas'); c.width = 1688; c.height = 780; const x = c.getContext('2d'); x.scale(780 / 540, 780 / 540); const t = performance.now(); for (let i = 0; i < 40; i++) drawScene(x, game.S, game.life); x.getImageData(0, 0, 1, 1); return (performance.now() - t) / 40; }); console.log('     ', ms.toFixed(1), 'ms a frame'); assert.ok(ms < 60); });
await test('radio music is audible and never distorts', async () => { const r = await page.evaluate(async () => { const { Radio } = await import('./js/music.js'), o = {}; for (const id of ['mamsha', 'zonte']) { const c = new OfflineAudioContext(2, 44100 * 40, 44100), r = new Radio(); r.beach = id; r.setup(c); r.master.gain.value = .55; r.next = .1; r.bar = 0; r.pump(39); const b = (await c.startRendering()).getChannelData(0); let p = 0, s = 0; for (const v of b) { p = Math.max(p, Math.abs(v)); s += v * v; } o[id] = [p, Math.sqrt(s / b.length)]; } return o; }); console.log('     ', JSON.stringify(r)); for (const [p, rms] of Object.values(r)) { assert.ok(p < .99 && p > .15); assert.ok(rms > .015); } });
await test('no errors in the console', async () => assert.deepEqual(errors, []));
await browser.close(); server.close(); process.exit(failed ? 1 : 0);

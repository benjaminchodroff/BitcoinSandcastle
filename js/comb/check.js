// "Are you a person?" A quick look for the right pictures before a reward.
// This only slows down simple scripts. The check that will count, once real sats are paid, is made by the server.
import { FINDS } from './finds.js';
import { pic } from '../build/icons.js';
const ASK = { ghostcrab: 'crabs', scallop: 'scallop shells', starfish: 'starfish', key: 'keys', can: 'soda cans' };
export function check(root) {
  return new Promise(done => {
    const kinds = Object.keys(ASK), want = kinds[Math.random() * kinds.length | 0], rest = [...kinds.filter(k => k !== want), 'feather', 'stone', 'cockle', 'greenglass', 'stick'], n = 3, tiles = [...Array(n).fill(want), ...Array.from({ length: 9 - n }, () => rest[Math.random() * rest.length | 0])].map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
    const el = document.createElement('div'); el.id = 'check'; el.innerHTML = `<div><p class="want" aria-label="You found something! Tap the ${n} ${ASK[want]}.">✨ ${n} × <canvas width="120" height="120"></canvas></p><div class="grid"></div><div class="btns"><button data-c="ok" ${pic('done', 'Check')}</button><button data-c="no" ${pic('close', 'Not now')}</button></div><p role="status"></p></div>`; const grid = el.querySelector('.grid'), end = v => { el.remove(); done(v); }; let tries = 0; { const c = el.querySelector('.want canvas').getContext('2d'); c.translate(60, 60); c.scale(2.6, 2.6); FINDS[want].draw(c, 0); }
    for (const k of tiles) { const b = document.createElement('button'), v = document.createElement('canvas'); v.width = v.height = 120; b.append(v); b.dataset.k = k; b.setAttribute('aria-pressed', false); b.setAttribute('aria-label', 'Picture'); const c = v.getContext('2d'); c.translate(60 + (Math.random() - .5) * 18, 60 + (Math.random() - .5) * 18); c.rotate(Math.random() * 6.28); const z = 2.1 + Math.random() * .7; c.scale(z, z); FINDS[k].draw(c, Math.random() * 999); b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); grid.append(b); }
    el.querySelector('[data-c=ok]').onclick = () => { if ([...grid.children].every(b => (b.dataset.k === want) === (b.getAttribute('aria-pressed') === 'true'))) end(true); else if (++tries > 2) end(false); else { el.querySelector('[role=status]').innerHTML = '<span aria-label="Not quite. Try again.">✗</span>'; for (const b of grid.children) b.setAttribute('aria-pressed', false); } };
    el.querySelector('[data-c=no]').onclick = () => end(false); root.append(el);
  });
}

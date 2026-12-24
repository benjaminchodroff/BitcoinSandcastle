// The buttons around the castle: tools on one side, sand on the other, Build and Play on top.
import { icon } from './icons.js';
import { NAMES } from './stencils.js';
import { wetName } from './tools.js';
const TOOLS = [['sand', 'Sand'], ['bucket', 'Bucket'], ['stencil', 'Stencil'], ['drip', 'Drip'], ['shovel', 'Shovel'], ['knife', 'Knife'], ['pat', 'Pat'], ['water', 'Water'], ['look', 'Look']];
const NEEDS = { sand: 'colour grain wet size height', bucket: 'colour grain wet size', stencil: 'colour grain wet shape', drip: 'colour grain', shovel: 'size', knife: '', pat: 'size', water: 'size', look: '' };
const COLOURS = [[1, 'Yellow', '#ecc777'], [2, 'White', '#f8f0df'], [3, 'Red', '#cc6a45'], [4, 'Black', '#4d474a']];
export function panel(o, act) { // o: the chosen tool and sand. act: undo, clear, turn, close, mode, tide
  const root = document.createElement('section'); root.id = 'yard'; root.hidden = true;
  root.innerHTML = `<canvas id="castle" aria-label="Your castle"></canvas>
  <div id="yardTop"><button data-act="close">Done</button><h2 id="yardName"></h2><div class="seg"><button data-mode="build">Build</button><button data-mode="play">Play</button></div><span id="yardTime"></span></div>
  <div id="tools">${TOOLS.map(([k, n]) => `<button data-tool="${k}">${icon(k)}<span>${n}</span></button>`).join('')}${[['turn', 'Turn'], ['undo', 'Undo'], ['clear', 'Clear']].map(([k, n]) => `<button class="do" data-act="${k}">${icon(k)}<span>${n}</span></button>`).join('')}</div>
  <div id="options"><div data-for="colour" class="sw">${COLOURS.map(([m, n, c]) => `<button data-mat="${m}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div>
  <div data-for="grain" class="seg"><button data-coarse="0">Fine</button><button data-coarse="1">Coarse</button></div>
  <label data-for="wet"><span id="wetName"></span><input id="wet" type="range" min="0" max="4" step="1"></label>
  <label data-for="shape"><span>Shape</span><select id="shape">${NAMES.map(n => `<option>${n}</option>`).join('')}</select></label>
  <div data-for="size" class="seg"><button data-size="1">S</button><button data-size="2">M</button><button data-size="3">L</button></div>
  <div data-for="height" class="seg step"><button data-h="-1" aria-label="Lower">−</button><span id="heightName"></span><button data-h="1" aria-label="Higher">+</button></div></div>
  <button id="tideTest" data-act="tide" hidden>Test high tide</button><div id="note" hidden></div>`;
  document.body.append(root); const $ = q => root.querySelector(q), all = q => root.querySelectorAll(q);
  const show = () => {
    for (const b of all('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === o.tool); for (const b of all('[data-mat]')) b.setAttribute('aria-pressed', +b.dataset.mat === o.mat); for (const b of all('[data-coarse]')) b.setAttribute('aria-pressed', +b.dataset.coarse === o.coarse); for (const b of all('[data-size]')) b.setAttribute('aria-pressed', +b.dataset.size === o.size); for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === o.mode);
    const need = NEEDS[o.tool].split(' '); for (const d of all('[data-for]')) d.hidden = !need.includes(d.dataset.for); $('#options').hidden = o.mode !== 'build' || !NEEDS[o.tool]; $('#tools').hidden = o.mode !== 'build'; $('#wet').value = o.wet * 4; $('#wetName').textContent = wetName(o.wet); $('#heightName').textContent = o.height === null ? 'On top' : `Layer ${o.height + 1}`; $('#shape').value = o.stencil; $('#tideTest').hidden = o.mode !== 'play' || o.zone === 'powder';
  };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) act[d.act](); if (d.tool) o.tool = d.tool; if (d.mat) o.mat = +d.mat; if (d.coarse) o.coarse = +d.coarse; if (d.size) o.size = +d.size; if (d.mode) act.mode(d.mode);
    if (d.h) { const h = (o.height ?? -1) + +d.h; o.height = h < 0 ? null : Math.min(28, h); } act.changed(); show(); });
  $('#wet').addEventListener('input', e => { o.wet = e.target.value / 4; show(); }); $('#shape').addEventListener('change', e => { o.stencil = e.target.value; });
  let timer; const note = html => { clearTimeout(timer); $('#note').innerHTML = html; $('#note').hidden = !html; if (html) timer = setTimeout(() => { $('#note').hidden = true; }, 6000); };
  return { root, show, note, canvas: $('#castle'), title: t => { $('#yardName').textContent = t; }, time: t => { $('#yardTime').textContent = t; } };
}

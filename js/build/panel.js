// The buttons around the castle: tools on one side, sand on the other, Build and Play on top.
import { BOLT } from '../pay/pay.js';
import { icon } from './icons.js';
import { NAMES, BUCKETS } from './shapes.js';
import { wetName } from './tools.js';
import { LAYERS } from './sand.js';
const TOOLS = [['sand', 'Sand'], ['bucket', 'Bucket'], ['stencil', 'Stencil'], ['drip', 'Drip'], ['shovel', 'Shovel'], ['knife', 'Knife'], ['pat', 'Pat'], ['water', 'Water'], ['look', 'Look']];
const NEEDS = { sand: 'colour grain wet size layer', bucket: 'colour grain wet shape size layer', stencil: 'colour grain wet shape aim size layer', drip: 'colour grain size', shovel: 'size', knife: 'size', pat: 'size', water: 'size', look: '' };
const COLOURS = [[1, 'Yellow', '#e6bf78'], [2, 'White', '#f3ead8'], [3, 'Red', '#c4694a'], [4, 'Black', '#4b4649']];
export function panel(o, act) { // o: the chosen tool and sand. act: undo, clear, turn, close, mode, tide
  const root = document.createElement('section'); root.id = 'yard'; root.hidden = true;
  root.innerHTML = `<canvas id="castle" aria-label="Your castle"></canvas>
  <div id="yardTop"><h2><button id="yardName" data-act="more"></button></h2><div class="seg" id="spin"><button data-act="left" aria-label="Turn left">${icon('left')}</button><span id="side"></span><button data-act="turn" aria-label="Turn right">${icon('turn')}</button></div><div class="seg" id="zoom"><button data-act="out" aria-label="Zoom out">−</button><button data-act="fit">Fit</button><button data-act="in" aria-label="Zoom in">+</button></div><div class="seg" id="modes"><button data-mode="build">Build</button><button data-mode="play">Play</button></div><button data-act="close">Done</button><span id="yardTime"></span></div>
  <div id="tools">${TOOLS.map(([k, n]) => `<button data-tool="${k}">${icon(k)}<span>${n}</span></button>`).join('')}${[['undo', 'Undo'], ['clear', 'Clear'], ['more', 'More']].map(([k, n]) => `<button class="${k === 'more' ? '' : 'do'}" data-act="${k}">${icon(k)}<span>${n}</span></button>`).join('')}</div>
  <div id="options"><div data-for="colour" class="sw">${COLOURS.map(([m, n, c]) => `<button data-mat="${m}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div>
  <div data-for="grain" class="seg"><button data-coarse="0">Fine</button><button data-coarse="1">Coarse</button></div>
  <label data-for="wet"><span id="wetName"></span><input id="wet" type="range" min="0" max="4" step="1"></label>
  <select data-for="shape" id="shape" aria-label="Shape"></select>
  <div data-for="aim" class="seg"><button data-aim="1" aria-label="Turn the shape">${icon('turn')}</button><button data-up="0">Flat</button><button data-up="1">Stand</button></div>
  <div data-for="size" class="seg"><button data-size="1">S</button><button data-size="2">M</button><button data-size="3">L</button></div>
  <div data-for="layer" class="layer"><div><button data-l="-1" aria-label="Down a layer">−</button><span id="layerName"></span><button data-l="1" aria-label="Up a layer">+</button></div><input id="layer" type="range" min="1" max="${LAYERS}" step="1" aria-label="Layer"></div></div>
  <div id="playBar" hidden><button id="snap" data-act="photo" aria-label="Take a photo">${icon('camera')}</button><div id="playMid"></div><div id="playEnd"><button id="tideTest" data-act="tide" hidden>Test high tide</button><button id="bid" data-act="bid" hidden>${BOLT} Bid</button></div></div><div id="note" hidden></div>`;
  document.body.append(root); const $ = q => root.querySelector(q), all = q => root.querySelectorAll(q);
  const show = () => {
    for (const b of all('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === o.tool); for (const b of all('[data-mat]')) b.setAttribute('aria-pressed', +b.dataset.mat === o.mat); for (const b of all('[data-coarse]')) b.setAttribute('aria-pressed', +b.dataset.coarse === o.coarse); for (const b of all('[data-size]')) b.setAttribute('aria-pressed', +b.dataset.size === o.size); $('#layer').value = o.layer; $('#layerName').textContent = `Layer ${o.layer}`; for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === o.mode);
    const need = NEEDS[o.tool].split(' '); for (const d of all('[data-for]')) d.hidden = !need.includes(d.dataset.for); $('#options').hidden = o.mode !== 'build' || !NEEDS[o.tool]; $('#tools').hidden = $('#spin').hidden = o.mode !== 'build'; $('#side').textContent = ['Front', 'Left', 'Back', 'Right'][o.rot]; $('#wet').value = o.wet * 4; $('#wetName').textContent = wetName(o.wet); const list = o.tool === 'bucket' ? BUCKETS : NAMES; if ($('#shape').options.length !== list.length) $('#shape').innerHTML = list.map(n => `<option>${n}</option>`).join(''); $('#shape').value = o.tool === 'bucket' ? o.bucket : o.stencil; for (const b of all('[data-up]')) b.setAttribute('aria-pressed', !!+b.dataset.up === o.standing); $('#tideTest').hidden = !o.testing || o.mode !== 'play' || o.zone === 'powder'; $('#bid').hidden = o.mode !== 'play' || o.zone !== 'powder'; $('#modes').hidden = o.done; const play = o.mode === 'play'; if ($('#playBar').hidden === play) { $('#playBar').hidden = !play; root.classList.toggle('play', play); if (play) { $('#playMid').append($('#zoom')); $('#playEnd').prepend($('#yardTime')); } else { $('#modes').before($('#zoom')); $('#yardTop').append($('#yardTime')); } } // in Play, zoom and the countdown sit at the bottom
  };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.act) act[d.act](); if (d.tool) o.tool = d.tool; if (d.mat) o.mat = +d.mat; if (d.coarse) o.coarse = +d.coarse; if (d.size) o.size = +d.size; if (d.mode) act.mode(d.mode); if (d.aim) o.turn = (o.turn + 1) % 8; if (d.up) o.standing = d.up === '1';
    if (d.l) o.layer = Math.max(1, Math.min(LAYERS, o.layer + +d.l)); act.changed(); show(); });
  $('#layer').addEventListener('input', e => { o.layer = +e.target.value; act.changed(); show(); });
  $('#wet').addEventListener('input', e => { o.wet = e.target.value / 4; show(); }); $('#shape').addEventListener('change', e => { o[o.tool === 'bucket' ? 'bucket' : 'stencil'] = e.target.value; });
  let timer; const note = (html, ms = 6000) => { clearTimeout(timer); $('#note').innerHTML = html; $('#note').hidden = !html; if (html) timer = setTimeout(() => { $('#note').hidden = true; }, ms); };
  return { root, show, note, canvas: $('#castle'), title: t => { $('#yardName').textContent = t; }, tide: t => { $('#tideTest').textContent = t; $('#tideTest').setAttribute('aria-pressed', t === 'Stop'); }, leave: t => { $('[data-act=close]').textContent = t; }, time: t => { $('#yardTime').textContent = t; } };
}

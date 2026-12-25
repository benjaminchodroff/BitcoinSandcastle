// The photo logbook: a page for each beach, with what has been photographed, and what is still missing.
// Animals seen in the first version of diving count too, because both are kept in the same list of finds (bag.js).
import { FINDS } from '../comb/finds.js';
import * as bag from '../comb/bag.js';
import { BEACHES } from '../world.js';
import { icon, pic } from '../build/icons.js';
import { page } from './rules.js';
export const known = kind => (bag.all()[kind] || 0) > 0;
export const count = beach => page(beach).filter(known).length;
let box, open = 'mamsha';
export function showLog(host, beach) {
  if (!box) { box = document.createElement('div'); box.id = 'log'; box.className = 'panel'; box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.page) fill(b.dataset.page); else box.hidden = true; }); }
  host.append(box); box.hidden = false; fill(beach);
}
function fill(beach) {
  open = beach; box.innerHTML = `<div class="tabs">${Object.keys(BEACHES).map(b => `<button data-page="${b}" aria-pressed="${b === beach}">${BEACHES[b].name} <b>${count(b)}/${page(b).length}</b></button>`).join('')}</div><div class="shots"></div><div class="btns"><button class="go" ${pic('done', 'Done')}</button></div>`; const all = bag.all(), l = box.querySelector('.shots');
  for (const k of page(beach)) { const q = document.createElement('figure'), v = document.createElement('canvas'), f = FINDS[k], have = known(k), c = v.getContext('2d'); v.width = 160; v.height = 116; c.translate(80, 60); const z = f.size > 3 ? 3.1 : 3.4; c.scale(z, z); f.draw(c, 700); if (!have) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgba(18,57,90,.34)'; c.fillRect(0, 0, 160, 116); } q.className = have ? '' : 'missing'; const t = document.createElement('figcaption'); t.textContent = have ? `${f.name}${all[k] > 1 ? ` × ${all[k]}` : ''}` : '?'; q.append(v, t); if (!have) q.title = 'Not photographed yet'; l.append(q); }
}
export const face = beach => `${icon('camera')} <b>${count(beach)}/${page(beach).length}</b>`;

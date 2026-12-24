// Everything that is not on the canvas: status line, cards, testing panel.
import { BEACHES, timeIn, nextTurn, nextSpin, DAY, HOUR } from '../world.js';
import { CAST } from '../life/director.js';
import { PROPS } from '../scene/props.js';
import { card } from './cards.js';
const $ = id => document.getElementById(id);
export function setupUI(G) {
  let open = null;
  const show = id => { const k = card(id, G); if (!k) return; open = id; $('cardTitle').textContent = k.title; $('cardBody').innerHTML = k.body; const b = $('cardAction'); b.hidden = !k.action; if (k.action) { b.textContent = k.action.text; b.onclick = () => { G.togglePeek(); hide(); }; } $('card').hidden = false; $('turn').hidden = true; $('test').hidden = true; };
  const hide = () => { open = null; $('card').hidden = true; };
  $('cardClose').onclick = hide;
  for (const p of PROPS) { const b = document.createElement('button'); b.textContent = p.label; b.onclick = () => G.tap(p.id); $('things').append(b); } // for keyboards and screen readers
  // testing panel
  $('clock').onclick = () => { const p = $('test'); p.hidden = !p.hidden; hide(); };
  $('testClose').onclick = () => { $('test').hidden = true; };
  const dayStart = t => Math.floor((t + 4 * HOUR) / DAY) * DAY - 4 * HOUR;
  $('slider').oninput = e => { G.setTime(dayStart(G.t) + e.target.value * 6e4); };
  $('live').onclick = () => G.goLive(); $('fast').onclick = () => G.setFast(!G.fast);
  for (const k of ['sunrise-mamsha', 'sunset-mamsha', 'sunrise-zonte', 'sunset-zonte']) $(k).onclick = () => G.jump(k);
  for (const k in CAST) if (CAST[k].rare) { const b = document.createElement('button'); b.textContent = k === 'squid' ? 'giant squid' : k; b.dataset.at = CAST[k].at || ''; b.onclick = () => G.life.call(k, G.S); $('sightings').append(b); }
  { const b = document.createElement('button'); b.textContent = 'volcano'; b.dataset.at = 'zonte'; b.onclick = () => G.erupt(); $('sightings').append(b); }
  $('handover').onclick = () => { const s = nextSpin(G.t); G.setTime(s - 5000); G.peek = false; G.fast = false; };
  // Upright phones get a hint. It goes after a while, when tapped, or when the phone is turned.
  const upright = matchMedia('(orientation: portrait) and (max-width: 700px)'), hint = $('turn'); let hintTimer;
  const showHint = () => { clearTimeout(hintTimer); hint.hidden = !upright.matches; hintTimer = setTimeout(() => { hint.hidden = true; }, 20000); };
  hint.onclick = () => { hint.hidden = true; }; upright.addEventListener('change', showHint); showHint();
  let last = 0;
  return { show, hide, get open() { return open; }, refresh() {
    if (performance.now() - last < 250) return; last = performance.now();
    const b = BEACHES[G.beach], n = nextTurn(G.t);
    $('where').textContent = `${b.name} ${timeIn(b, G.t)}`; $('water').textContent = `${n.high ? 'High' : 'Low'} tide ${timeIn(b, n.t)}`;
    $('mode').textContent = G.isLive ? '' : G.fast ? 'Fast' : 'Test time'; $('mode').hidden = G.isLive;
    if (!$('test').hidden) { for (const x of $('sightings').children) x.hidden = !!x.dataset.at && x.dataset.at !== G.beach; $('slider').value = Math.round((G.t - dayStart(G.t)) / 6e4); $('sliderText').textContent = `UAE: ${timeIn(BEACHES.mamsha, G.t)}   El Salvador: ${timeIn(BEACHES.zonte, G.t)}`; $('fast').textContent = G.fast ? 'Stop' : 'Play a day'; }
  } };
}

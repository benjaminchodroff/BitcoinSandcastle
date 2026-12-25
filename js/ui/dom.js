// Everything that is not on the canvas: cards, testing panel.
import { BEACHES, timeIn, nextSpin, DAY, HOUR } from '../world.js';
import { CAST } from '../life/director.js';
import { PROPS } from '../scene/props.js';
import { card } from './cards.js';
import { put } from '../build/icons.js';
import { BOLT, close as closePay } from '../pay/pay.js';
const $ = id => document.getElementById(id);
export function setupUI(G) {
  let open = null, shown = '';
  const show = id => { const k = card(id, G); if (!k) return; open = id; $('cardTitle').textContent = k.title; $('cardBody').innerHTML = shown = k.body; $('cardTest').hidden = id !== 'sign' || !G.testing; const q = $('cardPay'); q.hidden = !k.pay; if (k.pay) { put(q, k.pay.icon, k.pay.text, BOLT); q.onclick = () => { hide(); k.pay.run(); }; } closePay(); const b = $('cardAction'); b.hidden = !k.action; if (k.action) { put(b, k.action.icon, k.action.text); b.onclick = () => { hide(); k.action.run(); }; } $('card').hidden = false; $('turn').hidden = true; $('test').hidden = true; };
  const hide = () => { open = null; $('card').hidden = true; };
  $('cardClose').onclick = hide; document.addEventListener('click', e => { e.target.closest('dt[title], .finds div[title]')?.classList.toggle('told'); }); // tap a picture for its words
  for (const p of PROPS) { const b = document.createElement('button'); b.textContent = p.label; b.onclick = () => G.tap(p.id); $('things').append(b); } // for keyboards and screen readers
  // testing panel
  $('cardTest').onclick = () => { hide(); $('test').hidden = false; };
  $('testClose').onclick = () => { $('test').hidden = true; };
  const dayStart = t => Math.floor((t + 4 * HOUR) / DAY) * DAY - 4 * HOUR;
  $('slider').oninput = e => { G.setTime(dayStart(G.t) + e.target.value * 6e4); };
  $('live').onclick = () => G.goLive(); $('fast').onclick = () => G.setFast(!G.fast);
  for (const k of ['sunrise-mamsha', 'sunset-mamsha', 'sunrise-zonte', 'sunset-zonte']) $(k).onclick = () => G.jump(k);
  for (const k in CAST) if (CAST[k].rare) { const b = document.createElement('button'); b.textContent = k === 'squid' ? 'giant squid' : k; b.dataset.at = CAST[k].at || ''; b.onclick = () => G.life.call(k, G.S); $('sightings').append(b); }
  { const b = document.createElement('button'); b.textContent = 'hidden sats'; b.onclick = () => { $('test').hidden = true; G.walk.test = true; G.walk.enter(); }; $('sightings').append(b); }
  $('handover').onclick = () => { const s = nextSpin(G.t); G.setTime(s - 5000); G.peek = false; G.fast = false; };
  // Upright phones get a hint. It goes after a while, when tapped, or when the phone is turned.
  const upright = matchMedia('(orientation: portrait) and (max-width: 700px)'), hint = $('turn'); let hintTimer;
  const showHint = () => { clearTimeout(hintTimer); hint.hidden = !upright.matches; hintTimer = setTimeout(() => { hint.hidden = true; }, 20000); };
  hint.onclick = () => { hint.hidden = true; }; upright.addEventListener('change', showHint); showHint();
  let last = 0;
  return { show, hide, get open() { return open; }, refresh() {
    if (performance.now() - last < 250) return; last = performance.now();
    if (open === 'sign' || open?.startsWith?.('plot:path')) { const k = card(open, G); if (k.body !== shown) { const told = [...$('cardBody').querySelectorAll('.told')].map(d => d.title); $('cardTitle').textContent = k.title; $('cardBody').innerHTML = shown = k.body; for (const d of $('cardBody').querySelectorAll('dt')) if (told.includes(d.title)) d.classList.add('told'); put($('cardAction'), k.action.icon, k.action.text); } } // the countdown runs
    if (!$('test').hidden) { for (const x of $('sightings').children) x.hidden = !!x.dataset.at && x.dataset.at !== G.beach; $('slider').value = Math.round((G.t - dayStart(G.t)) / 6e4); $('sliderText').textContent = `UAE: ${timeIn(BEACHES.mamsha, G.t)}   El Salvador: ${timeIn(BEACHES.zonte, G.t)}`; $('fast').textContent = G.fast ? 'Stop' : 'Play a day'; }
  } };
}

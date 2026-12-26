// Everything that is not on the canvas: cards, testing panel.
import { BEACHES, timeIn, nextSpin, DAY, HOUR } from '../world.js';
import { CAST } from '../life/director.js';
import { PROPS } from '../scene/props.js';
import { card } from './cards.js';
import { put, icon } from '../build/icons.js';
import { W } from '../scene/layout.js';
import { accountRow } from './signin.js';
import { BOLT, close as closePay } from '../pay/pay.js';
const $ = id => document.getElementById(id);
export function setupUI(G) {
  let open = null, shown = '';
  const show = id => { const k = card(id, G); if (!k) return; open = id; $('cardTitle').textContent = k.title; $('cardBody').innerHTML = shown = k.body; if (id === 'ad') G.ad.drawn(); $('cardTest').hidden = id !== 'sign' || !G.testing; $('cardAcc').hidden = id !== 'sign'; $('cardInstall').hidden = id !== 'sign' || !G.install.can; const q = $('cardPay'); q.hidden = !k.pay; if (k.pay) { put(q, k.pay.icon, k.pay.text, BOLT); q.onclick = () => { hide(); k.pay.run(); }; } closePay(); const b = $('cardAction'); b.hidden = !k.action; if (k.action) { put(b, k.action.icon, k.action.text); b.onclick = () => { hide(); k.action.run(); }; } $('card').hidden = false; $('test').hidden = true; };
  const hide = () => { open = null; $('card').hidden = true; };
  $('cardInstall').classList.add('install'); $('cardInstall').onclick = () => { hide(); G.install.start(); };
  $('cardClose').onclick = hide; accountRow($('cardAcc'), G, 'Sign in to keep what you make.');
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
  // Two small buttons at the edges, while the walk or the surfboards are out of sight: a tap slides the beach there.
  const ways = [['walk', 'Walk', 'left', () => 0, () => G.cam > 90], ['surf', 'Surf', 'right', () => W - G.vw, () => G.cam + G.vw < W - 90]].map(([k, label, side, to, far]) => { const b = document.createElement('button'); b.className = `edge ${side}`; b.hidden = true; b.innerHTML = `<i>${icon(side === 'left' ? 'back' : 'go')}</i>${icon(k)}<span>${label}</span>`; b.setAttribute('aria-label', `Go to: ${label}`); b.onclick = () => { hide(); G.glide = (to() - G.cam) * 3.3; }; document.body.append(b); return { b, far }; });
  let last = 0;
  return { show, hide, get open() { return open; }, refresh() {
    if (performance.now() - last < 250) return; last = performance.now(); for (const { b, far } of ways) b.hidden = !far();
    if (open === 'sign' || open?.startsWith?.('plot:path')) { const k = card(open, G); if (k.body !== shown) { $('cardTitle').textContent = k.title; $('cardBody').innerHTML = shown = k.body; put($('cardAction'), k.action.icon, k.action.text); } } // the countdown runs
    if (!$('test').hidden) { for (const x of $('sightings').children) x.hidden = !!x.dataset.at && x.dataset.at !== G.beach; $('slider').value = Math.round((G.t - dayStart(G.t)) / 6e4); $('sliderText').textContent = `UAE: ${timeIn(BEACHES.mamsha, G.t)}   El Salvador: ${timeIn(BEACHES.zonte, G.t)}`; $('fast').textContent = G.fast ? 'Stop' : 'Play a day'; }
  } };
}

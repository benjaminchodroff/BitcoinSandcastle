// What each thing says when tapped.
import { BEACHES, timeIn, nextSun, nextSpin, nextTurn, moon, tide } from '../world.js';
import { ask } from '../pay/pay.js';
import { peek, asides } from '../build/store.js';
import { best } from '../surf/surf.js';
import { count } from '../dive/log.js';
import { level, page } from '../dive/rules.js';
import { due, isDry, FREE } from '../build/free.js';
import { SHORE_HIGH, SHORE_LOW, PLOTS } from '../scene/layout.js';
export const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
const countdown = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
const phase = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
export const NAMES = { wet: 'Surf', semi: 'Beach', path: 'Path', powder: 'Villa' };
const cleared = G => `${BEACHES[G.beach].name}: ${G.dive.record.kg(G.beach).toLocaleString('en')} kg of gear removed`;
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
// When does the water next reach a plot at height y? Null if not within two days.
export function reaches(t, y) { const lv = (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); for (let s = t; s < t + 48 * 36e5; s += 6e5) if (tide(s) >= lv) return s; return null; }

export const bid = plot => ask({ what: `Bid for Villa #${plot.n}`, note: 'The highest bid owns it.', sats: 1, bid: true });

export function card(id, G) {
  const t = G.t, here = BEACHES[G.beach], other = BEACHES[G.beach === 'mamsha' ? 'zonte' : 'mamsha'];
  if (id === 'sign') {
    const turn = nextTurn(t), real = BEACHES[G.live], alt = real === BEACHES.mamsha ? BEACHES.zonte : BEACHES.mamsha;
    const line = b => `${b.place}: ${timeIn(b, t)}`, day = b => row('Sunrise', timeIn(b, nextSun(b, t, 1))) + row('Sunset', timeIn(b, nextSun(b, t, -1)));
    return { title: here.name, body: `<p>${line(here)}<br>${line(other)}${G.isLive ? '' : '<br>Test time'}</p><p>${cleared(G)}</p><dl>${row('Next: ' + alt.name, countdown((G.spinAt || nextSpin(t)) - t))}${row(turn.high ? 'High tide' : 'Low tide', timeIn(here, turn.t))}${day(here)}${G.shared.online ? row('On the beach', G.shared.people === 1 ? 'just you' : `${G.shared.people} people`) : ''}${row('Moon', phase(moon(here, t).phase))}</dl>`, action: { run: () => G.togglePeek(), icon: 'swap', text: G.peek ? `Back to ${real.name}` : `See ${other.name}` } };
  }
  if (id === 'ad') return { title: 'Rent Me', body: `<p>Your ad on both beaches.</p><dl>${row('Rent', 'monthly, in sats')}${row('Image', '1200 × 600')}${row('Changes', '4 a month')}</dl>`, pay: { icon: 'key', text: 'Rent it', run: () => ask({ what: 'Rent the board', note: 'One month, on both beaches.' }) } };
  if (id === 'surf') { const dark = G.S?.L.night > .5; return { title: 'Surfing', body: `<p>${dark ? 'Nobody surfs in the dark. Come back when it is light.' : `Ride from wave to wave. ${G.beach === 'mamsha' ? 'Small and gentle here.' : 'Big and fast here.'}`}</p><dl>${row('Time', '10 min')}${row('Price', 'free for now')}${best().score ? row('Your record', best().score.toLocaleString('en')) : ''}</dl>`, action: dark ? null : { icon: 'surf', text: 'Surf', run: () => G.surf.enter() } }; }
  if (id === 'comb') return { title: 'Walk the beach', body: '<p>Look for shells, critters and sea glass, and pick up some rubbish. Take the metal detector for coins and gold.</p><p class="fine">Free. New things wash up every hour.</p>', action: { icon: 'walk', text: 'Walk', run: () => G.walk.enter() } };
  if (id === 'dive') { const dark = G.S?.L.night > .5, r = G.dive.record, n = level(r.kg(G.beach)); return { title: 'Scuba', body: `<p>${dark ? 'Nobody dives in the dark. Come back when it is light.' : 'Cut lost fishing gear loose, free what is caught in it, and send it up.'}</p><p><b>${cleared(G)}</b></p><dl>${row('Reef', '★'.repeat(n) + '☆'.repeat(5 - n))}${row('Air', '10 min')}${row('Price', 'free for now')}${row('Photos', `${count(G.beach)}/${page(G.beach).length}`)}${r.best ? row('Your record', r.best.toLocaleString('en')) : ''}</dl>${dark ? '' : '<p class="fine">Hold a finger on an animal to photograph it.</p>'}`, action: dark ? null : { icon: 'dive', text: 'Dive', run: () => G.dive.enter() } }; }
  if (id.startsWith?.('plot:')) {
    const [, zone, n] = id.split(':');
    const text = { wet: 'Free. Gone when the waves come.', semi: 'From 1 sat. Lasts until high tide.', path: 'Free. Stands for half an hour, until someone comes along.', powder: 'Highest bid owns it. Stays dry.' }[zone], plot = PLOTS.find(p => p.zone === zone && p.n === +n), d = peek(plot), done = !!d?.f, busy = !d && G.shared.elsewhere(plot), late = FREE[zone] && G.shared.known && !G.shared.online, at = isDry(zone) ? null : reaches(t, plot.y - plot.h / 2);
    return { title: d?.name || `${NAMES[zone]} #${n}`, body: `${d?.name ? `<p>${NAMES[zone]} #${n}</p>` : ''}<p>${done ? 'Finished. Nobody can change it.' : d?.other ? 'Somebody is building here now.' : busy ? `It is busy: one castle each here. Yours is ${NAMES[zone]} #${busy.split(':')[1]}.` : text}</p>${done && zone === 'path' ? `<dl>${row('Stands for', countdown(due(plot, d) - Date.now()))}</dl>` : isDry(zone) ? '' : `<dl>${row('Water in', at === null ? '2 days+' : at <= t ? 'Here now' : span(at - t))}</dl>`}${!FREE[zone] ? '<p class="fine">Only you can see what you build here, until payments open.</p>' : ''}${late ? '<p class="fine">No connection. What you build is kept, and shared when it is back.</p>' : ''}${FREE[zone] && !done && !d?.other && !busy ? '<p class="fine">Once you finish, it cannot be changed.</p>' : ''}${!d && !busy && asides().length ? '<p class="fine">You have a castle kept safe. To put it here, start building, then open the menu with the three dots.</p>' : ''}`, action: busy ? { icon: 'go', text: 'Go there', run: () => G.yard.enter(PLOTS.find(p => p.zone === zone && p.n === +busy.split(':')[1])) } : { icon: done || d?.other ? 'eye' : 'build', text: done || d?.other ? 'Look' : 'Build', run: () => G.yard.enter(plot) }, pay: zone === 'semi' ? { icon: 'key', text: 'Rent', run: () => ask({ what: `${NAMES[zone]} #${n}`, note: 'Yours until high tide.', sats: 1 }) } : zone === 'powder' ? { icon: 'bid', text: 'Bid', run: () => bid(plot) } : null };
  }
}

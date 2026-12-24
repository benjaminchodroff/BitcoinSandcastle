// What each thing says when tapped.
import { BEACHES, timeIn, nextSun, nextSpin, nextTurn, moon, tide } from '../world.js';
import { load } from '../build/store.js';
import { due, isDry, FREE } from '../build/free.js';
import { SHORE_HIGH, SHORE_LOW, PLOTS } from '../scene/layout.js';
export const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
const countdown = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
const phase = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
export const NAMES = { wet: 'Surf', semi: 'Beach', path: 'Path', powder: 'Villa' };
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
// When does the water next reach a plot at height y? Null if not within two days.
export function reaches(t, y) { const lv = (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); for (let s = t; s < t + 48 * 36e5; s += 6e5) if (tide(s) >= lv) return s; return null; }

export function card(id, G) {
  const t = G.t, here = BEACHES[G.beach], other = BEACHES[G.beach === 'mamsha' ? 'zonte' : 'mamsha'];
  if (id === 'sign') {
    const turn = nextTurn(t), real = BEACHES[G.live], alt = real === BEACHES.mamsha ? BEACHES.zonte : BEACHES.mamsha;
    const line = b => `${b.place}: ${timeIn(b, t)}`, day = b => row('Sunrise', timeIn(b, nextSun(b, t, 1))) + row('Sunset', timeIn(b, nextSun(b, t, -1)));
    return { title: here.name, body: `<p>${line(here)}<br>${line(other)}${G.isLive ? '' : '<br>Test time'}</p><dl>${row('Next: ' + alt.name, countdown((G.spinAt || nextSpin(t)) - t))}${row(turn.high ? 'High tide' : 'Low tide', timeIn(here, turn.t))}${day(here)}${row('Moon', phase(moon(here, t).phase))}</dl>`, action: { run: () => G.togglePeek(), text: G.peek ? `Back to ${real.name}` : `See ${other.name}` } };
  }
  const soon = '<p class="fine">Coming soon</p>';
  if (id === 'ad') return { title: 'Rent Me', body: `<p>Your ad on both beaches.</p><dl>${row('Rent', 'monthly, in sats')}${row('Image', '1200 × 600')}${row('Changes', '4 a month')}</dl>${soon}` };
  if (id === 'surf') return { title: 'Surfing', body: `<dl>${row('Price', 'from 10 sats')}${row('Time', '10 min')}${row('Surfers', '10 max')}</dl>${soon}` };
  if (id === 'dive') return { title: 'Scuba', body: `<dl>${row('Price', 'from 10 sats')}${row('Air', '10 min')}</dl><p>Watch out for the squid.</p>${soon}` };
  if (id.startsWith?.('plot:')) {
    const [, zone, n] = id.split(':');
    const text = { wet: 'Free. Gone when the waves come.', semi: 'From 1 sat. Lasts until high tide.', path: 'Free. Stands for half an hour, until someone comes along.', powder: 'Highest bid owns it. Stays dry.' }[zone], plot = PLOTS.find(p => p.zone === zone && p.n === +n), d = load(plot), done = !!d?.f, at = isDry(zone) ? null : reaches(t, plot.y - plot.h / 2);
    return { title: d?.name || `${NAMES[zone]} #${n}`, body: `${d?.name ? `<p>${NAMES[zone]} #${n}</p>` : ''}<p>${done ? 'Finished. Nobody can change it.' : text}</p>${done && zone === 'path' ? `<dl>${row('Stands for', countdown(due(plot, d) - Date.now()))}</dl>` : isDry(zone) ? '' : `<dl>${row('Water in', at === null ? '2 days+' : at <= t ? 'Here now' : span(at - t))}</dl>`}<p class="fine">${done ? '' : FREE[zone] ? 'Once you finish, it cannot be changed. ' : 'Free while we test. '}Saved on this phone only.</p>`, action: { text: done ? 'Look' : 'Build', run: () => G.yard.enter(plot) } };
  }
}

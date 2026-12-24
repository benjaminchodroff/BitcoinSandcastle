// What each thing says when tapped.
import { BEACHES, timeIn, nextSun, nextSpin, nextTurn, moon, tide } from '../world.js';
import { SHORE_HIGH, SHORE_LOW } from '../scene/layout.js';
const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
const phase = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
// When does the water next reach a plot at height y? Null if not within two days.
export function reaches(t, y) { const lv = (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); for (let s = t; s < t + 48 * 36e5; s += 6e5) if (tide(s) >= lv) return s; return null; }

export function card(id, G) {
  const t = G.t, here = BEACHES[G.beach], other = BEACHES[G.beach === 'mamsha' ? 'zonte' : 'mamsha'];
  if (id === 'sign') {
    const turn = nextTurn(t), real = BEACHES[G.live], alt = real === BEACHES.mamsha ? BEACHES.zonte : BEACHES.mamsha;
    const times = b => row(`Next sunrise, ${b.name}`, timeIn(b, nextSun(b, t, 1))) + row(`Next sunset, ${b.name}`, timeIn(b, nextSun(b, t, -1)));
    return { title: here.name, body: `<p>${here.country}. It is ${timeIn(here, t)} there.</p><dl>${row('Sign spins to ' + alt.name, 'in ' + span(nextSpin(t) - t))}${row(turn.high ? 'High water' : 'Low water', 'in ' + span(turn.t - t))}${times(BEACHES.mamsha)}${times(BEACHES.zonte)}${row('Moon', phase(moon(here, t).phase))}</dl>`, action: { id: 'peek', text: G.peek ? `Back to ${real.name}` : `Peek at ${other.name}` } };
  }
  if (id === 'ad1' || id === 'ad2') return { title: 'Rent Me', body: `<p>This board can carry your picture at both beaches, day and night.</p><dl>${row('Rent', 'monthly, in sats')}${row('Picture', '1200 × 600 px')}${row('Changes', 'up to 4 a month')}</dl><p class="fine">Rentals aren't open yet.</p>` };
  if (id === 'surf') return { title: 'Surfing', body: `<dl>${row('Price', 'from 10 sats')}${row('Session', 'up to 10 minutes')}${row('In the water', 'up to 10 surfers')}</dl><p>Ride wave to wave and stay up as long as you can.</p><p class="fine">Surfing isn't open yet.</p>` };
  if (id === 'dive') return { title: 'Scuba diving', body: `<dl>${row('Price', 'from 10 sats')}${row('Air', 'up to 10 minutes')}</dl><p>Reef, wreck and treasure. Something large lives past the drop-off. Stay away from it.</p><p class="fine">Diving isn't open yet.</p>` };
  if (id.startsWith?.('plot:')) {
    const [, zone, n, y] = id.split(':'), at = zone === 'powder' ? null : reaches(t, +y);
    const Z = { wet: ['Wet sand', 'Free to build. The waves will be back soon.'], semi: ['Semi-wet sand', 'From 1 sat. Yours until the tide takes it.'], powder: ['Powder sand', 'Sold to the highest bidder. The sea never reaches it.'] }[zone];
    return { title: `${Z[0]}, plot ${n}`, body: `<p>${Z[1]}</p>${at ? `<dl>${row('Water arrives', 'in ' + span(at - t))}</dl>` : zone === 'semi' ? '<dl>' + row('Water arrives', 'not for 2 days') + '</dl>' : ''}<p class="fine">Building isn't open yet.</p>` };
  }
}

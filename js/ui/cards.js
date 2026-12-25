// What each thing says when tapped.
import { BEACHES, timeIn, nextSun, nextSpin, nextTurn, moon, tide } from '../world.js';
import { ask, BOLT } from '../pay/pay.js';
import { line } from '../build/icons.js';
import { SEATS } from '../surf/ride.js';
import { peek, asides } from '../build/store.js';
import { best } from '../surf/surf.js';
import { count } from '../dive/log.js';
import { level, page } from '../dive/rules.js';
import { due, isDry, FREE } from '../build/free.js';
import { SHORE_HIGH, SHORE_LOW, PLOTS } from '../scene/layout.js';
export const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
const countdown = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
const phase = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
const PHASE = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
export const NAMES = { wet: 'Surf', semi: 'Beach', path: 'Path', powder: 'Villa' };
const cleared = G => `${BEACHES[G.beach].name}: ${G.dive.record.kg(G.beach).toLocaleString('en')} kg of gear removed`;
const free = line(BOLT, 'Free for now', '0'), renew = G => line('again', 'New things to find every hour', `${Math.ceil((36e5 - G.t % 36e5) / 6e4)}m`);
// When does the water next reach a plot at height y? Null if not within two days.
export function reaches(t, y) { const lv = (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); for (let s = t; s < t + 48 * 36e5; s += 6e5) if (tide(s) >= lv) return s; return null; }

export const bid = plot => ask({ what: `Bid for Villa #${plot.n}`, note: 'The highest bid owns it.', sats: 1, bid: true });

export function card(id, G) {
  const t = G.t, here = BEACHES[G.beach], other = BEACHES[G.beach === 'mamsha' ? 'zonte' : 'mamsha'];
  if (id === 'sign') {
    const turn = nextTurn(t), real = BEACHES[G.live], alt = real === BEACHES.mamsha ? BEACHES.zonte : BEACHES.mamsha;
    const at = b => `${b.place}: ${timeIn(b, t)}`, p = moon(here, t).phase;
    return { title: here.name, body: `<p>${at(here)}<br>${at(other)}${G.isLive ? '' : '<br>Test time'}</p><p>${cleared(G)}</p><dl>${line('swap', `Next: ${alt.name}`, countdown((G.spinAt || nextSpin(t)) - t))}${line(turn.high ? 'high' : 'low', turn.high ? 'High tide' : 'Low tide', timeIn(here, turn.t))}${line('rise', 'Sunrise', timeIn(here, nextSun(here, t, 1)))}${line('set', 'Sunset', timeIn(here, nextSun(here, t, -1)))}${G.shared.online ? line('people', 'People on the beach', G.shared.people) : ''}${line(PHASE[Math.round(p * 8) % 8], phase(p), `${Math.round((1 - Math.cos(p * 6.2832)) * 50)}%`)}</dl>`, action: { run: () => G.togglePeek(), icon: 'swap', text: G.peek ? `Back to ${real.name}` : `See ${other.name}` } };
  }
  if (id === 'ad') return { title: 'Rent Me', body: `<dl>${line('month', 'Rented by the month, on both beaches', '30 days')}${line('image', 'Size of the image', '1200 × 600')}${line('again', 'Changes a month', '4')}</dl>`, pay: { icon: 'key', text: 'Rent it', run: () => ask({ what: 'Rent the board', note: 'One month, on both beaches.' }) } };
  if (id === 'surf') { const dark = G.S?.L.night > .5; return { title: 'Surfing', body: `<dl>${dark ? line('🌙', 'Nobody surfs in the dark. Come back when it is light', '✗') : line('clock', 'Time', '10:00') + free}${G.shared.online ? line('people', 'Surfing now', `${G.shared.surfing[G.beach] || 0}/${SEATS}`) : ''}${best().score ? line('trophy', 'Your record', best().score.toLocaleString('en')) : ''}</dl>`, action: dark ? null : { icon: 'surf', text: 'Surf', run: () => G.surf.enter() } }; }
  if (id === 'comb') return { title: 'Beach walk', body: `<dl>${free}${renew(G)}</dl>`, action: { icon: 'walk', text: 'Walk', run: () => G.walk.enter() } };
  if (id === 'dive') { const dark = G.S?.L.night > .5, r = G.dive.record, n = level(r.kg(G.beach)); return { title: 'Scuba', body: `<p>${cleared(G)}</p><dl>${line('fish', 'How well the reef is', '★'.repeat(n) + '☆'.repeat(5 - n))}${dark ? line('🌙', 'Nobody dives in the dark. Come back when it is light', '✗') : line('clock', 'Air', '10:00') + free}${line('camera', 'Photos. Hold a finger still on an animal to take one', `${count(G.beach)}/${page(G.beach).length}`)}${r.best ? line('trophy', 'Your record', r.best.toLocaleString('en')) : ''}</dl>`, action: dark ? null : { icon: 'dive', text: 'Dive', run: () => G.dive.enter() } }; }
  if (id.startsWith?.('plot:')) {
    const [, zone, n] = id.split(':');
    const price = { wet: free, path: free, semi: line(BOLT, G.shared.payable ? 'Rent it until high tide' : 'From 1 sat', G.shared.payable ? G.shared.price.toLocaleString('en') : '1+'), powder: line('bid', 'The highest bid owns it', '1+') }[zone], plot = PLOTS.find(p => p.zone === zone && p.n === +n), d = peek(plot), rent = zone === 'semi' && G.shared.known ? G.shared.rented(plot) : null, theirs = rent && !rent.mine, done = !!d?.f, busy = !d && G.shared.elsewhere(plot), late = FREE[zone] && G.shared.known && !G.shared.online, at = isDry(zone) ? null : reaches(t, plot.y - plot.h / 2);
    const life = done && zone === 'path' ? line('clock', 'Stands for', countdown(due(plot, d) - Date.now())) : zone === 'path' ? line('clock', 'Stands for half an hour once finished, until someone comes along', '30m') : isDry(zone) ? line('tide', 'Stays dry', '∞') : line('tide', 'Water in', at === null ? '48h+' : at <= t ? '0m' : span(at - t));
    return { title: d?.name || `${NAMES[zone]} #${n}`, body: `${d?.name ? `<p>${NAMES[zone]} #${n}</p>` : ''}<dl>${done || d?.other || rent ? '' : price}${rent ? line('key', rent.mine ? 'Yours until' : 'Rented by somebody until', `${rent.mine ? '✓ ' : ''}${span(rent.until - Date.now())}`) : life}${done ? line('lock', 'Finished. Nobody can change it', '✓') : d?.other ? line('people', 'Somebody is building here now', '…') : busy ? line('go', 'It is busy: one castle each here. Yours is', `${NAMES[zone]} #${busy.split(':')[1]}`) : ''}${!FREE[zone] && !rent ? line('secret', zone === 'semi' && G.shared.payable ? 'Only you can see what you build here, until you rent it' : 'Only you can see what you build here, until payments open', '1') : ''}${late || rent?.mine && !G.shared.online ? line('offline', 'No connection. What you build is kept, and shared when it is back', '…') : ''}${FREE[zone] && !done && !d?.other && !busy ? line('flag', 'Once you finish, it cannot be changed', '🔒') : ''}${!d && !busy && asides().length ? line('kept', 'You have a castle kept safe. To put it here, start building, then open the menu with the three dots', '•••') : ''}</dl>`, action: busy ? { icon: 'go', text: 'Go there', run: () => G.yard.enter(PLOTS.find(p => p.zone === zone && p.n === +busy.split(':')[1])) } : theirs && !d ? null : { icon: done || d?.other ? 'eye' : 'build', text: done || d?.other ? 'Look' : 'Build', run: () => G.yard.enter(plot) }, pay: rent ? null : zone === 'semi' ? { icon: 'key', text: 'Rent', run: () => ask({ what: `${NAMES[zone]} #${n}`, note: 'Yours until high tide.', sats: G.shared.price, ...(G.shared.payable ? { clock: () => Date.now() + G.shared.off, buy: () => G.shared.ask('rent', { p: `${zone}:${n}` }), look: pay => G.shared.ask('paid', { pay }), paid: () => { if (!G.yard.open) G.yard.enter(plot); } } : {}) }) } : zone === 'powder' ? { icon: 'bid', text: 'Bid', run: () => bid(plot) } : null };
  }
}

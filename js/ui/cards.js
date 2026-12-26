// What each thing says when tapped.
import { BEACHES, timeIn, nextSun, nextSpin, nextTurn, moon, tide } from '../world.js';
import { ask, BOLT } from '../pay/pay.js';
import { bid, payFor, lines } from './villa.js';
import { line } from '../build/icons.js';
import { SEATS, SESSION } from '../surf/ride.js';
import { peek, asides } from '../build/store.js';
import { best } from '../surf/surf.js';
import { count } from '../dive/log.js';
import { page, LASTS } from '../dive/rules.js';
import { due, isDry, FREE } from '../build/free.js';
import { SHORE_HIGH, SHORE_LOW, PLOTS } from '../scene/layout.js';
export const span = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };
const countdown = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
const phase = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
export const NAMES = { wet: 'Surf', semi: 'Beach', path: 'Path', powder: 'Villa' };
const cleared = G => `${BEACHES[G.beach].name}: ${G.dive.record.kg(G.beach).toLocaleString('en')} kg of gear removed`;
const free = line(BOLT, 'Price', 'Free'), sats = n => `${n.toLocaleString('en')} ${n === 1 ? 'sat' : 'sats'}`;
// When does the water next reach a plot at height y? Null if not within two days.
export function reaches(t, y) { const lv = (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); for (let s = t; s < t + 48 * 36e5; s += 6e5) if (tide(s) >= lv) return s; return null; }

export { bid, payFor };

export function card(id, G) {
  const t = G.t, here = BEACHES[G.beach], other = BEACHES[G.beach === 'mamsha' ? 'zonte' : 'mamsha'];
  if (id === 'sign') {
    const turn = nextTurn(t), real = BEACHES[G.live], alt = real === BEACHES.mamsha ? BEACHES.zonte : BEACHES.mamsha;
    const at = b => `${b.place}: ${timeIn(b, t)}`, p = moon(here, t).phase;
    return { title: here.name, body: `<p>${at(here)}, ${at(other)}${G.isLive ? '' : '<br>Test time'}</p><dl>${line('swap', `Changes to ${alt.name} in`, countdown((G.spinAt || nextSpin(t)) - t))}${line(turn.high ? 'high' : 'low', turn.high ? 'High tide' : 'Low tide', timeIn(here, turn.t))}${line('rise', 'Sunrise', timeIn(here, nextSun(here, t, 1)))}${line('set', 'Sunset', timeIn(here, nextSun(here, t, -1)))}${G.shared.online ? line('people', 'People on the beach', G.shared.people) : ''}${line('☾', 'Moon', phase(p))}</dl>`, action: { run: () => G.togglePeek(), icon: '', text: G.peek ? `Go back to ${real.name}` : `Go and see ${other.name}` } };
  }
  if (id === 'ad') return G.ad.card();
  if (id === 'guard') return { title: 'Lifeguard off duty', body: '<p>Payments are down right now, so nothing can be rented or bid for. Everything that is free is open: Path, Surf, walking and surfing.</p><p>Castles are safe, and bids for Villas wait until payments are back.</p>' };
  if (id === 'surf') { const dark = G.S?.L.night > .5; return { title: 'Surfing', body: `<p>${dark ? 'Come back when it is light.' : `Ride from wave to wave. ${G.beach === 'mamsha' ? 'Small and gentle here.' : 'Big and fast here.'}`}</p><dl>${dark ? '' : line('clock', 'Time', `${SESSION / 60} min`)}${G.shared.online ? line('people', 'Surfing now', `${G.shared.surfing[G.beach] || 0} of ${SEATS}`) : ''}${best().score ? line('trophy', 'High score', best().score.toLocaleString('en')) + line('clock', 'Longest ride', `${best().up || 0} s`) : ''}</dl>`, action: dark ? { icon: 'trophy', text: 'Top 10', run: () => G.surf.scores() } : { icon: 'surf', text: 'Surf', run: () => G.surf.enter() } }; }
  if (id === 'comb') return { title: 'Beach walk', body: `<p>Look for shells, critters and sea glass, and pick up some rubbish. Take the metal detector for coins and gold.</p><dl>${free}${line('again', 'New things wash up in', `${Math.ceil((36e5 - G.t % 36e5) / 6e4)} min`)}</dl>`, action: { icon: 'walk', text: 'Walk', run: () => G.walk.enter() } };
  if (id === 'dive') { const dark = G.S?.L.night > .5, r = G.dive.record; return { title: 'Scuba', body: `<p>${dark ? 'Come back when it is light.' : 'Cut lost fishing gear loose, free what is caught in it, and send it up. Hold a finger still on an animal to photograph it.'}</p><p><b>${cleared(G)}</b></p><dl>${dark ? '' : line('clock', 'Air', `${LASTS / 60} min`)}${line('camera', 'Species photographed', `${count(G.beach)} of ${page(G.beach).length}`)}${r.best ? line('trophy', 'Your record', r.best.toLocaleString('en')) : ''}</dl>`, action: dark ? null : { icon: 'dive', text: 'Dive', run: () => G.dive.enter() } }; }
  if (id.startsWith?.('plot:')) {
    const [, zone, n] = id.split(':');
    const price = { wet: free, path: free, semi: line(BOLT, 'Yours alone until high tide', G.shared.payable ? sats(G.shared.price) : 'from 1 sat'), powder: '' }[zone], plot = PLOTS.find(p => p.zone === zone && p.n === +n), d = peek(plot), rent = zone === 'semi' && G.shared.known ? G.shared.rented(plot) : null, theirs = rent && !rent.mine, done = !!d?.f, busy = !d && G.shared.elsewhere(plot), late = G.shared.known && !G.shared.online, at = isDry(zone) ? null : reaches(t, plot.y - .7 * plot.h);
    const life = done && zone === 'path' ? line('clock', 'Stands for', countdown(due(plot, d) - Date.now())) : zone === 'path' ? line('clock', 'Stands for half an hour once you finish') : isDry(zone) ? line('tide', 'Stays dry') : line('tide', 'Water in', at === null ? 'over 2 days' : at <= t ? 'here now' : span(at - t));
    const villa = zone === 'powder' && G.shared.known ? G.shared.villa(plot) : null, mayBuild = zone !== 'powder' || !G.shared.known || d || (villa ? villa.mine : G.account.in && G.shared.villas.free), needs = zone === 'powder' && G.shared.known && !villa && !d && !G.account.in;
    return { title: d?.name || `${NAMES[zone]} #${n}`, body: `${d?.name ? `<p>${NAMES[zone]} #${n}</p>` : ''}<dl>${zone === 'powder' ? lines(plot, G) : ''}${done || d?.other || rent ? '' : price}${rent ? line('key', rent.mine ? 'Yours for' : 'Rented. Free again in', span(rent.until - Date.now())) : life}${done ? line('lock', 'Finished. Nobody can change it') : d?.other && zone !== 'powder' ? line('people', FREE[zone] ? 'Somebody is building here now' : 'Somebody built this') : busy ? line('go', 'It is busy: one castle each here. Yours is', `${NAMES[zone]} #${busy.split(':')[1]}`) : ''}${late ? line('offline', 'No connection. What you build is kept, and shared when it is back') : ''}${FREE[zone] && !done && !d?.other && !busy ? line('flag', zone === 'wet' ? 'The sea waits until you finish. Then it cannot be changed' : 'Once you finish, it cannot be changed') : ''}${!d && !busy && asides().length ? line('kept', 'You have a castle kept safe. To put it here, start building, then open the menu with the three dots') : ''}</dl>`, action: busy ? { icon: 'go', text: 'Go there', run: () => G.yard.enter(PLOTS.find(p => p.zone === zone && p.n === +busy.split(':')[1])) } : needs ? { icon: 'key', text: 'Sign in', run: () => G.signIn.open({}) } : theirs && !d || !mayBuild ? null : { icon: done || d?.other ? 'eye' : 'build', text: done || d?.other ? 'Look' : 'Build', run: () => G.yard.enter(plot) }, pay: rent || zone === 'semi' && d?.other ? null : zone === 'semi' ? { icon: 'key', text: 'Rent', run: () => ask({ what: `${NAMES[zone]} #${n}`, note: 'Yours alone until high tide.', sats: G.shared.price, ...(G.shared.payable ? { clock: () => Date.now() + G.shared.off, buy: () => G.shared.ask('rent', { p: `${zone}:${n}` }), look: pay => G.shared.ask('paid', { pay }), paid: () => { if (!G.yard.open) G.yard.enter(plot); } } : {}) }) } : zone === 'powder' ? payFor(plot, G) : null };
  }
}

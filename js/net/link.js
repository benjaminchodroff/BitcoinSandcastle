// Ties the shared beach to the game: what arrives is stored first, then shown.
import { Shared, id } from './shared.js';
import { address } from './server.js';
import * as castles from '../build/store.js';
export function link(G, keep) {
  const s = new Shared({ url: address(location), keep }); castles.join(s); let later = 0;
  s.hear((k, why) => {
    const yard = G.yard, here = yard?.plot && k === id(yard.plot); if (why === 'kept' || why === 'step') { castles.heard(k, why); return; }
    if (here && ['taken', 'finished', 'one', 'network', 'closed', 'rented', 'removed', 'owned', 'signin', 'villa'].includes(why) && !yard.other) castles.onPhone(yard.plot, yard.before || yard.sand, yard.name); // the very latest, before it is put aside
    const ours = k ? castles.heard(k, why) : !!castles.meet(); yard?.heard(k, why, k ? ours : here && ours);
    if (!later) later = setTimeout(() => { later = 0; G.castles = null; }, k ? 400 : 0); // several changes, one new picture
  });
  document.addEventListener('visibilitychange', () => document.hidden ? s.sleep() : s.wake()); addEventListener('pagehide', () => s.flush(true)); addEventListener('online', () => s.wake());
  s.open(); return s;
}

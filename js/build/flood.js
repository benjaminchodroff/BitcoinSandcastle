// Has the sea been over a plot? Used by the phones and by the server.
import { SHORE_LOW, SHORE_HIGH } from '../scene/layout.js';
import { tide } from '../world.js';
import { isDry } from './free.js';
export const plotLevel = y => (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); // the tide that reaches this row
export function flooded(p, a, b) { if (isDry(p.zone)) return false; if (b - a > 36 * 36e5) return true; for (let t = a; t < b; t += 6e5) if (tide(t) > plotLevel(p.y) + .05) return true; return false; }
// On the Surf the sea waits while a castle is being built. Its waves start when it is finished, or half an hour after the last change if its builder just went away.
// Once finished it is left there for five minutes at least, so that everybody can watch the waves take it, also at high tide.
export const WAITS = 30 * 6e4, SHOW = 5 * 6e4, wavesFrom = (p, d) => p.zone === 'wet' && !d.f ? d.t + WAITS : d.t;
export const gone = (p, d, now) => flooded(p, wavesFrom(p, d) + (p.zone === 'wet' ? SHOW : 0), now); // d: { t: last change, f: finished }

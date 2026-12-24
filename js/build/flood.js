// Has the sea been over a plot? Used by the phones and by the server.
import { SHORE_LOW, SHORE_HIGH } from '../scene/layout.js';
import { tide } from '../world.js';
import { isDry } from './free.js';
export const plotLevel = y => (y - SHORE_LOW) / (SHORE_HIGH - SHORE_LOW); // the tide that reaches this row
export function flooded(p, a, b) { if (isDry(p.zone)) return false; if (b - a > 36 * 36e5) return true; for (let t = a; t < b; t += 6e5) if (tide(t) > plotLevel(p.y) + .05) return true; return false; }

// What finds are worth when they are sold, in points. The sats of the week are shared out by points: see server/market.js.
import { FINDS } from './finds.js';
export const POINTS = [1, 5, 40, 300], TRASH = 3; // by how rare a find is; the least for a piece of rubbish, because it cleans the beach
const SOLD = ['shell', 'sea', 'trash', 'metal']; // living things are only seen, never taken
export const worth = kind => { const f = Object.hasOwn(FINDS, kind) && FINDS[kind]; return !f || !SOLD.includes(f.group) || f.under ? 0 : f.group === 'trash' ? Math.max(TRASH, POINTS[f.rare]) : POINTS[f.rare]; };

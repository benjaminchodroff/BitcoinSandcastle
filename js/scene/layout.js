// Where everything sits. Plot numbers are part of how castles are saved: add new plots at the end of a row, and never renumber old ones.
// The world is wider than the screen; drag to look along the beach.
export const W = 1800, H = 540, HZ = 150;           // world width, height, horizon
export const SHORE_LOW = 300, SHORE_HIGH = 402;     // waterline at the lowest and highest tide
export const SEMI = 352, POWDER = 407;              // where each band of sand begins
export const shoreAt = tide => SHORE_LOW + (SHORE_HIGH - SHORE_LOW) * tide;
export const depth = y => .32 + .78 * Math.max(0, y - HZ) / (H - HZ); // nearer things are bigger

// Signs and gear stand on one line and reach up only as far as the semi-wet row,
// which leaves a gap for each. So nothing on the beach ever covers a plot. A test checks it.
export const LINE = 446;
export const PLACES = { ad: 600, sign: 900, radio: 1050, guard: 998, comb: 52, dive: 52, surf: 1750 }; // the walk and surfing stand by the palms, at either end. Scuba is put away; it needs a place of its own when it comes back
const SEMI_RUNS = [[108, 5], [652, 2], [972, 2], [1260, 5]], PITCH = 88; // [left edge, how many plots]
const semi = [...SEMI_RUNS.flatMap(([x, n]) => Array.from({ length: n }, (_, i) => x + PITCH * (i + .5))), 1204]; // the last came later, so it has the last number
export const PLOTS = [
  ...Array.from({ length: 15 }, (_, i) => ({ zone: 'wet', n: i + 1, x: 125 + i * 111, y: 331, w: 62, h: 25 })),
  ...semi.map((x, i) => ({ zone: 'semi', n: i + 1, x, y: 379, w: 80, h: 33 })),
  // the Path: free, dry, in the gaps between the signs and gear
  ...[158, 244, 330, 416, 502, 698, 784, 1296, 1382, 1468, 1554, 1640, 1210, 1124].map((x, i) => ({ zone: 'path', n: i + 1, x, y: 427, w: 76, h: 30 })),
  // two staggered rows. Every row stops well before the ends of the beach, clear of a phone's notch
  ...Array.from({ length: 12 }, (_, i) => ({ zone: 'powder', n: i + 1, x: 152 + i * 136, y: 479, w: 116, h: 48 })),
  ...Array.from({ length: 11 }, (_, i) => ({ zone: 'powder', n: i + 13, x: 220 + i * 136, y: 510, w: 116, h: 48 })),
];
export const inDiamond = (p, x, y) => Math.abs(x - p.x) / (p.w / 2) + Math.abs(y - p.y) / (p.h / 2) <= 1;

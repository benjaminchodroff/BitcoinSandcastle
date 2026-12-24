// Where everything sits. The world is wider than the screen; drag to look along the beach.
export const W = 1700, H = 540, HZ = 150;           // world width, height, horizon
export const SHORE_LOW = 300, SHORE_HIGH = 402;     // waterline at the lowest and highest tide
export const SEMI = 352, POWDER = 407;              // where each band of sand begins
export const shoreAt = tide => SHORE_LOW + (SHORE_HIGH - SHORE_LOW) * tide;
export const depth = y => .32 + .78 * Math.max(0, y - HZ) / (H - HZ); // nearer things are bigger
export const PLOTS = [
  ...Array.from({ length: 15 }, (_, i) => ({ zone: 'wet', n: i + 1, x: 75 + i * 111, y: 331, w: 62, h: 25 })),
  ...Array.from({ length: 14 }, (_, i) => ({ zone: 'semi', n: i + 1, x: 95 + i * 116, y: 379, w: 82, h: 33 })),
  // two staggered rows, so the powder fills the front of the beach
  ...Array.from({ length: 12 }, (_, i) => ({ zone: 'powder', n: i + 1, x: 102 + i * 136, y: 479, w: 116, h: 48 })),
  ...Array.from({ length: 13 }, (_, i) => ({ zone: 'powder', n: i + 13, x: 34 + i * 136, y: 510, w: 116, h: 48 })),
];
export const inDiamond = (p, x, y) => Math.abs(x - p.x) / (p.w / 2) + Math.abs(y - p.y) / (p.h / 2) <= 1;

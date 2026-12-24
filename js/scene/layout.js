// Where everything sits. The world is wider than the screen; drag to look along the beach.
export const W = 1700, H = 540, HZ = 150;           // world width, height, horizon
export const SHORE_LOW = 318, SHORE_HIGH = 434;     // waterline at the lowest and highest tide
export const SEMI = 380, POWDER = 440;              // where each band of sand begins
export const shoreAt = tide => SHORE_LOW + (SHORE_HIGH - SHORE_LOW) * tide;
export const depth = y => .32 + .78 * Math.max(0, y - HZ) / (H - HZ); // nearer things are bigger
export const PLOTS = [
  ...Array.from({ length: 15 }, (_, i) => ({ zone: 'wet', n: i + 1, x: 75 + i * 111, y: 357, w: 66, h: 27 })),
  ...Array.from({ length: 14 }, (_, i) => ({ zone: 'semi', n: i + 1, x: 95 + i * 116, y: 410, w: 86, h: 36 })),
  ...Array.from({ length: 12 }, (_, i) => ({ zone: 'powder', n: i + 1, x: 100 + i * 136, y: 503, w: 118, h: 50 })),
];
export const inDiamond = (p, x, y) => Math.abs(x - p.x) / (p.w / 2) + Math.abs(y - p.y) / (p.h / 2) <= 1;

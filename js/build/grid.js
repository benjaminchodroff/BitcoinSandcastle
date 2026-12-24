// The grid every castle is built on, and how strong a grain is.
export const N = 48, TALL = 64, GROUND = 8;          // cells across, cells high, cells of beach underneath
export const LAYERS = (TALL - GROUND) / 2, WAVE = 4.4, SLOPE = 8; // SLOPE: how much deeper the sea is at the back of a plot than at the front.
// One painted layer is two cells thick; waves reach WAVE above the sea.
export const SIZE = N * N * TALL;
export const EMPTY = 0, YELLOW = 1, WHITE = 2, RED = 3, BLACK = 4, LOCAL = 5; // LOCAL: whatever the beach is made of
export const DRIP = 3;                                // packing value for dribbled sand
export const at = (x, y, z) => (z * N + y) * N + x;
export const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < N && y < N && z < TALL;
export const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], ROUND = [...SIDES, [1, 1], [-1, -1], [1, -1], [-1, 1]];
const curve = (pts, w) => { for (let i = 1; i < pts.length; i++) if (w <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (w - a) / (b - a); } return pts.at(-1)[1]; };

// How well grains hold together. Half wet is best; dry has no grip, and soaked sand runs.
const GRIP = [[0, 0], [.12, .08], [.25, .42], [.5, 1], [.75, .5], [.82, .16], [1, 0]];
export const grip = (w, coarse, pack) => pack === DRIP ? .45 : curve(GRIP, w) * (coarse ? .72 : 1) * (1 + .25 * pack);
// How many grains one grain can carry before it cracks. Quarter wet cracks early.
const CARRY = [[0, 2], [.12, 4], [.25, 12], [.5, 60], [.75, 30], [1, 11]];
export const carry = (w, coarse, pack) => pack === DRIP ? 34 : curve(CARRY, w) * (coarse ? 1.2 : 1) * (1 + 1.2 * pack);

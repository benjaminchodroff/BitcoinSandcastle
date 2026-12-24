// How another tool can make a castle, using nothing from the game.   node examples/pyramid.mjs > pyramid.sandcastle.json
const W = 48, H = 56; // cells across, cells high
const kinds = [{ colour: 'yellow', grain: 'fine', wet: 0.5, packed: 'firm' }, { colour: 'red', grain: 'fine', wet: 0.5, packed: 'firm' }];
const at = (x, y, z) => { const step = Math.floor(z / 4), in_ = 8 + step * 3; if (step > 4 || x < in_ || y < in_ || x >= W - in_ || y >= W - in_) return 0; return step === 4 ? 2 : 1; };
const cells = []; for (let z = 0; z < H; z++) for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = at(x, y, z), last = cells.at(-1); if (last && last[1] === k) last[0]++; else cells.push([1, k]); }
if (!cells.at(-1)[1]) cells.pop(); // empty air at the end may be left out
console.log(JSON.stringify({ format: 'bitcoin-sandcastle', version: 1, name: 'Step Pyramid', size: [W, W, H], kinds, cells }));

// Castle files: how a build leaves the game and comes back, and how other tools can make one.
// The format is described in CASTLE-FORMAT.md and castle.schema.json. No browser in here, so tools/check-castle.mjs uses it too.
import { Sand, N, TALL, GROUND, LOCAL } from './sand.js';
export const KIND = 'bitcoin-sandcastle', VERSION = 1, HIGH = TALL - GROUND, NAME_MAX = 20, NAME_FILE = 24, FILE_MAX = 2e6;
const COLOURS = ['yellow', 'white', 'red', 'black', 'beach'], GRAINS = ['fine', 'coarse'], PACKED = ['loose', 'firm', 'hard', 'drip'];
const ABOVE = N * N * HIGH, BELOW = N * N * GROUND;
// A name is letters and digits, in any language, with single spaces between words.
const ODD = /[^\p{L}\p{M}\p{N} ]/gu;
export const cleanName = (s, most = NAME_MAX) => [...String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').replace(ODD, '')].slice(0, most).join('').replace(/ +/g, ' ').trim();
export const goodName = s => typeof s === 'string' && s === cleanName(s, NAME_FILE); // in a file: names were longer once, and are cut when they come in

export function toFile(sand, name = '') {
  const kinds = [], index = new Map(), runs = (from, n) => {
    const out = []; for (let i = from; i < from + n; i++) {
      let k = 0; if (sand.mat[i]) { const wet = Math.round(Math.min(1, sand.wet[i]) * 8) / 8, key = [sand.mat[i], sand.coarse[i], wet, sand.pack[i]].join(); k = index.get(key); if (!k) { kinds.push({ colour: COLOURS[sand.mat[i] - 1], grain: GRAINS[sand.coarse[i]], wet, packed: PACKED[sand.pack[i]] }); index.set(key, k = kinds.length); } }
      if (out.length && out.at(-1)[1] === k) out.at(-1)[0]++; else out.push([1, k]);
    }
    while (from && out.length && !out.at(-1)[1]) out.pop(); return out; // empty air at the end need not be written
  };
  const cells = runs(BELOW, ABOVE); let dug = false; for (let i = 0; i < BELOW; i++) if (sand.mat[i] !== LOCAL) { dug = true; break; }
  const file = { format: KIND, version: VERSION, name, size: [N, N, HIGH], kinds, cells }; if (dug) file.below = runs(0, BELOW); return file;
}
export const toText = (sand, name) => { const f = toFile(sand, name); return '{\n' + Object.entries(f).map(([k, v]) => `  ${JSON.stringify(k)}: ${k === 'kinds' ? '[\n' + v.map(q => '    ' + JSON.stringify(q)).join(',\n') + '\n  ]' : JSON.stringify(v)}`).join(',\n') + '\n}\n'; };

const need = (ok, why) => { if (!ok) throw new Error(why); }, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// Reads a castle file. Throws an Error with a plain reason if anything about it is wrong.
export function fromText(text, zone = 'powder') {
  need(typeof text === 'string' && text.length <= FILE_MAX, 'The file is too big.'); let f; try { f = JSON.parse(text); } catch { throw new Error('This is not a sandcastle file.'); }
  need(f && typeof f === 'object' && !Array.isArray(f) && f.format === KIND, 'This is not a sandcastle file.');
  need(whole(f.version, 1, 1e6), 'The version is missing.'); need(f.version <= VERSION, 'This castle needs a newer version of the game.');
  need(f.name === undefined || goodName(f.name), `The name must be letters and digits, ${NAME_FILE} at most.`);
  need(Array.isArray(f.size) && f.size.length === 3 && f.size[0] === N && f.size[1] === N && f.size[2] === HIGH, `The size must be [${N}, ${N}, ${HIGH}].`);
  need(Array.isArray(f.kinds) && f.kinds.length > 0 && f.kinds.length <= 400, 'The list of kinds is missing or too long.');
  const kinds = f.kinds.map((k, i) => { const at = `Kind ${i + 1}: `; need(k && typeof k === 'object', at + 'not readable.'); const colour = COLOURS.indexOf(k.colour), grain = GRAINS.indexOf(k.grain ?? 'fine'), wet = k.wet ?? .5, pack = PACKED.indexOf(k.packed ?? 'firm');
    need(colour >= 0, at + `colour must be one of ${COLOURS.join(', ')}.`); need(grain >= 0, at + `grain must be ${GRAINS.join(' or ')}.`); need(typeof wet === 'number' && wet >= 0 && wet <= 1, at + 'wet must be from 0 to 1.'); need(pack >= 0, at + `packed must be one of ${PACKED.join(', ')}.`); return [colour + 1, grain, wet, pack]; });
  const s = new Sand(zone), fill = (list, from, room, what) => {
    need(Array.isArray(list), `${what} is missing.`); let i = 0, n = 0; list.forEach((r, q) => { need(Array.isArray(r) && r.length === 2 && whole(r[0], 1, room) && whole(r[1], 0, kinds.length), `${what}: run ${q + 1} is not [how many, which kind].`); need(i + r[0] <= room, `${what}: too many cells.`);
      if (r[1]) { const [m, c, w, p] = kinds[r[1] - 1]; n += r[0]; for (let k = from + i; k < from + i + r[0]; k++) { s.mat[k] = m; s.coarse[k] = c; s.wet[k] = w; s.pack[k] = p; } } i += r[0]; }); return [i, n]; };
  if (f.below !== undefined) { s.mat.fill(0, 0, BELOW); const [i] = fill(f.below, 0, BELOW, 'below'); need(i === BELOW, `below must describe all ${BELOW} cells.`); }
  const [, grains] = fill(f.cells, BELOW, ABOVE, 'cells'); need(grains > 0 || f.below !== undefined, 'There is no sand in this castle.');
  s.hi = TALL - 1; s.weigh(); return { sand: s, name: f.name ?? '' };
}
export const fileName = (name, end) => (name.replace(/ /g, '-') || 'sandcastle') + end;

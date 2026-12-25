// The rules of a dive: what there is, how long the air lasts, what counts. The phone plays by them, and the server checks by them.
// No drawing and no browser in here.
import { dice } from '../comb/strand.js';
import { SEAS, bed } from './sea.js';
export const LASTS = 240, TOP = 168, HIT = .1, WARN = [.25, .1], SLIPS = 3, TANGLED = 5, AIM = 1; // seconds of air at rest; full speed; what a sting or the squid costs; when to warn; slips until the diver is tangled, and for how long; seconds to hold still for a photo
export const POINTS = { kg: 10, freed: 50, hurt: -50, species: 25 };
// How fast the air goes: 1 at rest and when swimming gently, 2 at full speed.
export const use = v => 1 + Math.min(1, Math.max(0, (v / TOP - .5) * 2));
export const GEAR = {
  gargoor: { name: 'Gargoor trap', at: 'mamsha', cuts: 4, kg: 15, n: 4, holds: 1 },
  driftnet: { name: 'Drifting net', at: 'zonte', cuts: 6, kg: 20, n: 4, holds: .8 },
  line: { name: 'Fishing line', cuts: 2, kg: 1, n: 3, holds: .6 },
  rope: { name: 'Rope', cuts: 3, kg: 5, n: 3, holds: .3 },
};
// Which animals live where. Trapped ones are set free. Only one rare one on a dive, and not on most dives.
export const LIFE = {
  mamsha: { trapped: ['hamour', 'yellowbar'], wild: ['sergeant', 'parrotfish', 'yellowbar', 'hamour', 'clownfish', 'cuttlefish', 'octopus', 'seahorse', 'seasnake'], hazards: ['stingray', 'stonefish'], rare: ['hawksbill', 'dugong', 'lionfish'] },
  zonte: { trapped: ['snapper', 'puffer', 'lobster'], wild: ['sergeant', 'parrotfish', 'kingangel', 'puffer', 'snapper', 'moorish', 'moray', 'octopus', 'seahorse', 'eagleray'], hazards: ['stingray', 'scorpionfish'], rare: ['ridley'] },
};
export const page = beach => { const l = LIFE[beach]; return [...new Set([...l.wild, ...l.trapped, ...l.hazards, ...l.rare])]; }; // one page of the logbook
export const RARE = .3, SQUID = .03, UNDER = .1, ITEMS = 16, WILD = 26; // the chance of a rare animal, of the squid, and of something under a piece of gear; pieces of gear; animals when the reef is at its best
const FINDS = [['greenglass', 20], ['blueglass', 9], ['redglass', 2], ['penny', 18], ['silver', 7], ['scallop', 12], ['cowrie', 10], ['cockle', 10], ['emerald', 5], ['amethyst', 5], ['gold', 1], ['goldbar', 1]]; // sea glass, coins, shells, gemstones, and rarely gold
const pick = (r, l) => { let q = r() * l.reduce((a, [, n]) => a + n, 0); for (const [k, n] of l) if ((q -= n) <= 0) return k; return l[0][0]; };
// Everything on one dive, from its number alone. The server makes up the number, so it knows what was there.
export function layDive(seed, beach) {
  const S = SEAS[beach], L = LIFE[beach], r = dice(seed % 2147483000 + 1), gear = [], animals = [], hazards = []; for (let i = 0; i < 9; i++) r(); const kinds = Object.entries(GEAR).filter(([, g]) => !g.at || g.at === beach), big = kinds.find(([, g]) => g.at)[0], from = 760, to = S.trench ? S.trench - 420 : S.long - 320;
  let rare = r() < RARE ? { id: 'r0', kind: L.rare[Math.floor(r() * L.rare.length)], x: 1300 + r() * (to - 1500), at: r(), go: r() * 6.28 } : null;
  for (let i = 0; i < ITEMS; i++) { const kind = i === 3 ? big : pick(r, kinds.map(([k, g]) => [k, g.n])), g = GEAR[kind]; gear.push({ id: `g${i}`, kind, x: from + (i + .15 + r() * .7) / ITEMS * (to - from), animal: r() < g.holds ? L.trapped[Math.floor(r() * L.trapped.length)] : null, under: r() < UNDER ? pick(r, FINDS) : null, turn: Math.floor(r() * 1e6) }); }
  if (rare?.kind === 'ridley' && r() < .5) { gear[3].animal = 'ridley'; rare = null; } // caught in a net
  for (let i = 0; i < WILD; i++) { const k = i * 7 % WILD; animals.push({ id: `a${i}`, kind: i < L.wild.length ? L.wild[i] : L.wild[Math.floor(r() * L.wild.length)], x: 300 + (k + r()) / WILD * (S.long - 560), at: r(), roam: 90 + r() * 160, go: r() * 6.28 }); }
  for (let i = 0; i < 13; i++) { const near = i % 2 ? gear[Math.floor(r() * ITEMS)].x + (r() < .5 ? -1 : 1) * (70 + r() * 60) : 620 + r() * (to - 500); hazards.push({ id: `h${i}`, kind: L.hazards[i % 5 < 2 ? 0 : 1], x: near }); }
  let deep = 900; for (let x = 900; x < S.long - 300; x += 20) if (bed(beach, x) > bed(beach, deep)) deep = x;
  return { gear, animals, hazards, rare, squid: r() < SQUID ? { x: deep, y: bed(beach, deep) - 120 } : null };
}
export const LEVELS = [0, 250, 1000, 4000, 15000]; // kilograms cleared by everybody, for each of the five levels of a reef
export const level = kg => LEVELS.filter(l => kg >= l).length;
// What a note from a dive stands for: 'a3' an animal in a photo, 'g3~' the one caught in that gear, 'g3' what lay under it, 'g3!' a turtle set free, 'q0' the squid driven off.
const PART = /^(g\d+)([~!]?)$/, gearOf = id => PART.exec(id)[1];
export function noted(lay, id) {
  const [, which, end] = PART.exec(id) || [], g = which && lay.gear.find(g => g.id === which); if (g) return end === '' ? g.under : end === '~' ? g.animal : end === '!' && g.animal === 'ridley' ? 'freed' : null;
  if (id === 'q0') return lay.squid ? 'squid' : null; return [...lay.animals, ...lay.hazards, ...(lay.rare ? [lay.rare] : [])].find(o => o.id === id)?.kind || null;
}
// What a dive was worth. result: { gear: [[which, slips]], notes: [which], secs: how long it took }.
export function tally(lay, result) {
  let kg = 0, freed = 0, hurt = 0; for (const [id, slips] of result.gear) { const g = lay.gear.find(g => g.id === id); kg += GEAR[g.kind].kg; if (g.animal) { if (slips) hurt++; else freed++; } } return { kg, freed, hurt, score: kg * POINTS.kg + freed * POINTS.freed + hurt * POINTS.hurt };
}
// Could it be true? ago: seconds since the dive began. Answers why not, or an empty text.
export const QUICKEST = 1.3; // seconds that one careful cut takes at the very least
export function doubt(lay, result, ago) {
  const list = v => Array.isArray(v) && v.length <= 80, once = l => new Set(l).size === l.length, { gear: g, notes: n, secs } = result || {}; if (!list(g) || !list(n) || !n.every(i => typeof i === 'string') || !Number.isFinite(secs) || !g.every(i => list(i) && i.length === 2 && Number.isInteger(i[1]) && i[1] >= 0 && i[1] < 1000)) return 'shape';
  const up = new Map(g); if (!once(g.map(i => i[0])) || !once(n) || !g.every(i => lay.gear.some(o => o.id === i[0])) || !n.every(i => noted(lay, i))) return 'unknown'; if (n.some(i => i[0] === 'g' && !i.endsWith('~') && (!up.has(gearOf(i)) || i.endsWith('!') && up.get(gearOf(i))))) return 'nothing there';
  if (secs > LASTS + 5) return 'too long'; if (secs > ago + 5) return 'too quick'; const items = lay.gear.filter(o => up.has(o.id)), photos = n.filter(i => i[0] !== 'g' && i[0] !== 'q' || i.endsWith('~')).length;
  const way = items.length ? (Math.max(...items.map(o => o.x)) - SEAS.mamsha.boat - 260) / (TOP + 60) : 0; return secs < (Math.max(0, way) + items.reduce((a, o) => a + GEAR[o.kind].cuts * QUICKEST, 0) + photos * AIM) * .95 ? 'too quick' : '';
}

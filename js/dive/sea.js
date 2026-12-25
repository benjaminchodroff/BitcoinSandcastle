// The two sea beds. No drawing in here: the server uses it too. What is there on a dive is in rules.js.
export const METRE = 45; // units in a metre
export const SEAS = {
  mamsha: { long: 5200, boat: 420, wreck: 3750 }, // the Gulf: shallow and warm, with corals, seagrass, and an old dhow
  zonte: { long: 5800, boat: 420, trench: 4850 }, // the Pacific: black rock and sea fans, then a drop into the dark
};
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// How far down the bed is at x.
export function bed(beach, x) {
  const w = Math.sin(x * .0021 + 1) * 46 + Math.sin(x * .0057) * 26 + Math.sin(x * .0171 + 2) * 9;
  if (beach === 'mamsha') return 470 + 210 * ease((x - 300) / 2600) + w * (.75 - .45 * ease(1 - Math.abs(x - 3750) / 500));
  return 480 + 260 * ease((x - 300) / 2200) + 1150 * ease((x - 3500) / 900) - 480 * ease((x - 5350) / 450) + w * 1.25;
}

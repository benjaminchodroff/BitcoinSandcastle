// Shapes to fill with sand: a block, a castle wall, the alphabet and the numbers. Each is rows of dots.
const F = { A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111', Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010608101F', 3: '1E01010E01011E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C' };
export const LETTERS = Object.keys(F).filter(k => k > '9').concat(Object.keys(F).filter(k => k <= '9'));
export const NAMES = ['Block', 'Wall', ...LETTERS];
// Grains of a stencil as [across, down, up] around its middle.
export function shape(name) {
  const out = [];
  if (name === 'Block') for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (let z = 0; z < 4; z++) out.push([u, v, z]);
  else if (name === 'Wall') for (let u = -4; u <= 4; u++) for (let v = 0; v <= 1; v++) for (let z = 0; z < (u % 2 ? 4 : 6); z++) out.push([u, v, z]);
  else { const f = F[name]; for (let r = 0; r < 7; r++) { const bits = parseInt(f.substr(r * 2, 2), 16); for (let k = 0; k < 5; k++) if (bits & 16 >> k) for (let z = 0; z < 2; z++) out.push([k - 2, r - 3, z]); } }
  return out;
}
export function bucket(size) { // turned out like a real bucket: wider at the bottom
  const out = [], r = [2.3, 3.3, 4.6][size - 1], h = [5, 7, 10][size - 1];
  for (let z = 0; z < h; z++) { const q = r - z * (r * .28 / h), m = Math.ceil(q); for (let u = -m; u <= m; u++) for (let v = -m; v <= m; v++) if (u * u + v * v <= q * q) out.push([u, v, z]); }
  return out;
}
export const brush = size => size === 1 ? [[0, 0]] : size === 2 ? [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] : [-2, -1, 0, 1, 2].flatMap(u => [-2, -1, 0, 1, 2].filter(v => u * u + v * v < 6).map(v => [u, v]));

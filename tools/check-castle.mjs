// Checks castle files exactly as the game does.   npm run check -- my-castle.sandcastle.json
import { readFileSync } from 'node:fs'; import { fromText } from '../js/build/file.js';
const files = process.argv.slice(2); if (!files.length) { console.log('Usage: npm run check -- castle.sandcastle.json'); process.exit(2); }
let bad = 0; for (const f of files) try { const { sand, name } = fromText(readFileSync(f, 'utf8')), n = sand.count(), h = sand.height(); for (let i = 0; i < 300; i++) sand.step();
  console.log(`ok   ${f}: ${name || 'no name'}, ${n} grains, ${h} cells high. After 30 seconds on a dry plot: ${sand.count()} grains, ${sand.height()} high.`); } catch (e) { bad++; console.log(`BAD  ${f}: ${e.message}`); }
process.exit(bad ? 1 : 0);

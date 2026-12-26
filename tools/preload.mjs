// Lists every file of the game in index.html, so that a phone fetches them all at once instead of one after the other.
// Run it after adding or removing a file in js/: node tools/preload.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { dirname, join, relative } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
export function files(from = 'js/main.js', seen = new Set()) { if (seen.has(from)) return seen; seen.add(from); for (const [, f] of readFileSync(join(root, from), 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) files(relative(root, join(root, dirname(from), f)), seen); return seen; }
export const list = () => [...files()].sort().map(f => `<link rel="modulepreload" href="${f}">`).join('\n');
if (process.argv[1] === new URL(import.meta.url).pathname) { const p = join(root, 'index.html'); writeFileSync(p, readFileSync(p, 'utf8').replace(/<!-- files -->[^]*<!-- \/files -->/, `<!-- files -->\n${list()}\n<!-- /files -->`)); console.log(files().size, 'files'); }

// Puts the website together in site/, for Cloudflare. wrangler runs it before every publish (see wrangler.jsonc).
// On Cloudflare's own machines it runs the tests first: if one fails, nothing is published, and the game stays as it was.
import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises'; import { execSync } from 'node:child_process'; import { createRequire } from 'node:module';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
const root = new URL('..', import.meta.url).pathname, out = root + 'site/';
export const FILES = ['index.html', 'rules.html', 'style.css', 'icon.svg', 'manifest.webmanifest', 'castle.schema.json', 'CASTLE-FORMAT.md', 'js', 'examples'], ICONS = [180, 192, 512];
if (process.env.WORKERS_CI) execSync('npm test', { cwd: root, stdio: 'inherit' });
await rm(out, { recursive: true, force: true }); await mkdir(out); for (const f of FILES) await cp(root + f, out + f, { recursive: true });
await initWasm(await readFile(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm'))); const svg = await readFile(root + 'icon.svg', 'utf8');
for (const n of ICONS) await writeFile(`${out}icon-${n}.png`, new Resvg(svg, { fitTo: { mode: 'width', value: n } }).render().asPng()); // for home screens
console.log('site/ is ready');

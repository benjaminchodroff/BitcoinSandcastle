import test from 'node:test'; import assert from 'node:assert/strict'; import { readdir, stat } from 'node:fs/promises'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../js/', import.meta.url));
test('every module stays small (under 32 KB), so the game grows by adding files', async () => { for (const f of await readdir(root, { recursive: true })) { const s = await stat(root + f); if (s.isFile()) assert.ok(s.size < 32768, `${f} is ${s.size} bytes: split it`); } });

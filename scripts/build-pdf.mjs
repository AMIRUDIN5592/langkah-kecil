import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const base = new URL('../', import.meta.url);
const bundle = await build({
  absWorkingDir: fileURLToPath(base),
  entryPoints: ['scripts/pdf-runtime.mjs'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['safari16', 'chrome110'],
  minify: true,
  write: false,
  legalComments: 'inline',
});
await mkdir(new URL('src/generated/', base), { recursive: true });
await writeFile(new URL('src/generated/pdf-runtime.ts', base), 'export default ' + JSON.stringify(bundle.outputFiles[0].text) + ';\n');

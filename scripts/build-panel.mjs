import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const queryUrl =
  'https://3f3365b9-251b-4fac-a389-26646a301541.hello.atlassian-dev.net/x1/EZ945oD7pCCULsyyMwB-iSY4Wfk';
const response = await fetch(queryUrl);
if (!response.ok) throw new Error(`Decision graph snapshot failed (${response.status})`);
const snapshot = JSON.stringify(await response.json());
await writeFile('src/panel/data.json', snapshot);

await mkdir('static/panel', { recursive: true });
await build({
  entryPoints: ['src/panel/main.tsx'],
  outfile: 'static/panel/main.js',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  sourcemap: false,
  minify: true,
});
const bundle = await readFile('static/panel/main.js');
const hash = createHash('sha256').update(bundle).digest('hex').slice(0, 16);
const template = await readFile('src/panel/index.html', 'utf8');
await writeFile('static/panel/index.html', template.replace('__BUILD_HASH__', hash));
await writeFile('static/panel/data.json', snapshot);

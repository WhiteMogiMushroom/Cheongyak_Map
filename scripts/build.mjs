// 빌드: esbuild(React JSX) + Tailwind v4 compile API. 결과는 assets/ 에 저장.
import * as esbuild from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
import { compile } from '/opt/npm-tools/node_modules/tailwindcss/dist/lib.mjs';
import fs from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NM = process.env.NODE_MODULES || '/opt/npm-tools/node_modules';
await esbuild.build({
  entryPoints: [path.join(root, 'src/main.jsx')], bundle: true, minify: true, format: 'iife', target: 'es2020',
  jsx: 'automatic', nodePaths: [NM], outfile: path.join(root, 'assets/app.js'),
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
});
const twBase = path.join(NM, 'tailwindcss');
const input = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const c = await compile(input, { base: path.join(root, 'src'), loadStylesheet: async (id, b) => {
  const f = id === 'tailwindcss' ? path.join(twBase, 'index.css') : id.startsWith('tailwindcss/') ? path.join(twBase, id.slice(12)) : path.resolve(b, id);
  return { path: f, base: path.dirname(f), content: fs.readFileSync(f, 'utf8') };
} });
const cands = new Set();
for (const f of fs.readdirSync(path.join(root, 'src'))) if (/\.(jsx?|js)$/.test(f))
  for (const m of fs.readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/[^\s"'`<>{}()=,;]+/g)) cands.add(m[0]);
const css = (await esbuild.transform(c.build([...cands]), { loader: 'css', minify: true })).code;
fs.writeFileSync(path.join(root, 'assets/app.css'), css);
console.log('built', (fs.statSync(path.join(root, 'assets/app.js')).size / 1024).toFixed(0) + 'KB js,', (css.length / 1024).toFixed(0) + 'KB css');

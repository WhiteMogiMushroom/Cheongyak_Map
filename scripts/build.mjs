// 빌드: esbuild(React JSX) + Tailwind v4 compile API. 결과는 assets/ 에 저장.
// 의존성: 저장소의 node_modules(npm install) → 없으면 NODE_MODULES 환경변수 → /opt/npm-tools
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NM = [path.join(root, 'node_modules'), process.env.NODE_MODULES, '/opt/npm-tools/node_modules']
  .find(d => d && fs.existsSync(path.join(d, 'esbuild')));
if (!NM) throw new Error('esbuild를 찾지 못했어요. 먼저 npm install 하세요.');
const esbuild = await import(pathToFileURL(path.join(NM, 'esbuild/lib/main.js')).href);
const { compile } = await import(pathToFileURL(path.join(NM, 'tailwindcss/dist/lib.mjs')).href);
// 처음 쓸 때 불러오는 부분(주변 시설·QR·인쇄·공유)은 따로 나눈다 (ES 모듈 + splitting). 나뉜 조각은 assets/c/ 에 내용 해시 이름으로
const chunkDir = path.join(root, 'assets/c');
fs.rmSync(chunkDir, { recursive: true, force: true });
await esbuild.build({
  entryPoints: { app: path.join(root, 'src/main.jsx') }, bundle: true, minify: true, format: 'esm', splitting: true, target: 'es2020',
  jsx: 'automatic', nodePaths: [NM], outdir: path.join(root, 'assets'), chunkNames: 'c/[name]-[hash]', entryNames: '[name]',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  // React 대신 Preact(같은 API, 약 10KB): 첫 로딩 용량을 170KB쯤 줄인다. REACT=1 이면 원래 React 로 빌드
  alias: process.env.REACT ? {} : { 'react': 'preact/compat', 'react-dom/client': 'preact/compat/client', 'react-dom': 'preact/compat', 'react/jsx-runtime': 'preact/jsx-runtime' },
});
const twBase = path.join(NM, 'tailwindcss');
const input = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const c = await compile(input, { base: path.join(root, 'src'), loadStylesheet: async (id, b) => {
  const f = id === 'tailwindcss' ? path.join(twBase, 'index.css') : id.startsWith('tailwindcss/') ? path.join(twBase, id.slice(12)) : path.resolve(b, id);
  return { path: f, base: path.dirname(f), content: fs.readFileSync(f, 'utf8') };
} });
const cands = new Set();
for (const f of fs.readdirSync(path.join(root, 'src'))) if (/\.(jsx?|js)$/.test(f))
  for (const m of fs.readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/[^\s"'`<>{}]+/g)) cands.add(m[0]);
const css = (await esbuild.transform(c.build([...cands]), { loader: 'css', minify: true })).code;
fs.writeFileSync(path.join(root, 'assets/app.css'), css);
const chunks = fs.existsSync(chunkDir) ? fs.readdirSync(chunkDir) : [];
console.log('built', (fs.statSync(path.join(root, 'assets/app.js')).size / 1024).toFixed(0) + 'KB js (+ 나중에 받는 조각', chunks.length + '개 ' + (chunks.reduce((a, f) => a + fs.statSync(path.join(chunkDir, f)).size, 0) / 1024).toFixed(0) + 'KB),', (css.length / 1024).toFixed(0) + 'KB css');
// 캐시 무효화: index.html의 assets 경로에 내용 해시를 붙임
import crypto from 'crypto';
const h = f => crypto.createHash('md5').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
const ip = path.join(root, 'index.html');
fs.writeFileSync(ip, fs.readFileSync(ip, 'utf8')
  .replace(/assets\/app\.css(\?v=\w+)?/, `assets/app.css?v=${h('assets/app.css')}`)
  .replace(/assets\/app\.js(\?v=\w+)?/, `assets/app.js?v=${h('assets/app.js')}`)
  // 첫 화면에 바로 필요한 조각은 미리 받게 (app.js 가 정적으로 가져오는 assets/c/ 파일)
  .replace(/(<!-- preload -->)[\s\S]*?(<!-- \/preload -->)/, (m, a, b) => a + '\n' + [...new Set([...fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8').matchAll(/from"\.\/(c\/[^"]+)"/g)].map(x => x[1]))].map(f => `<link rel="modulepreload" href="assets/${f}">`).join('\n') + '\n' + b));

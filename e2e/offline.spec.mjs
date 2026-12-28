import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test, expect, seed, openFirst } from './helpers.mjs';

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

test.use({ serviceWorkers: 'allow' });
test('한 번 연 뒤에는 인터넷이 끊겨도 열린다', async ({ page, context }) => {
  // WebKit 은 Playwright 의 오프라인 흉내(setOffline)에서 서비스워커까지 막혀서, 서버를 실제로 끈다
  const server = createServer(async (q, s) => {
    const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try { const b = await readFile(path.join(process.cwd(), f)); s.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); }
    catch { s.writeHead(404).end(); }
  });
  await new Promise(ok => server.listen(0, ok));
  const url = `http://localhost:${server.address().port}/#list`;
  try {
    await seed(context);
    await page.goto(url);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const name = await openFirst(page, url);
    await page.waitForLoadState('networkidle');
    server.closeAllConnections(); await new Promise(ok => server.close(ok));
    await page.reload();
    expect(await openFirst(page, url)).toBe(name);
  } finally { server.closeAllConnections(); server.close(); }
});

import { test as base, expect } from '@playwright/test';
import path from 'node:path';

const LEAFLET = path.resolve('node_modules/leaflet/dist');
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// 외부 주소(지도 라이브러리·지도 조각)는 가짜로 돌려줘서 남의 서버 상태에 따라 실패하지 않게 한다
export async function stubNet(context) {
  await context.route(/^https?:\/\/(?!localhost[:/])/, r => {
    const u = new URL(r.request().url());
    if (u.hostname === 'unpkg.com') return r.fulfill({ path: path.join(LEAFLET, u.pathname.split('/dist/')[1]) });
    if (u.hostname === 'tile.openstreetmap.org') return r.fulfill({ body: PIXEL, contentType: 'image/png' });
    return r.abort();
  });
}

// 처음 안내·화면 안내를 이미 본 상태로 시작. extra 는 cy_ 를 뺀 이름 → 값. 이미 있는 값은 두어 새로 고침 뒤 저장을 볼 수 있게
export async function seed(context, extra = {}) {
  await context.addInitScript(o => {
    if (localStorage.getItem('cy_onboarded')) return;
    for (const [k, v] of Object.entries(o)) localStorage.setItem('cy_' + k, JSON.stringify(v));
  }, { onboarded: true, tour: true, ...extra });
}

// 인터넷이 안 될 때 브라우저가 남기는 말 (앱 오류가 아님)
const NET_ERR = /Failed to (load resource|preconnect)|(Fetch API cannot|Cannot) load|FetchEvent\.respondWith/;
// 모든 테스트에서 자바스크립트 오류가 하나라도 나면 실패
export const test = base.extend({
  context: async ({ context }, use) => {
    const errors = [];
    const add = t => { if (!NET_ERR.test(t)) errors.push(t); };
    context.on('weberror', e => add(String(e.error())));
    context.on('console', m => { if (m.type() === 'error') add(m.text()); });
    await stubNet(context);
    await use(context);
    expect(errors, '자바스크립트 오류').toEqual([]);
  },
});
export { expect };

export const nav = (page, name) => page.getByRole('navigation').getByRole('button', { name, exact: true });
// 지금 보이는 탭 (한 번 연 탭은 숨긴 채 남아 있다)
export const pane = page => page.locator('main > div:not(.hidden)').last();
export const sheet = page => page.getByRole('dialog').last();
export const stored = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem('cy_' + k)), k);

export async function openFirst(page, url = '#list') {
  await page.goto(url);
  const h = pane(page).locator('h3 button').first();
  const name = await h.innerText();
  await h.click();
  await expect(sheet(page).getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
  return name;
}

// 화면이 옆으로 밀리지 않는지
export const noSideScroll = page => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: '옆으로 넘침' }).toBeLessThanOrEqual(0);

// 결과 보고서에 화면 그림 남기기 (움직임은 끝난 모습으로)
export const shot = async (page, info, name) => info.attach(name, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });

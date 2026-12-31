import { readFile } from 'node:fs/promises';
import { test, expect, nav, pane, sheet, stored, seed, openFirst, noSideScroll, shot } from './helpers.mjs';

const TABS = ['홈', '목록', '지도', '일정', '자금', '계획'];

test('처음 열면 안내 3단계를 마치고 화면 안내까지 본다', async ({ page }) => {
  await page.goto('');
  await expect(sheet(page)).toContainText('시작하기 1/3');
  await sheet(page).getByRole('button', { name: '혼인신고 함' }).click();
  await sheet(page).getByLabel('혼인신고 연월').fill('2025-03');
  await sheet(page).getByRole('button', { name: '1명', exact: true }).click();
  await sheet(page).getByRole('button', { name: '다음' }).click();
  await sheet(page).getByLabel('본인 연봉').fill('4200');
  await sheet(page).getByRole('button', { name: '다음' }).click();
  await sheet(page).getByRole('button', { name: '다 했어요' }).click();
  expect(await stored(page, 'profile')).toMatchObject({ status: 'married', marry: '2025-03', kids: 1, inc1: 4200 });
  await expect(sheet(page)).toContainText('화면 안내 1/3');
  await sheet(page).getByRole('button', { name: '다음' }).click();
  await sheet(page).getByRole('button', { name: '다음' }).click();
  await sheet(page).getByRole('button', { name: '시작하기' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const [theme, scale] of [['light', 1], ['dark', 1.2]])
  test(`탭 6개가 넘치지 않고 열린다 (${theme}, 글자 ${scale}배)`, async ({ page, context }, info) => {
    await seed(context, { ui: { theme, scale } });
    await page.goto('');
    for (const t of TABS) {
      await nav(page, t).click();
      await expect(pane(page)).toBeVisible();
      if (t === '지도') await expect(page.locator('.leaflet-container .pin').first()).toBeVisible();
      await noSideScroll(page);
      // 아래(PC는 왼쪽) 메뉴가 늘 화면 안에 있어야 다른 탭으로 갈 수 있다
      await expect(nav(page, '계획')).toBeInViewport({ ratio: 1 });
      await shot(page, info, `${t}-${theme}`);
    }
  });

test('목록에서 찾고 관심에 담으면 다시 열어도 남는다', async ({ page, context }) => {
  await seed(context);
  await page.goto('#list');
  const names = pane(page).locator('h3 button');
  const all = await names.count();
  await page.getByLabel('단지 검색').fill('마포');
  await expect.poll(() => names.count()).toBeLessThan(all);
  await expect(names.first()).toBeVisible();
  const card = pane(page).locator('.cursor-pointer').filter({ has: page.locator('h3') }).first();
  await card.getByRole('button', { name: '관심', exact: true }).click();
  await expect(card.getByRole('button', { name: '관심 빼기' })).toBeVisible();
  await page.reload();
  expect(await stored(page, 'fav')).toHaveLength(1);
  await page.getByRole('button', { name: '관심 단지만' }).click();
  await expect(names).toHaveCount(1);
});

test('상세의 탭 5개가 모두 열린다', async ({ page, context }, info) => {
  await seed(context);
  await openFirst(page);
  for (const t of ['요약', '돈', '출퇴근', '주변', '정보']) {
    const b = sheet(page).getByRole('button', { name: t, exact: true });
    await b.click();
    await expect(b).toHaveClass(/bg-brand-600/);
    await shot(page, info, `상세-${t}`);
  }
  await sheet(page).getByRole('button', { name: '닫기' }).first().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('평면도를 크게 보고 확대한다', async ({ page, context }) => {
  await seed(context);
  await page.goto('#list');
  await page.getByRole('button', { name: '평면도 크게 보기' }).first().click();
  const img = sheet(page).getByRole('img');
  await expect.poll(() => img.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
  const w = (await img.boundingBox()).width;
  await sheet(page).getByRole('button', { name: '확대' }).click();
  await expect.poll(async () => (await img.boundingBox()).width).toBeGreaterThan(w * 1.3);
});

test('두 곳을 비교하고 그림으로 저장하고 인쇄 창을 연다', async ({ page, context }, info) => {
  await seed(context);
  await page.goto('#list');
  for (const i of [0, 1]) await page.getByRole('checkbox', { name: '비교에 추가' }).nth(i).check();
  await page.getByRole('button', { name: '2곳 비교하기' }).click();
  await expect(sheet(page).getByRole('row', { name: /월 주거비/ }).first()).toBeVisible();
  await shot(page, info, '비교');

  const [file] = await Promise.all([page.waitForEvent('download'), sheet(page).getByRole('button', { name: '이미지로' }).click()]);
  const png = await readFile(await file.path());
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.length).toBeGreaterThan(20_000);
  await info.attach('비교-그림', { body: png, contentType: 'image/png' });

  const [pop] = await Promise.all([page.waitForEvent('popup'), sheet(page).getByRole('button', { name: '인쇄' }).click()]);
  await expect(pop.locator('tbody tr')).toHaveCount(2);
});

test('비교 줄: 한 곳만 골라도 안내가 뜨고, 네 번째는 막고 알려 준다', async ({ page, context }, info) => {
  await seed(context);
  await page.goto('#list');
  const box = page.getByRole('checkbox', { name: '비교에 추가' });
  await box.nth(0).check();
  await expect(page.getByText('한 곳 골랐어요')).toBeVisible();
  for (const i of [1, 2]) await box.nth(i).check();
  await box.nth(3).click();
  await expect(page.getByText('비교는 3곳까지예요')).toBeVisible();
  await expect(box.nth(3)).not.toBeChecked();
  await shot(page, info, '비교-줄');
  await page.getByRole('button', { name: '지우기', exact: true }).click();
  await expect(page.getByRole('button', { name: /곳 비교하기/ })).toHaveCount(0);
  await expect(box.nth(0)).not.toBeChecked();
});

test('홈의 가능·관심 숫자를 누르면 그만큼만 목록에 나온다', async ({ page, context }) => {
  await seed(context, { fav: ['hyochang'] });
  await page.goto('');
  const names = pane(page).locator('h3 button');
  const n = +(await page.getByRole('button', { name: /^가능 \d+곳/ }).innerText()).match(/\d+/)[0];
  await page.getByRole('button', { name: /^가능 \d+곳/ }).click();
  await expect(names).toHaveCount(n);
  await expect(page).toHaveTitle('목록 · 청약맵');
  await nav(page, '홈').click();
  await page.getByRole('button', { name: '관심 1곳 목록 보기' }).click();
  await expect(names).toHaveCount(1);
});

test('상세 창의 손잡이를 아래로 끌면 닫히고, 조금만 끌면 그대로다', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'iphone', 'PC 화면에는 손잡이가 없다');
  await seed(context);
  await openFirst(page);
  await page.waitForTimeout(400);
  const grab = sheet(page).locator('.cursor-grab');
  const pull = async dy => {
    const b = await grab.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x, y); await page.mouse.down();
    for (const k of [0.3, 0.6, 1]) { await page.mouse.move(x, y + dy * k); await page.waitForTimeout(60); }
    await page.mouse.up();
  };
  await pull(30);
  await page.waitForTimeout(300);
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await pull(220);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('자금: 바로 가기로 옮겨 가고 단지는 나눠서 보여 준다', async ({ page, context }) => {
  await seed(context);
  await page.goto('#money');
  await page.getByRole('group', { name: '자금 탭 바로 가기' }).getByRole('button', { name: '단지별 자금' }).click();
  await expect(page.getByRole('heading', { name: '후보별 필요 자금' })).toBeInViewport();
  const more = page.getByRole('button', { name: /곳 더 보기/ });
  const cards = page.locator('#m-need li button');
  await expect(cards).toHaveCount(10);
  await more.click();
  await expect(cards).toHaveCount(30);
  await noSideScroll(page);
});

test('자금: 접힌 칸은 바로 가기로 펼쳐지고, 연봉을 넣어 둔 내 정보는 접혀 있다', async ({ page, context }, info) => {
  await seed(context, { profile: { inc1: 4000, inc2: 3000 } });
  await page.goto('#money');
  const me = page.locator('#m-me button').first();
  await expect(me).toHaveAttribute('aria-expanded', 'false');
  await expect(me).toContainText('7,000만');
  await shot(page, info, '자금');
  const bar = page.getByRole('group', { name: '자금 탭 바로 가기' });
  await bar.getByRole('button', { name: '내 정보' }).click();
  await expect(page.getByText('본인 연봉 (세전)')).toBeInViewport();
  await page.getByRole('button', { name: '대출 조건 안내로 이동' }).click();
  await expect(page.getByRole('heading', { name: /신혼 버팀목 소득 기준/ })).toBeInViewport();
  await noSideScroll(page);
  // 직접 접으면 다음에 열어도 그대로
  await page.locator('#loan-guide button').first().click();
  await expect(page.locator('#loan-guide button').first()).toHaveAttribute('aria-expanded', 'false');
});

test('일정: 다가오는 접수를 열고, 달력에서 날짜를 누르면 그날 일정만 보인다', async ({ page, context }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-29T10:00:00+09:00'));
  await seed(context);
  await page.goto('#cal');
  await expect(pane(page)).toContainText('이 달에는 일정이 없어요');
  await page.getByRole('button', { name: /다음 일정 보기: 1\.4/ }).click();
  await expect(page.getByRole('heading', { name: '1.4(월) 일정' })).toBeVisible();
  // 접수 기간 가운데 날에도 나온다
  await page.getByRole('button', { name: /^1월 12일/ }).click();
  const row = pane(page).getByRole('button', { name: /접수 1\.11\(월\)~1\.13\(수\)/ });
  await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await shot(page, info, '일정-날짜');
  await page.getByRole('button', { name: '1월 전체 보기' }).click();
  await expect(page.getByRole('heading', { name: '1월 일정', exact: true })).toBeVisible();
  await noSideScroll(page);
  await pane(page).getByRole('button', { name: /^D-13/ }).click();
  await expect(sheet(page)).toContainText('1지망 고르기');
});

test('지도에서 핀을 누르면 단지 카드와 상세가 열린다', async ({ page, context }) => {
  await seed(context);
  await page.goto('#map');
  const pins = page.locator('.leaflet-marker-icon:has(.pin)');
  await expect(pins.first()).toBeVisible();
  // 확대 버튼이 '출퇴근 범위' 버튼을 가리면 안 된다
  const a = await page.getByRole('button', { name: '출퇴근 범위' }).boundingBox(), z = await page.locator('.leaflet-control-zoom').boundingBox();
  expect(a.x + a.width <= z.x || a.y + a.height <= z.y, '버튼 겹침').toBe(true);
  // 핀끼리 겹쳐 있어서 손가락 대신 그 핀에 바로 누름을 보낸다
  await pins.first().dispatchEvent('click');
  await page.getByRole('button', { name: '자세히 보기 · 경로' }).click();
  await expect(page.getByRole('button', { name: '접기', exact: true })).toBeVisible();
});

test('공유 링크로 다른 기기에 옮긴다', async ({ page, context, browser }) => {
  await seed(context, { fav: ['hyochang'], memo: { hyochang: '언덕 있음' } });
  await context.addInitScript(() => { navigator.share = async d => { window.__shared = d; }; });
  await page.goto('#money');
  await page.getByRole('group', { name: '자금 탭 바로 가기' }).getByRole('button', { name: '백업·공유' }).click();
  await page.getByRole('button', { name: '공유 링크' }).click();
  await expect.poll(() => page.evaluate(() => window.__shared?.url)).toContain('#import=z');
  const url = await page.evaluate(() => window.__shared.url);

  const other = await browser.newContext({ serviceWorkers: 'block' });
  const p2 = await other.newPage();
  p2.on('dialog', d => d.accept());
  await p2.goto(url);
  await expect(p2.getByRole('navigation')).toBeVisible();
  expect(await stored(p2, 'fav')).toEqual(['hyochang']);
  expect(await stored(p2, 'memo')).toEqual({ hyochang: '언덕 있음' });
  await other.close();
});

test('QR 코드를 만들고 백업 파일을 받아 되돌린다', async ({ page, context }) => {
  await seed(context, { memo: { a: '처음' } });
  await page.goto('#money');
  await page.getByRole('group', { name: '자금 탭 바로 가기' }).getByRole('button', { name: '백업·공유' }).click();
  await page.getByRole('button', { name: 'QR 코드', exact: true }).click();
  await expect(sheet(page).locator('svg path').last()).toBeVisible();
  await expect(sheet(page)).toBeFocused();   // 열리면 창으로 초점이 옮겨진다
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '파일로 백업' }).click()]);
  const saved = await file.path();
  await page.evaluate(() => localStorage.setItem('cy_memo', '{"a":"바뀜"}'));
  page.on('dialog', d => d.accept());
  await page.locator('#backup input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: await readFile(saved) });
  await expect.poll(() => stored(page, 'memo').catch(() => null)).toEqual({ a: '처음' });
});

test('메모 사진을 붙이면 다시 열어도 남는다', async ({ page, context }) => {
  await seed(context);
  await openFirst(page);
  await sheet(page).locator('label:has-text("캡처 붙이기") input').setInputFiles('icons/icon-512.png');
  const photo = page.getByAltText('메모 사진');
  await expect.poll(() => photo.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
  await page.reload();
  await openFirst(page);
  await expect.poll(() => photo.evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
});

test('단지를 직접 추가한다 (날짜 칸)', async ({ page, context }) => {
  await seed(context);
  await page.goto('#list');
  await page.getByRole('button', { name: /직접 추가/ }).click();
  const s = sheet(page);
  await expect(s).toBeFocused();   // 열리면서 초점이 창으로 옮겨진 뒤에 입력해야 글자가 엉뚱한 곳으로 가지 않는다
  await s.getByLabel('단지 이름').fill('우리동네 행복주택');
  await s.getByLabel('전용면적').fill('36');
  await s.getByLabel('보증금').fill('9000');
  await s.getByLabel('월세').fill('30');
  await s.getByLabel('접수일').fill('2027-03-02');
  await s.getByRole('button', { name: /추가|저장/ }).last().click();
  await expect.poll(() => stored(page, 'mine')).toMatchObject([{ name: '우리동네 행복주택', apply: '2027-03-02' }]);
  await page.getByLabel('단지 검색').fill('우리동네');
  await expect(pane(page).locator('h3 button')).toHaveText(['우리동네 행복주택']);
});

test('아이폰에서 입력칸을 눌러도 화면이 확대되지 않는다', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, '아이폰만');
  await seed(context);
  await page.goto('');
  for (const t of TABS) await nav(page, t).click();
  await nav(page, '목록').click();
  await pane(page).locator('h3 button').first().click();
  // iOS 사파리는 글자가 16px 보다 작은 칸을 누르면 화면을 확대하고, 닫아도 되돌리지 않는다
  const small = await page.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=range],[type=file]),select,textarea')]
    .filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => `${e.tagName} ${e.type} ${e.ariaLabel || e.placeholder}`));
  expect(small).toEqual([]);
});

test('미리내집 전체 단지 목록: 자치구로 거르고 내 돈 순으로 본다', async ({ page, context }, info) => {
  await context.clock.setFixedTime(new Date('2027-01-04T03:00:00Z'));
  await seed(context);
  await page.goto('#list');
  await page.getByLabel('단지 검색').fill('마포더퍼스트 59');
  await pane(page).locator('h3 button').first().click();
  await sheet(page).getByRole('button', { name: /제9차 미리내집 87개 단지/ }).click();
  await expect(sheet(page)).toContainText('87개 단지 · 823세대');
  await sheet(page).getByLabel('자치구').selectOption('마포구');
  await expect(sheet(page)).toContainText('3개 단지 · 89세대');
  await expect(sheet(page).getByRole('listitem').first()).toContainText('44㎡');
  await noSideScroll(page);
  await shot(page, info, '미리내집-전체');
});

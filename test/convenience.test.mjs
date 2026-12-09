import test from 'node:test'; import assert from 'node:assert/strict';
import { COMPLEXES } from '../src/data.js';
import { DEFAULTS, calcAll } from '../src/calc.js';
import { DEFAULT_PLACES } from '../src/route.js';

const R = calcAll(DEFAULTS, { places: DEFAULT_PLACES, cache: {} });

test('빠른 필터: 운용자 기본값 + 사용자 덮어쓰기, 켠 조건만 적용', async () => {
  const { qfConfig, qfPass } = await import('../src/quickf.js');
  const { QUICK_FILTERS } = await import('../src/config.js');
  const cfg = qfConfig({ monthly: { v: 60 }, area: { on: true } });
  assert.equal(cfg.length, QUICK_FILTERS.length);
  assert.equal(cfg.find(f => f.id === 'monthly').v, 60);
  assert.equal(cfg.find(f => f.id === 'area').on, true);
  assert.equal(cfg.find(f => f.id === 'walk').v, QUICK_FILTERS.find(f => f.id === 'walk').v);
  const all = COMPLEXES.filter(c => qfPass(cfg, new Set(), c, R[c.id]));
  assert.equal(all.length, COMPLEXES.length);
  const cheap = COMPLEXES.filter(c => qfPass(cfg, new Set(['monthly']), c, R[c.id]));
  assert.ok(cheap.length > 0 && cheap.every(c => R[c.id].monthly <= 60));
  const both = COMPLEXES.filter(c => qfPass(cfg, new Set(['monthly', 'walk']), c, R[c.id]));
  assert.ok(both.every(c => c.walk <= 10 && R[c.id].monthly <= 60));
  for (const f of cfg) assert.equal(typeof f.label(f.v), 'string');
});

test('다음 할 일: ★ 우선, 같은 날 접수 묶기', async () => {
  const { targetsOf, nextApply } = await import('../src/todof.js');
  const t = targetsOf(R, new Set(['dangsan', 'hyochang']));
  assert.equal(t.from, 'fav'); assert.deepEqual(t.list.map(c => c.id).sort(), ['dangsan', 'hyochang']);
  assert.equal(targetsOf(R, new Set()).from, 'auto');
  const n = nextApply(COMPLEXES.filter(c => c.pan === '◎'));
  assert.ok(n && n.list.every(c => c.apply === n.date));
});

test('압축 공유 링크: 되돌리면 같은 값, 예전 링크도 읽힘', async () => {
  const { encZ, decZ, enc } = await import('../src/share.js');
  const o = { ids: ['dangsan', 'hyochang'], m: { dangsan: '역 가까움 · 한글 메모' }, big: 'x'.repeat(2000) };
  const z = await encZ(o);
  assert.ok(z.startsWith('z') && z.length < 400);
  assert.deepEqual(await decZ(z), o);
  assert.deepEqual(await decZ(enc({ a: 1 })), { a: 1 });
});

test('기준판: 제도별 판정 묶음, 기준 연도 지나면 확인 권유', async () => {
  const { snapshot, yearStale, CRIT_VER, PROFILE0 } = await import('../src/elig.js');
  const s = snapshot({ ...PROFILE0, inc1: 5000, inc2: 4000 }, COMPLEXES);
  assert.ok('happy' in s && !('sale' in s));
  assert.equal(yearStale(new Date(CRIT_VER.year, 11, 1)), false);
  assert.equal(yearStale(new Date(CRIT_VER.year + 1, 3, 1)), true);
});

test('예비번호 흐름: 자료 단지는 앱 id, 속도·개월 계산', async () => {
  const { WAIT, WAIT_POSTS, waitRate, monthsFor } = await import('../src/waitflow.js');
  const ids = new Set(COMPLEXES.map(c => c.id));
  assert.ok(Object.keys(WAIT).length >= 15);
  for (const [id, rows] of Object.entries(WAIT)) { assert.ok(ids.has(id), id); for (const r of rows) { assert.ok(WAIT_POSTS[r[4]], r[4]); assert.ok(r[1] > 0 && r[3] >= 0); } }
  const w = waitRate('dangsan'); // 2025-2 예비 6차 4번까지 → 12개월 4번
  assert.ok(Math.abs(w.perMonth - 4 / 12) < 1e-9);
  assert.equal(monthsFor(2, w), 6);
  assert.equal(waitRate('nope'), null);
});

test('지난 경쟁률 요약 문구', async () => {
  const { compText, roundLabel } = await import('../src/comphist.js');
  assert.equal(compText({ id: 'dangsan' }), '228 : 1');
  assert.equal(compText({ id: 'hyochang' }), '81.1 : 1 (청년)');
  assert.equal(compText({ id: 'nope' }), '자료 없음');
  assert.equal(roundLabel('2024-1R'), '2024년 서울리츠');
});

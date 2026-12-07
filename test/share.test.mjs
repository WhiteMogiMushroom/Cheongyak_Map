import test from 'node:test'; import assert from 'node:assert/strict';
import { enc, dec, collect, restore, SHARE } from '../src/share.js';
import { validate } from '../scripts/validate.mjs';
import { COMPLEXES } from '../src/data.js';

const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), m }; };
test('공유 링크 인코딩: 한글·특수문자 왕복', () => {
  const o = { memo: { a: '효창공원앞 ★ 좋음 / 100%' }, fav: ['x'] };
  const s = enc(o);
  assert.match(s, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(dec(s), o);
});
test('공유 대상에서 API 키·경로 캐시 제외', () => {
  const st = mem(); st.setItem('cy_profile', '{"inc1":1}'); st.setItem('cy_odsay', '"secret"'); st.setItem('cy_routes', '{}');
  const o = collect(SHARE, st);
  assert.deepEqual(Object.keys(o), ['profile']);
  const st2 = mem(); assert.equal(restore({ ...o, evil: 1 }, st2), 1);
  assert.equal(st2.getItem('cy_profile'), '{"inc1":1}');
});
test('현재 데이터는 검증 통과', () => {
  assert.deepEqual(validate().errs, []);
});
test('검증이 실수를 잡음', () => {
  const c = { ...COMPLEXES[0], id: 'bad', apply: '2027-12-01', contract: '2027-01-01', lat: 35.1, st: '없는역' };
  const { errs } = validate([c]);
  assert.ok(errs.some(e => /일정 순서/.test(e)));
  assert.ok(errs.some(e => /수도권 밖/.test(e)));
  assert.ok(errs.some(e => /역 이름/.test(e)));
});

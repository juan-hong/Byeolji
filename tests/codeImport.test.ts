// 다른 지도의 기록 코드 풀기와 번호 잇기
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { CODE_SITES, matchCode, openCode } from '../src/lib/codeImport.ts';

const site = CODE_SITES.alkapa;
const code = (o: unknown) => site.head + deflateSync(JSON.stringify(o)).toString('base64url');

test('코드에서 체크 목록을 꺼냄. 앞뒤 글과 줄바꿈이 섞여도 됨', async () => {
  const list = ['sp:live:collectibles:109010', 'sp:tasks:11110304'];
  const c = code({ v: 1, g: 'sp', c: list, m: {} });
  assert.deepEqual(await openCode(`  ${c.slice(0, 40)}\n${c.slice(40)} `, site), list);
});

test('코드가 아니거나 잘렸으면 null', async () => {
  const c = code({ c: Array.from({ length: 200 }, (_, i) => 'sp:tasks:' + i * 7919) });
  for (const x of ['', 'hello', site.head, c.slice(0, c.length >> 1), code({ v: 1 }), code(null)]) assert.equal(await openCode(x, site), null);
});

test('브라우저에 저장된 값에서 목록을 꺼냄', async () => {
  const { incin, wutheringgg } = CODE_SITES;
  assert.deepEqual(await openCode(' {"134750471":true,"5":false} ', incin), ['entity:134750471']);
  assert.deepEqual(await openCode('{"1":{"MarkTitle":"a","Locations":[39783257,-172279]},"2":{"Locations":[]}}', wutheringgg), ['spot:39783257', 'spot:-172279']);
  for (const x of ['', 'undefined', 'null', '{}', '[1]', '{"a":true}']) for (const s of [incin, wutheringgg]) assert.equal(await openCode(x, s), null);
  assert.deepEqual(matchCode(['spot:-172279', 'spot:7'], { spot: { '-172279': 9 } }, new Set([9])), { found: [9], miss: 1 });
});

test('AppSample: 번호 목록을 표로 이음. 표에 없는 번호는 같은 번호가 있어도 안 이음', async () => {
  const { appsample } = CODE_SITES;
  const list = await openCode('[\n  "1301",\n  "50093",\n  "77"\n]', appsample);
  assert.deepEqual(list, ['as:1301', 'as:50093', 'as:77']);
  assert.deepEqual(matchCode(list!, { as: { 1301: 1301, 50093: 1000222 } }, new Set([1301, 1000222, 77])), { found: [1301, 1000222], miss: 1 });
  for (const x of ['', 'undefined', '[]', '{"a":1}', '["a"]', '5']) assert.equal(await openCode(x, appsample), null);
});

test('종류가 다르면 번호가 같아도 안 이음', () => {
  const table = { collectibles: { 100101001: 13000001 }, tasks: { 5: 13000002 } };
  const r = matchCode(['sp:live:collectibles:100101001', 'sp:collectibles:109010', 'sp:tasks:5', 'sp:tasks:109010', 'sp:live:talk:109010', 'sp:toString:1'], table, new Set([13000001, 13000002, 109010]));
  assert.deepEqual(r, { found: [13000001, 109010, 13000002], miss: 3 });
});

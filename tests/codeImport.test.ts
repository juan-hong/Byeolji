// 다른 지도의 기록 코드 풀기와 번호 잇기
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { CODE_SITES, matchCode, matchPins, openCode, openPins, type NearTable } from '../src/lib/codeImport.ts';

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
  for (const x of ['', 'undefined', 'null', '[1]', '{"a":true}']) for (const s of [incin, wutheringgg]) assert.equal(await openCode(x, s), null);
  for (const s of [incin, wutheringgg]) assert.deepEqual(await openCode('{}', s), []);
  // 솔리스킨(20)만 다른 표
  assert.deepEqual(await openCode('{"20":{"Locations":[5]},"9":{}}', wutheringgg), ['soliskin:5']);
  assert.deepEqual(await openCode('{"13":{"Locations":[5]},"15":{"Locations":[-6]},"99":{"Locations":[7]}}', wutheringgg), ['music:5', 'palette:-6', 'boss:7']);
  assert.deepEqual(matchCode(['spot:-172279', 'spot:7'], { spot: { '-172279': 9 } }, new Set([9])), { found: [9], miss: 1 });
});

test('incin: 솔라리스 밖은 번호 앞에 맵이 붙음. 이상한 번호가 섞여도 나머지는 이음', async () => {
  const list = await openCode('{"5":true,"906_5":true,"905_902_7":true,"?":true}', CODE_SITES.incin);
  assert.deepEqual(list, ['entity:5', 'entity:906_5', 'entity:905_7', 'entity:?']);
  assert.deepEqual(matchCode(list!, { entity: { 5: 1, '906_5': 2, '905_7': 3, 7: 4 } }, new Set([1, 2, 3, 4])), { found: [1, 2, 3], miss: 1 });
});

test('AppSample: 번호 목록을 표로 이음. 표에 없는 번호는 같은 번호가 있어도 안 이음', async () => {
  const { appsample } = CODE_SITES;
  const list = await openCode('[\n  "1301",\n  "50093",\n  "77"\n]', appsample);
  assert.deepEqual(list, ['as:1301', 'as:50093', 'as:77']);
  assert.deepEqual(matchCode(list!, { as: { 1301: 1301, 50093: 1000222 } }, new Set([1301, 1000222, 77])), { found: [1301, 1000222], miss: 1 });
  assert.deepEqual(await openCode('[]', appsample), []);
  for (const x of ['', 'undefined', '{"a":1}', '["a"]', '5']) assert.equal(await openCode(x, appsample), null);
});

test('종류가 다르면 번호가 같아도 안 이음', () => {
  const table = { collectibles: { 100101001: 13000001 }, tasks: { 5: 13000002 } };
  const r = matchCode(['sp:live:collectibles:100101001', 'sp:collectibles:109010', 'sp:tasks:5', 'sp:tasks:109010', 'sp:live:talk:109010', 'sp:toString:1'], table, new Set([13000001, 13000002, 109010]));
  assert.deepEqual(r, { found: [13000001, 109010, 13000002], miss: 3 });
});

test('명조맵스: 체크한 핀을 좌표로 맞춤. 등급이 다르거나 멀거나 애매하면 뺌', () => {
  const t: NearTable = { k: 0.5, maps: { 0: [[100, 100, 0, 0, 1000, 1000]] }, kinds: { 1: [1] }, chests: [3], tiers: { 0: [701], 16: [702, 751] } };
  const spots: [number, number, number, number][] = [[10, 1, 150, 150], [11, 701, 200, 200], [12, 702, 202, 200], [13, 702, 300, 300], [14, 702, 302, 300], [15, 1, 1500, 150]];
  // 비콘, 바로 옆에 등급 다른 상자, 유산 없는 자리
  assert.deepEqual(matchPins([[1, 0, 101, 99, 3], [3, 0, 201, 200, 24], [3, 0, 200, 200, 0]], t, spots), { found: [11, 10, 12], miss: 0 });
  // 두 상자 한가운데, 40m 떨어짐, 모르는 등급·분류·지도, 다른 지도 칸
  assert.deepEqual(matchPins([[3, 0, 402, 400, 16], [1, 0, 140, 100, 3], [3, 0, 200, 200, 64], [43, 0, 100, 100, 0], [1, 7, 100, 100, 3], [1, 0, 2800, 100, 3]], t, spots), { found: [], miss: 6 });
});

test('좌표로 맞추는 지도: 복사한 값이 아니면 null, 체크가 없으면 빈 목록', () => {
  const { wumamaps, silverpalace } = CODE_SITES;
  assert.deepEqual(openPins(' [[1,0,-784,2912.5,3]] ', wumamaps), [[1, 0, -784, 2912.5, 3]]);
  assert.deepEqual(openPins('[["can-conch",0.5,0.25]]', silverpalace), [['can-conch', 0, 3072, 1024, 0]]);
  for (const s of [wumamaps, silverpalace]) {
    assert.deepEqual(openPins('[]', s), []);
    for (const x of ['', 'undefined', '{}', 'null', '[1]', '[[1,2]]', '[[1,0,"a",1,3]]', '[[1,0,null,1,3]]', '[["a","b","c"]]']) assert.equal(openPins(x, s), null, x);
  }
});

test('명조맵스: 따옴표째 복사해도 읽고, 값이 빈 핀 때문에 전체가 막히지 않음', () => {
  const { wumamaps } = CODE_SITES;
  assert.deepEqual(openPins("'[[1,0,-784,2912,3]]'", wumamaps), [[1, 0, -784, 2912, 3]]);
  // 비콘은 flag 가 비어도 이음. 상자는 등급을 몰라서, 좌표가 빈 핀은 자리를 몰라서 뺌
  const pins = openPins('[[1,0,10,10,null],[3,0,50,50,null],[1,0,null,10,3]]', wumamaps)!;
  const t: NearTable = { k: 1, maps: { 0: [[0, 0, 0, 0, 100, 100]] }, kinds: { 1: [1] }, chests: [3], tiers: { 0: [701] } };
  assert.deepEqual(matchPins(pins, t, [[7, 1, 10, 10], [8, 701, 50, 50]]), { found: [7], miss: 2 });
});

test('명조 사이트끼리 남의 기록을 자기 것으로 읽지 않음', async () => {
  const text: Record<string, string> = { wumamaps: '[[1,0,-784,2912,3]]', appsample: '[123,456]', incin: '{"938701185":true}', 'thgl-wuwa': '["40750008@-743875.69:-103311.98"]', wutheringgg: '{"20":{"Locations":[5]}}' };
  for (const [k, x] of Object.entries(text)) for (const s of Object.values(CODE_SITES).filter((v) => v.game === 'wuwa'))
    assert.equal((s.near ? openPins(x, s) : await openCode(x, s)) !== null, s.key === k, k + ' -> ' + s.key);
});

test('silverpalace.app: 5px 안 같은 종류만. 겹친 자리는 둘 다 완료했을 때만', () => {
  const t: NearTable = { k: 1, limit: 5, maps: { 0: [[0, 0, 0, 0, 6144, 4096]] }, kinds: { food: [36], chest: [1, 21] }, chests: [], tiers: {} };
  const spots: [number, number, number, number][] = [[1, 36, 100, 100], [2, 36, 100, 100], [3, 1, 300, 300], [4, 21, 500, 500], [5, 1, 700, 5000]];
  assert.deepEqual(matchPins([['chest', 0, 300.5, 300, 0], ['chest', 0, 500, 500.4, 0], ['chest', 0, 306, 300, 0], ['custom', 0, 300, 300, 0]], t, spots), { found: [4, 3], miss: 2 });
  assert.equal(matchPins([['food', 0, 100.4, 100, 0]], t, spots).miss, 1);
  assert.deepEqual(matchPins([['food', 0, 100.4, 100, 0], ['food', 0, 100.3, 100, 0]], t, spots).miss, 0);
});

test('명조맵스: 붙어 있는 상자. 한 자리에 핀 하나, 둘 다 체크했을 때만 둘 다 옮김', () => {
  const t: NearTable = { k: 1, maps: { 0: [[0, 0, 0, 0, 1000, 1000]] }, kinds: {}, chests: [3], tiers: { 16: [702] } };
  const two: [number, number, number, number][] = [[1, 702, 100, 100], [2, 702, 106, 100]];
  assert.deepEqual(matchPins([[3, 0, 102, 100, 16], [3, 0, 104, 100, 16]], t, two), { found: [1, 2], miss: 0 });
  assert.deepEqual(matchPins([[3, 0, 103, 100, 16]], t, two), { found: [], miss: 1 });
  // 별지에는 하나뿐인 곳에 핀 둘
  assert.deepEqual(matchPins([[3, 0, 100, 100, 16], [3, 0, 103, 100, 16]], t, [two[0]]), { found: [1], miss: 1 });
});

test('th.gl 명조: 번호에 좌표 끝자리를 붙여 맵끼리 겹친 번호를 가름', async () => {
  const th = CODE_SITES['thgl-wuwa'];
  const list = await openCode('["40750008@-743875.69:-103311.98","Monster012_7@0.5:1","eq_5@1:1","SpecialElite_Abc@1:1","?"]', th);
  assert.deepEqual(list, ['th:40750008_233', 'th:7_150', 'th:?2', 'th:?3', 'th:?4']);
  assert.deepEqual(matchCode(list!, { th: { '40750008_233': 1, '7_151': 2 } }, new Set([1, 2])), { found: [1], miss: 4 });
  assert.deepEqual(await openCode('[]', th), []);
  for (const x of ['', '["1301"]', '[1]', '["a@b:c"]']) assert.equal(await openCode(x, th), null, x);
});

test('th.gl 실버 팰리스: 종류별 번호. 다른 실버 팰리스 사이트가 자기 것으로 안 읽음', async () => {
  const { alkapa, silverpalace, 'thgl-silver': th } = CODE_SITES;
  const text = '["collect_109010@1.5:-2","duct_7@1:1","ascent_device_100_3@1:1","40750008@1:1"]';
  const list = await openCode(text, th);
  assert.deepEqual(list, ['collectibles:109010', 'duct:7', 'ascent_device_100:3', 'th:?3']);
  assert.deepEqual(matchCode(list!, { collectibles: {}, duct: { 7: 1100000007 } }, new Set([109010, 1100000007])), { found: [109010, 1100000007], miss: 2 });
  assert.equal(await openCode(text, alkapa), null);
  assert.equal(openPins(text, silverpalace), null);
  assert.equal(await openCode('[["food",0.5,0.5]]', th), null);
});

test('th.gl 원신: 지도 이름이 없어도 같은 종류가 있는 지도로 이음. 지도마다 축척이 다름', () => {
  const th = CODE_SITES['thgl-genshin'];
  const pins = openPins('["chest_common@20:10","teleport_waypoint_100@-4:8","item_107030@40:40.5","?"]', th)!;
  assert.deepEqual(pins.map((p) => p[0]), ['chest_common', 'teleport_waypoint', 'item_107030', 0]);
  const t: NearTable = { k: 0.5, limit: 10, maps: { 0: [[100, 100, 0, 0, 200, 200], [300, 100, 200, 0, 200, 200, 0.25]] }, kinds: { chest_common: [17], teleport_waypoint: [3], item_107030: [694] }, chests: [], tiers: {} };
  assert.deepEqual(matchPins(pins, t, [[1, 17, 105, 110], [2, 3, 302, 99], [3, 694, 310, 110], [4, 17, 104, 98]]).found.sort(), [1, 2, 3]);
  assert.deepEqual(openPins('[]', th), []);
  for (const x of ['', '{}', '[1]', '["1301"]']) assert.equal(openPins(x, th), null, x);
});

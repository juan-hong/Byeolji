// 획득 기록 동기화 규칙. 실행: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeRecord, makeSync } from '../src/islands/map/record.ts';

const sorted = (x: Iterable<number>) => [...x].sort((a, b) => a - b);

function setup() {
  const box = new Map<string, string>();
  const store = {
    get: (k: string, d: any) => (box.has(k) ? JSON.parse(box.get(k)!) : d),
    set: (k: string, v: unknown) => { box.set(k, JSON.stringify(v)); },
  };
  // 계정별 서버 문서
  const docs: Record<string, { ids: number[]; at: string }> = {};
  const st = { uid: 'a' as string | null, down: false, n: 0, during: null as null | (() => void) };
  const write = (uid: string, ids: number[]) => { docs[uid] = { ids: sorted(ids), at: 't' + ++st.n }; };
  const rec = makeRecord(store as any);
  const run = makeSync(rec, {
    uid: () => st.uid,
    get: async () => {
      if (st.down) throw new Error('down');
      const d = docs[st.uid!];
      return { collected: d?.ids ?? [], updated_at: d?.at ?? null };
    },
    put: async (ids, base) => {
      if (st.down) throw new Error('down');
      const uid = st.uid!, d = docs[uid];
      st.during?.(); st.during = null;
      if ((d?.at ?? null) !== base) throw Object.assign(new Error('409'), { status: 409, data: { collected: d.ids, updated_at: d.at } });
      write(uid, ids);
      return { updated_at: docs[uid].at };
    },
    changed: () => {},
  });
  return { rec, run, docs, st, write, store };
}

test('첫 동기화가 실패해도 서버 기록을 안 덮음', async () => {
  const { rec, run, docs, st, write } = setup();
  write('a', [1, 2, 3]);
  st.down = true;
  await assert.rejects(run());
  rec.change([9], []);
  st.down = false;
  await run();
  assert.deepEqual(docs.a.ids, [1, 2, 3, 9]);
  assert.deepEqual(sorted(rec.ids()), [1, 2, 3, 9]);
});

test('다른 기기가 지운 것은 안 되살아나고 여기서 바꾼 것만 얹음', async () => {
  const { rec, run, docs, write } = setup();
  write('a', [1, 2, 3]);
  await run();
  rec.change([5], [1]);
  write('a', [1, 3, 4]);
  await run();
  assert.deepEqual(docs.a.ids, [3, 4, 5]);
  assert.equal(rec.pending(), false);
});

test('올리는 사이 바꾼 것은 다음에 올라감', async () => {
  const { rec, run, docs, st } = setup();
  await run();
  rec.change([1], []);
  st.during = () => rec.change([2], [1]);
  await run();
  assert.equal(rec.pending(), true);
  await run();
  assert.deepEqual(docs.a.ids, [2]);
});

test('계정을 바꾸면 앞 계정 기록과 안 섞이고, 돌아오면 못 올린 것도 남아 있음', async () => {
  const { rec, run, docs, st, write, store } = setup();
  write('a', [1]);
  write('b', [7]);
  await run();
  rec.change([2], []);
  store.set('favorites', ['x']);
  st.uid = 'b';
  await run();
  assert.deepEqual(sorted(rec.ids()), [7]);
  assert.deepEqual(store.get('favorites', null), []);
  assert.deepEqual(docs.b.ids, [7]);
  st.uid = 'a';
  await run();
  assert.deepEqual(docs.a.ids, [1, 2]);
  assert.deepEqual(store.get('favorites', null), ['x']);
});

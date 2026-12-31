import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeBackup, encodeBackup } from '../src/lib/backup.ts';

test('기록 코드: 넣은 것이 그대로 나옴, 줄바꿈이 섞여도 됨', async () => {
  const code = await encodeBackup('hsr', new Set([30, 1, 200]));
  assert.deepEqual(await decodeBackup(code.slice(0, 20) + '\n ' + code.slice(20)), { game: 'hsr', ids: [1, 30, 200] });
});
test('기록 코드: 엉뚱한 글은 null', async () => {
  for (const x of ['', 'hello', 'BYEOLJI1:', 'BYEOLJI1:AAAA', 'BYEOLJI1:!!']) assert.equal(await decodeBackup(x), null);
});
test('기록 코드: 앱이 만든 코드도 읽음', async () => {
  // python gzip 으로 만든 것
  const { gzipSync } = await import('node:zlib');
  const code = 'BYEOLJI1:' + gzipSync('{"g":"wuwa","ids":[5,6]}').toString('base64');
  assert.deepEqual(await decodeBackup(code), { game: 'wuwa', ids: [5, 6] });
  assert.equal(await decodeBackup('BYEOLJI1:' + gzipSync('{"g":"wuwa","ids":[-1]}').toString('base64')), null);
  assert.equal(await decodeBackup('BYEOLJI1:' + gzipSync(' '.repeat(3_000_000)).toString('base64')), null);
});

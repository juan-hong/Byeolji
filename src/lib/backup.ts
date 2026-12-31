// 획득 기록 옮기기 코드. 앱(overlay_app/lib/features/collection/backup.dart)과 같은 형식:
// 'BYEOLJI1:' + base64(gzip(JSON {g: 게임, ids: 지점 번호}))
const HEAD = 'BYEOLJI1:';
// 압축 폭탄·엉뚱한 글 막기
const MAX_CODE = 500_000, MAX_IDS = 50_000, MAX_JSON = 1_000_000;

const pipe = (data: Uint8Array, s: CompressionStream | DecompressionStream) =>
  new Blob([data as BlobPart]).stream().pipeThrough(s as ReadableWritablePair<Uint8Array, Uint8Array>);

export async function encodeBackup(game: string, ids: Iterable<number>): Promise<string> {
  const json = JSON.stringify({ g: game, ids: [...ids].sort((a, b) => a - b) });
  const zip = new Uint8Array(await new Response(pipe(new TextEncoder().encode(json), new CompressionStream('gzip'))).arrayBuffer());
  let bin = '';
  for (let i = 0; i < zip.length; i += 8192) bin += String.fromCharCode(...zip.subarray(i, i + 8192));
  return HEAD + btoa(bin);
}

/** 못 읽는 코드면 null */
export async function decodeBackup(code: string): Promise<{ game: string; ids: number[] } | null> {
  const text = code.replace(/\s+/g, '');
  if (!text.startsWith(HEAD) || text.length > MAX_CODE) return null;
  try {
    const zip = Uint8Array.from(atob(text.slice(HEAD.length)), (c) => c.charCodeAt(0));
    const reader = pipe(zip, new DecompressionStream('gzip')).getReader();
    const parts: Uint8Array[] = [];
    for (let size = 0; ;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_JSON) { await reader.cancel(); return null; }
      parts.push(value);
    }
    const d = JSON.parse(await new Blob(parts as BlobPart[]).text());
    if (typeof d?.g !== 'string' || !Array.isArray(d.ids) || d.ids.length > MAX_IDS) return null;
    if (!d.ids.every((x: unknown) => Number.isSafeInteger(x) && (x as number) > 0)) return null;
    return { game: d.g, ids: d.ids };
  } catch { return null; }
}

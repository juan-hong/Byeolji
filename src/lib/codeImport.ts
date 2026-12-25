// 다른 지도 사이트의 기록 코드 -> 별지 지점 번호. 브라우저 안에서만 풀고 코드는 어디에도 안 보냄.
// 번호표(data/<key>.json)는 별지 저장소의 실버 팰리스 build_web_map.py, 명조 build_import_ids.py 가 만듦

export type CodeSite = { key: string; game: string; name: string; names?: Record<string, string>; head: string; url?: string; cmd?: string; login?: boolean; list?: (o: any) => string[] };

export const CODE_SITES: Record<string, CodeSite> = {
  // 알카파: 지도 설정 > 진행 기록 백업 > 내보내기. 머리말 뒤가 zlib 으로 줄인 JSON
  alkapa: { key: 'alkapa', game: 'silver', name: '알카파', names: { en: 'ALKAPA' }, head: 'ALKAPA-SP-MAP1:' },
  // 아래 둘은 내보내기가 없어서 브라우저에 저장된 값(JSON)을 콘솔 한 줄로 복사해 옴
  incin: { key: 'incin', game: 'wuwa', name: 'wuwa.incin.net', head: '{', url: 'https://wuwa.incin.net/map', cmd: 'copy(localStorage.map_trackedMarkers)',
    list: (o) => Object.keys(o).filter((k) => o[k] === true).map((k) => 'entity:' + k) },
  wutheringgg: { key: 'wutheringgg', game: 'wuwa', name: 'Wuthering.gg', head: '{', url: 'https://wuthering.gg/map', cmd: 'copy(localStorage["marked-locations"])',
    list: (o) => Object.values<any>(o).flatMap((v) => v.Locations.map((n: number) => 'spot:' + n)) },
  // 기록이 그쪽 계정에만 있어서, 그 페이지가 쓰는 읽기 함수를 찾아 자기 기록(번호 목록)만 읽음. 사이트가 바뀌면 깨질 수 있음
  appsample: { key: 'appsample', game: 'wuwa', name: 'AppSample', head: '[', url: 'https://wuthering-waves-map.appsample.com/', login: true,
    cmd: 'copy(await(async()=>{let r;webpackChunk_N_E.push([[Symbol()],{},x=>r=x]);for(const i in r.m)if(/addToList/.test(r.m[i]))for(const v of Object.values(r(i)))if(v?.uid&&v.get)return(await v.get("users",v.uid))?.markerIds})())',
    list: (o) => (Array.isArray(o) ? o.map((n) => 'as:' + n) : []) },
};

// 종류 -> 그쪽 번호 -> 별지 번호
export type IdTable = Record<string, Record<string, number>>;

// 풀었을 때 이보다 크면 기록 코드가 아님
const MAX_TEXT = 4_000_000;

/** 코드에서 체크한 항목 목록. 코드가 아니거나 깨졌으면 null */
export async function openCode(text: string, site: CodeSite): Promise<string[] | null> {
  if (site.list) {
    if (text.length > MAX_TEXT) return null;
    try {
      const got = site.list(JSON.parse(text.trim()));
      return got.length && got.every((x) => /^\w+:-?\d+$/.test(x)) ? got : null;
    } catch { return null; }
  }
  // 메신저를 거치면 줄이 나뉨
  const all = text.replace(/\s+/g, ''), at = all.indexOf(site.head);
  if (at < 0) return null;
  const body = all.slice(at + site.head.length).match(/^[\w-]+/)?.[0];
  if (!body) return null;
  try {
    const raw = Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    const dec = new TextDecoder();
    let out = '';
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      out += dec.decode(value, { stream: true });
      if (out.length > MAX_TEXT) { rd.cancel().catch(() => {}); return null; }
    }
    const list = JSON.parse(out).c;
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : null;
  } catch { return null; }
}

/** 'sp:live:collectibles:109010' 꼴 -> 별지 번호. miss = 별지에 없는 것 */
export function matchCode(list: string[], table: IdTable, ours: Set<number>): { found: number[]; miss: number } {
  const found = new Set<number>();
  let miss = 0;
  for (const x of new Set(list)) {
    const [raw, kind] = x.split(':').reverse();
    const same = Object.hasOwn(table, kind) ? table[kind] : undefined;
    // 수집품은 번호가 같으면 표에 없음
    const id = same && Object.hasOwn(same, raw) ? same[raw] : kind === 'collectibles' && /^\d+$/.test(raw) ? +raw : NaN;
    if (ours.has(id)) found.add(id); else miss++;
  }
  return { found: [...found], miss };
}

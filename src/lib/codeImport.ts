// 다른 지도 사이트의 기록 코드 -> 별지 지점 번호. 브라우저 안에서만 풀고 코드는 어디에도 안 보냄.
// 번호표(data/<key>.json)는 별지 저장소의 실버 팰리스 build_web_map.py, 명조 build_import_ids.py 가 만듦

export type CodeSite = { key: string; game: string; name: string; names?: Record<string, string>; head: string; url?: string; cmd?: string; login?: boolean; near?: boolean; list?: (o: any) => string[] };

export const CODE_SITES: Record<string, CodeSite> = {
  // 알카파: 지도 설정 > 진행 기록 백업 > 내보내기. 머리말 뒤가 zlib 으로 줄인 JSON
  alkapa: { key: 'alkapa', game: 'silver', name: '알카파', names: { en: 'ALKAPA' }, head: 'ALKAPA-SP-MAP1:' },
  // 아래 둘은 내보내기가 없어서 브라우저에 저장된 값(JSON)을 콘솔 한 줄로 복사해 옴
  incin: { key: 'incin', game: 'wuwa', name: 'wuwa.incin.net', head: '{', url: 'https://wuwa.incin.net/map', cmd: 'copy(localStorage.map_trackedMarkers)',
    // 솔라리스 밖은 번호 앞에 맵이 붙음 (906_938701185). 맵이 여럿이면 맨 앞이 진짜 맵
    list: (o) => Object.keys(o).filter((k) => o[k] === true).map((k) => 'entity:' + k.replace(/^(\d+)_(?:\d+_)+/, '$1_')) },
  wutheringgg: { key: 'wutheringgg', game: 'wuwa', name: 'Wuthering.gg', head: '{', url: 'https://wuthering.gg/map', cmd: 'copy(localStorage["marked-locations"])',
    // 20 = 솔리스킨. 열매 자리가 아니라 놀이 중심 자리라 표가 따로 있음
    list: (o) => Object.entries<any>(o).flatMap(([k, v]) => (v?.Locations ?? []).map((n: number) => (k === '20' ? 'soliskin:' : 'spot:') + n)) },
  // 기록이 그쪽 계정에만 있어서, 그 페이지가 쓰는 읽기 함수를 찾아 자기 기록(번호 목록)만 읽음. 사이트가 바뀌면 깨질 수 있음
  appsample: { key: 'appsample', game: 'wuwa', name: 'AppSample', head: '[', url: 'https://wuthering-waves-map.appsample.com/', login: true,
    cmd: 'copy(await(async()=>{let r;webpackChunk_N_E.push([[Symbol()],{},x=>r=x]);for(const i in r.m)if(/addToList/.test(r.m[i]))for(const v of Object.values(r(i)))if(v?.uid&&v.get)return(await v.get("users",v.uid))?.markerIds})())',
    list: (o) => (Array.isArray(o) ? o.map((n) => 'as:' + n) : []) },
  // 명조맵스: 번호를 이을 표가 없어서 체크한 핀의 [분류, 지도, x, y, flag] 만 복사해 와서 좌표로 맞춤 (openPins, matchPins)
  wumamaps: { key: 'wumamaps', game: 'wuwa', name: '명조맵스', names: { en: 'Wuwa Maps (명조맵스)' }, head: '[', url: 'https://maps.wuwa.moe/', near: true,
    cmd: 'copy(JSON.stringify(await new Promise((ok,no)=>{const q=indexedDB.open("WumaPinStoreDB_v2");q.onerror=no;q.onsuccess=()=>{const t=q.result.transaction(["checks","cats"]),a=t.objectStore("checks").getAll(),b=t.objectStore("cats").getAll();t.onerror=no;t.oncomplete=()=>{const s=new Set(a.result.flatMap(c=>c.pinIds));ok(b.result.flatMap(c=>c.pins.filter(p=>s.has(p.id)).map(p=>[c.id,p.region,p.coordX,p.coordY,p.flag])))}}})))' },
};

// 종류 -> 그쪽 번호 -> 별지 번호
export type IdTable = Record<string, Record<string, number>>;

// 풀었을 때 이보다 크면 기록 코드가 아님
const MAX_TEXT = 4_000_000;

// 명조맵스 핀 한 개: [분류, 지도, x(m), y(m), flag]
export type Pin = [number, number, number, number, number];
// 명조맵스 좌표 -> 별지 캔버스 (build_import_ids.py wumamaps)
export type NearTable = { k: number; maps: Record<string, number[][]>; kinds: Record<string, number[]>; chests: number[]; tiers: Record<string, number[]> };
// 핀을 손으로 찍은 지도라 몇 m 씩 어긋남. 이 거리 안에서만 찾고, 다른 후보가 이 배수보다 가까우면 어느 쪽인지 몰라서 뺌
const NEAR_M = 16, NEAR_RATIO = 2;

export function openPins(text: string): Pin[] | null {
  if (text.length > MAX_TEXT) return null;
  try {
    const o = JSON.parse(text.trim());
    return Array.isArray(o) && o.length && o.every((p) => Array.isArray(p) && p.length === 5 && p.every(Number.isFinite)) ? o : null;
  } catch { return null; }
}

/** 같은 종류(상자는 등급까지) 중 가장 가까운 별지 지점. 지점 하나에 핀 하나만. spots = [번호, 종류, x, y] */
export function matchPins(pins: Pin[], t: NearTable, spots: [number, number, number, number][]): { found: number[]; miss: number } {
  const by = new Map<number, [number, number, number, number][]>();
  for (const s of spots) { const l = by.get(s[1]); if (l) l.push(s); else by.set(s[1], [s]); }
  // 핀마다 후보 [번호, 거리 m]
  const near = pins.map(([cat, region, px, py, flag]) => {
    const labels = (t.chests.includes(cat) ? t.tiers[flag & 0x70] : t.kinds[cat]) ?? [];
    const out: [number, number][] = [];
    for (const [ox, oy, rx, ry, w, h] of t.maps[region] ?? []) {
      const x = ox + px * t.k, y = oy + py * t.k;
      for (const l of labels) for (const s of by.get(l) ?? []) {
        if (s[2] < rx || s[3] < ry || s[2] >= rx + w || s[3] >= ry + h) continue;
        const d = Math.hypot(s[2] - x, s[3] - y) / t.k;
        if (d < NEAR_M * NEAR_RATIO) out.push([s[0], d]);
      }
    }
    return out;
  });
  // 가까운 짝부터 하나씩
  const got = new Map<number, [number, number]>(), used = new Set<number>();
  const pairs = near.flatMap((c, i) => c.filter(([, d]) => d <= NEAR_M).map(([id, d]) => [d, i, id]));
  for (const [d, i, id] of pairs.sort((a, b) => a[0] - b[0])) {
    if (got.has(i) || used.has(id)) continue;
    got.set(i, [id, d]); used.add(id);
  }
  // 옆 후보에도 체크한 핀이 붙었으면 헷갈릴 일 없음. 하나 빠지면 옆 핀도 다시 봐야 해서 안 변할 때까지 돌림
  for (let again = true; again;) {
    again = false;
    for (const [i, [id, d]] of got) {
      if (!near[i].some(([o, od]) => o !== id && od < d * NEAR_RATIO && !used.has(o))) continue;
      got.delete(i); used.delete(id); again = true;
    }
  }
  return { found: [...used], miss: pins.length - got.size };
}

/** 코드에서 체크한 항목 목록. 코드가 아니거나 깨졌으면 null */
export async function openCode(text: string, site: CodeSite): Promise<string[] | null> {
  if (site.list) {
    if (text.length > MAX_TEXT) return null;
    try {
      const o = JSON.parse(text.trim());
      // 체크를 하나도 안 한 것. 못 읽은 것과 구분함
      if (o && typeof o === 'object' && !Object.keys(o).length) return [];
      const got = site.list(o);
      // 모르는 꼴이 섞여도 나머지는 살림. 못 이은 것은 matchCode 가 빠진 수로 셈
      return got.some((x) => /^\w+:-?\d+(_\d+)*$/.test(x)) ? got : null;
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

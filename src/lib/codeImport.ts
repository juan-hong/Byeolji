// 다른 지도 사이트의 기록 코드 -> 별지 지점 번호. 브라우저 안에서만 풀고 코드는 어디에도 안 보냄.
// 번호표(data/<key>.json)는 별지 저장소의 실버 팰리스 build_web_map.py, 명조 build_import_ids.py 가 만듦

// rate = 그 사이트 마커 중 별지로 옮겨지는 비율(%). 2026-12-26 전체 마커로 잼. 번호표나 맞추는 규칙 바꾸면 다시 잴 것
export type CodeSite = { key: string; rate: number; game: string; name: string; names?: Record<string, string>; head: string; url?: string; cmd?: string; login?: boolean; backup?: boolean; near?: (o: any) => Pin[]; list?: (o: any) => string[] };

// Wuthering.gg 분류 번호 -> 번호표 이름. 솔리스킨, 음악 반딧불, 순례의 꿈, 다채화, 보스·홀로그램, 응소의 영역
const GG_KINDS: Record<string, string> = { 20: 'soliskin', 13: 'music', 12: 'dream', 15: 'palette', 99: 'boss', 5: 'boss', 4: 'forgery' };

// th.gl 백업 파일: ["번호@게임Y:게임X", ...]. 세로가 먼저. 세 게임이 같은 꼴
type ThMark = { id: string; y: number; x: number };
const thMarks = (o: unknown): (ThMark | null)[] => (Array.isArray(o) ? o : []).map((s) => {
  const m = /^([\w-]+)@(-?\d+(?:\.\d+)?):(-?\d+(?:\.\d+)?)$/.exec(String(s));
  return m && { id: m[1], y: +m[2], x: +m[3] };
});

export const CODE_SITES: Record<string, CodeSite> = {
  // 알카파: 지도 설정 > 진행 기록 백업 > 내보내기. 머리말 뒤가 zlib 으로 줄인 JSON
  alkapa: { key: 'alkapa', rate: 96, game: 'silver', name: '알카파', names: { en: 'ALKAPA' }, head: 'ALKAPA-SP-MAP1:' },
  // 별지와 같은 게임 지도 그림 기준 비율(0~1)이라 거의 같은 자리. 완료한 핀의 [분류, 가로, 세로] 만 복사해 옴.
  // 로그인했으면 기록이 그쪽 계정에 있어서 지금 고른 프로필 것을 읽음 (방금 누른 것은 1분쯤 뒤에 올라감). slice(40) = 저장 이름 머리말 길이
  silverpalace: { key: 'silverpalace', rate: 85, game: 'silver', name: 'silverpalace.app', head: '[', url: 'https://silverpalace.app/maps',
    near: (o) => o.map((p: [string, number, number]) => (Array.isArray(p) ? [p[0], 0, (p[1] ?? NaN) * 6144, (p[2] ?? NaN) * 4096, 0] : null)),
    cmd: 'copy(await(async()=>{let J=async u=>(await fetch(u)).json(),L=localStorage,A="/api/game-accounts",a=(await J(A)).accounts,s=[],c="",r;if(a)for(a=a.find(x=>Object.values(L).includes(x.id))||a.find(x=>x.gameId=="silver-palace");a&&c!=null;c=r.nextCursor)r=await J(A+"/"+a.id+"/progress?compact=1"+(c&&"&after="+encodeURIComponent(c))),s.push(...r.marks.filter(m=>m[1]).map(m=>m[0]));else s=Object.keys(L).filter(k=>L[k]==1).map(k=>k.slice(40));return JSON.stringify((await J("https://media.silverpalace.app/catalog/pins.json")).filter(p=>s.includes(p[0])||s.includes("silvernia:"+p[2])).map(p=>[p[4],p[6],p[7]]))})())' },
  // 아래 둘은 내보내기가 없어서 브라우저에 저장된 값(JSON)을 콘솔 한 줄로 복사해 옴
  incin: { key: 'incin', rate: 84, game: 'wuwa', name: 'wuwa.incin.net', head: '{', url: 'https://wuwa.incin.net/map', cmd: 'copy(localStorage.map_trackedMarkers)',
    // 솔라리스 밖은 번호 앞에 맵이 붙음 (906_938701185). 맵이 여럿이면 맨 앞이 진짜 맵
    list: (o) => Object.keys(o).filter((k) => o[k] === true).map((k) => 'entity:' + k.replace(/^(\d+)_(?:\d+_)+/, '$1_')) },
  wutheringgg: { key: 'wutheringgg', rate: 74, game: 'wuwa', name: 'Wuthering.gg', head: '{', url: 'https://wuthering.gg/map', cmd: 'copy(localStorage["marked-locations"])',
    // GG_KINDS 는 모으는 자리가 아니라 놀이 중심 자리라 표가 따로 있음
    list: (o) => Object.entries<any>(o).flatMap(([k, v]) => (v?.Locations ?? []).map((n: number) => (GG_KINDS[k] ?? 'spot') + ':' + n)) },
  // 기록이 그쪽 계정에만 있어서, 그 페이지가 쓰는 읽기 함수를 찾아 자기 기록(번호 목록)만 읽음. 사이트가 바뀌면 깨질 수 있음
  appsample: { key: 'appsample', rate: 99, game: 'wuwa', name: 'AppSample', head: '[', url: 'https://wuthering-waves-map.appsample.com/', login: true,
    cmd: 'copy(await(async()=>{let r;webpackChunk_N_E.push([[Symbol()],{},x=>r=x]);for(const i in r.m)if(/addToList/.test(r.m[i]))for(const v of Object.values(r(i)))if(v?.uid&&v.get)return(await v.get("users",v.uid))?.markerIds})())',
    list: (o) => (Array.isArray(o) ? o.map((n) => 'as:' + n) : []) },
  // 명조맵스: 번호를 이을 표가 없어서 체크한 핀의 [분류, 지도, x, y, flag] 만 복사해 와서 좌표로 맞춤 (openPins, matchPins)
  wumamaps: { key: 'wumamaps', rate: 70, game: 'wuwa', name: '명조맵스', names: { en: 'Wuwa Maps (명조맵스)' }, head: '[', url: 'https://maps.wuwa.moe/', near: (o) => o,
    cmd: 'copy(JSON.stringify(await new Promise((ok,no)=>{const q=indexedDB.open("WumaPinStoreDB_v2");q.onerror=no;q.onsuccess=()=>{const t=q.result.transaction(["checks","cats"]),a=t.objectStore("checks").getAll(),b=t.objectStore("cats").getAll();t.onerror=no;t.oncomplete=()=>{const s=new Set(a.result.flatMap(c=>c.pinIds));ok(b.result.flatMap(c=>c.pins.filter(p=>s.has(p.id)).map(p=>[c.id,p.region,p.coordX,p.coordY,p.flag])))}}})))' },
  // 맵끼리 번호가 겹쳐서 좌표 끝 세 자리를 붙임 (build_import_ids.py th). 퀘스트(eq_, sq_)는 번호 체계가 달라서 못 이음
  'thgl-wuwa': { key: 'thgl-wuwa', rate: 70, game: 'wuwa', name: 'TH.GL', head: '["', url: 'https://wuthering.th.gl/', backup: true,
    list: (o) => thMarks(o).map((m, i) => {
      const n = m && !/^[es]q_/.test(m.id) && /\d+$/.exec(m.id)?.[0];
      return n ? `th:${n}_${((Math.round((m.y + m.x) * 100) % 1000) + 1000) % 1000}` : 'th:?' + i;
    }) },
  // 종류_번호 로 옴. 수집품(collect)은 번호가 우리와 같음 (silver build_web_map.py thgl_table)
  'thgl-silver': { key: 'thgl-silver', rate: 71, game: 'silver', name: 'TH.GL', head: '["', url: 'https://silverpalace.th.gl/', backup: true,
    list: (o) => thMarks(o).map((m, i) => {
      const n = m && /^(\w+)_(\d+)$/.exec(m.id);
      return n ? `${n[1] === 'collect' ? 'collectibles' : n[1]}:${n[2]}` : 'th:?' + i;
    }) },
  // 번호가 없어서 좌표로 맞춤. 지도 이름도 없어서 일곱 지도를 다 대 봄 (genshin build_web_map.py THGL_MAPS).
  // 종류 뒤에 _번호 가 붙는 것과 안 붙는 것이 섞여 있음. item_100021 은 그게 종류 이름
  'thgl-genshin': { key: 'thgl-genshin', rate: 63, game: 'genshin', name: 'TH.GL', head: '["', url: 'https://genshinimpact.th.gl/', backup: true,
    near: (o) => (Array.isArray(o) ? thMarks(o).map((m) => (m ? [/^item_\d+/.exec(m.id)?.[0] ?? m.id.replace(/_\d+$/, ''), 0, m.x, m.y, 0] : null)) : null) as Pin[] },
};

// 종류 -> 그쪽 번호 -> 별지 번호
export type IdTable = Record<string, Record<string, number>>;

// 풀었을 때 이보다 크면 기록 코드가 아님
const MAX_TEXT = 4_000_000;

// 좌표로 맞추는 핀 한 개: [분류, 지도, x, y, flag]. 명조맵스는 m, silverpalace.app 은 캔버스 px
export type Pin = [number | string, number, number, number, number | null];
// 그쪽 좌표 -> 별지 캔버스. maps = 지도 -> [원점 x, y, 칸 x, y, w, h, 축척?] (원신 build_web_map.py thgl, 명조 build_import_ids.py wumamaps, 실팰 build_web_map.py SPAPP). limit = 이 거리 안에서만 찾음
export type NearTable = { k: number; limit?: number; maps: Record<string, number[][]>; kinds: Record<string, number[]>; chests: number[]; tiers: Record<string, number[]> };
// 핀을 손으로 찍은 지도라 몇 m 씩 어긋남. 이 거리 안에서만 찾고, 다른 후보가 이 배수보다 가까우면 어느 쪽인지 몰라서 뺌
const NEAR_M = 16, NEAR_RATIO = 2;

// 콘솔에 찍힌 글을 긁어 오면 앞뒤에 따옴표가 붙음. 괄호 안쪽만 읽음
const readJson = (text: string) => JSON.parse(text.match(/[[{][^]*[\]}]/)?.[0] ?? '');

const isPin = (p: unknown) => Array.isArray(p) && p.length === 5 && /^[\w-]+$/.test(String(p[0])) && p.slice(1, 4).every(Number.isFinite) && (p[4] === null || Number.isFinite(p[4]));
// 값이 빈 핀 대신 넣음. 없는 지도라 matchPins 가 빠진 수로 셈
const NO_PIN: Pin = [0, -1, 0, 0, 0];

/** 체크한 핀 목록. 못 읽으면 null, 하나도 안 했으면 빈 목록 */
export function openPins(text: string, site: CodeSite): Pin[] | null {
  if (text.length > MAX_TEXT) return null;
  try {
    const o = site.near!(readJson(text));
    if (!Array.isArray(o) || (o.length && !o.some(isPin))) return null;
    return o.map((p) => (isPin(p) ? p : NO_PIN));
  } catch { return null; }
}

/** 같은 종류(상자는 등급까지) 중 가장 가까운 별지 지점. 지점 하나에 핀 하나만. spots = [번호, 종류, x, y] */
export function matchPins(pins: Pin[], t: NearTable, spots: [number, number, number, number][]): { found: number[]; miss: number } {
  const by = new Map<number, [number, number, number, number][]>();
  for (const s of spots) { const l = by.get(s[1]); if (l) l.push(s); else by.set(s[1], [s]); }
  const limit = t.limit ?? NEAR_M;
  // 지도 칸 하나 안의 같은 종류 지점. 원신은 핀이 만 개, 지도가 7장이라 미리 나눠 둠
  const inside = new Map<string, [number, number, number, number][]>();
  const spotsIn = (r: number[], l: number) => {
    const key = r.join() + '|' + l;
    let v = inside.get(key);
    if (!v) inside.set(key, v = (by.get(l) ?? []).filter((s) => s[2] >= r[2] && s[3] >= r[3] && s[2] < r[2] + r[4] && s[3] < r[3] + r[5]));
    return v;
  };
  // 핀마다 후보 [번호, 거리]
  const near = pins.map(([cat, region, px, py, flag]) => {
    // flag 가 빈 핀이 있음. 등급에만 쓰니까 상자만 못 맞춤
    const labels = (!t.chests.includes(cat as number) ? t.kinds[cat] : flag === null ? null : t.tiers[flag & 0x70]) ?? [];
    const out: [number, number][] = [];
    for (const r of t.maps[region] ?? []) {
      // 일곱째 값 = 이 지도만 축척이 다를 때
      const k = r[6] ?? t.k, x = r[0] + px * k, y = r[1] + py * k;
      for (const l of labels) for (const s of spotsIn(r, l)) {
        const d = Math.hypot(s[2] - x, s[3] - y) / k;
        if (d < limit * NEAR_RATIO) out.push([s[0], d]);
      }
    }
    return out;
  });
  // 가까운 짝부터 하나씩
  const got = new Map<number, [number, number]>(), used = new Set<number>();
  const pairs = near.flatMap((c, i) => c.filter(([, d]) => d <= limit).map(([id, d]) => [d, i, id]));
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
      const o = readJson(text);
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

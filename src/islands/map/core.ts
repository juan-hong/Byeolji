// 지도 공용: 데이터 모양, 브라우저 저장, 문구. 예전 maplib/map.js 앞부분 그대로 옮김
import type { Game } from '../../lib/api';
import type { RoomTable } from './rooms';

export const LANG_NAMES: Record<string, string> = { en: 'English', ko: '한국어', ja: '日本語', zh: '简体中文', 'zh-tw': '繁體中文', pt: 'Português', ru: 'Русский', id: 'Bahasa Indonesia', es: 'Español' };
// 게임별 언어 (앱 game.json languages 와 같게). 명조는 ru·id 없음
export const langsOf = (game: Game) => Object.keys(LANG_NAMES).filter((l) => game !== 'wuwa' || (l !== 'ru' && l !== 'id'));
export const GENSHIN_THEMES = ['d', 'mond', 'liyue', 'inazuma', 'sumeru', 'fontaine', 'natlan', 'nodkrai', 'snezhnaya'];
export const SCALES: [number, string][] = [[0.9, 'uiScaleS'], [1, 'uiScaleM'], [1.15, 'uiScaleL'], [1.3, 'uiScaleXL']];
// 마커 크기 배율. 앱 kMarkerScales 와 같은 값
export const MARKER_SCALES: [number, string][] = [[0.6, 'uiScaleS'], [0.8, 'uiScaleM'], [1, 'uiScaleL'], [1.25, 'uiScaleXL']];
export const MK = 30;
export const FAV_SEC = '__favorites__';
export const PANEL_W = [260, 720];

// 지점: [id, 지역, x, y, 지하, 종류(label), 변형, 도시 구역(실팰 지상만)]
export type Point = [number, number | null, number, number, number | undefined, number, any, (number | null)?, boolean?];
export type Card = { name: string; names?: Record<string, string>; label_ids: number[]; area_id?: number | null; color: string; icon: string; count_by_area?: Record<string, number>; count_by_district?: Record<string, number> };
export type Section = { name: string; names?: Record<string, string>; cards: Card[] };
export type Region = { area_id: number; name: string; names?: Record<string, string> };
// 지상 지도 한 장 안의 도시 구역 (실팰). rect = 지점이 있는 범위
export type District = Region & { rect: [number, number, number, number] };
// 스타레일: group = 행성, area = 지역, floor = 층. 있으면 지도 고르기를 인게임처럼 행성 -> 지역 -> 층 버튼
export type MapRect = { key: string; name: string; names?: Record<string, string>; rect: [number, number, number, number];
  group?: string; group_names?: Record<string, string>; area?: string; area_names?: Record<string, string>; floor_names?: Record<string, string> };
export type MapGroup = { key: string; names: Record<string, string> };
export type Layout = { width: number; height: number; tile: number; levels: number; have: Record<string, string[]>; attribution?: string; maps?: MapRect[]; themes?: string[]; theme_opacity?: number; groups?: MapGroup[]; rooms?: RoomTable; default_map?: string; achievements?: number };
export type Data = { layout: Layout; cats: { sections: Section[]; regions: Region[]; districts?: District[] }; points: Record<string, Point[]>; all: Point[]; byName: Map<string, Card>; maps: MapRect[]; hasOnce: boolean };

// 원신은 예전 키 그대로 (이미 쓰던 사람 기록), 다른 게임은 byeolji.<게임>.map.
export const NO_SAVE = 'byeolji-nosave';
export const makeStore = (game: Game) => {
  const prefix = game === 'genshin' ? 'byeolji.map.' : `byeolji.${game}.map.`;
  // 저장이 막힌 브라우저(용량 참·쿠키 차단): 이 탭 안에서만 기억
  const mem = new Map<string, string>();
  return {
    prefix,
    get<T>(k: string, d: T): T { try { const v = mem.get(k) ?? localStorage.getItem(prefix + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k: string, v: unknown) {
      const text = JSON.stringify(v);
      try { localStorage.setItem(prefix + k, text); mem.delete(k); } catch { mem.set(k, text); if (k === 'progress') dispatchEvent(new Event(NO_SAVE)); }
    },
  };
};
export type Store = ReturnType<typeof makeStore>;

export const pickLang = (game: Game, pageLang: string) => {
  const langs = langsOf(game);
  // 언어별 주소(/en/genshin/map/ 등)는 그 언어로 고정
  if (pageLang !== 'ko' && langs.includes(pageLang)) return pageLang;
  const q = new URLSearchParams(location.search).get('lang');
  if (q && langs.includes(q)) return q;
  try { const s = localStorage.getItem('lang'); if (s && langs.includes(s)) return s; } catch {}
  for (const l of navigator.languages || ['en']) { const lc = String(l).toLowerCase(); const b = /^zh-(tw|hk|mo|hant)/.test(lc) ? 'zh-tw' : lc.split('-')[0]; if (langs.includes(b)) return b; }
  return 'en';
};

// 그 언어의 지도 주소. 한국어는 루트 (scripts/i18n.js hrefOf 와 같게)
export const mapUrl = (game: Game, l: string) => `${l === 'ko' ? '' : '/' + l}/${game}/map/`;

// 한 번 처리한 주소 값은 지움. 남겨 두면 새로고침할 때마다 또 돎
export const dropParams = (...keys: string[]) => {
  const u = new URL(location.href);
  if (!keys.some((k) => u.searchParams.has(k))) return;
  for (const k of keys) u.searchParams.delete(k);
  history.replaceState(history.state, '', u);
};

// 문구: 그 언어 -> 영어 -> 한국어 -> 키 (예전 map.js t 와 같음)
export type Dict = Record<string, Record<string, string>>;
export const makeT = (S: Dict, lang: string) => (k: string): string => S[lang]?.[k] ?? S.en?.[k] ?? S.ko?.[k] ?? k;
export const nameIn = (lang: string) => (o: { name: string; names?: Record<string, string> }) => o.names?.[lang] || o.name;

export const inMap = (p: { 2: number; 3: number }, m: MapRect) => p[2] >= m.rect[0] && p[2] < m.rect[0] + m.rect[2] && p[3] >= m.rect[1] && p[3] < m.rect[1] + m.rect[3];
export const markerIcon = (p: Point) => (p[6] ? `${p[5]}_${p[6]}` : String(p[5]));

export function cardPoints(data: Data, card: Card, region: number | null) {
  const out: Point[] = [];
  for (const label of card.label_ids) {
    for (const p of data.points[label] || []) {
      if (card.area_id != null && p[1] !== card.area_id) continue;
      if (region != null && p[1] !== region && p[7] !== region) continue;
      out.push(p);
    }
  }
  return out;
}

/** 빠진 곳 제보 지점을 데이터에 붙인 사본. 원본은 그대로.
 * map 이 있으면 좌표는 그 지도 안 기준 (캔버스 배치는 데이터 갱신 때 바뀜). 없으면 옛 제보라 캔버스 좌표 그대로 */
export function withNew(d: Data, nw: Record<string, { label: number; area: number; x: number; y: number; map?: string }>): Data {
  const points = { ...d.points };
  const all = [...d.all];
  const have = new Set(d.all.map((p) => p[0]));
  for (const [id, n] of Object.entries(nw)) {
    if (have.has(+id) || !d.points[n.label]) continue;
    const m = n.map ? d.maps.find((x) => x.key === n.map) : null;
    if (n.map && !m) continue;
    const p: Point = [+id, n.area, n.x + (m?.rect[0] ?? 0), n.y + (m?.rect[1] ?? 0), 0, n.label, undefined];
    // 제보 지점은 구역이 없어서 가장 가까운 지점의 구역으로
    if (d.cats.districts) {
      let best = Infinity;
      for (const q of d.all) {
        const r = (q[2] - p[2]) ** 2 + (q[3] - p[3]) ** 2;
        if (q[1] === p[1] && r < best) { best = r; p[7] = q[7]; }
      }
    }
    points[n.label] = [...points[n.label], p];
    all.push(p);
  }
  return { ...d, points, all };
}

// 데이터 파일 하나. 잠깐 끊긴 것이면 몇 번 다시
async function fetchJson(f: string) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`data/${f}.json`);
      if (!r.ok) throw new Error(`${f} ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= 2) throw e;
      await new Promise((ok) => setTimeout(ok, 1000 * 2 ** i));
    }
  }
}

export async function loadData(): Promise<Data> {
  const [layout, cats, points] = await Promise.all(['layout', 'categories', 'points'].map(fetchJson));
  const byName = new Map<string, Card>();
  for (const sec of cats.sections) for (const c of sec.cards) byName.set(c.name, c);
  const all: Point[] = [];
  // p[5] = 지점 종류, p[6] = 같은 종류 안 변형(노부시 무리 등). 마커 아이콘은 앱처럼 <종류>(_<변형>).png
  for (const [label, list] of Object.entries(points as Record<string, Point[]>)) {
    for (const p of list) {
      // 원본 8번째 칸 = 일회성. 아래에서 7번을 덮어쓰니 먼저 옮김
      p[8] = !!p[7];
      // 실내·하수도 지점의 구역은 앱만 씀 (웹은 지도마다 따로 세서)
      p[7] = p[1] === Number(layout.default_map) ? p[6] : null;
      p[6] = p[5]; p[5] = +label;
    }
    all.push(...list);
  }
  // maps 없는 예전 데이터는 캔버스 전체 한 장
  const maps: MapRect[] = layout.maps?.length ? layout.maps : [{ key: 'all', name: '', rect: [0, 0, layout.width, layout.height] }];
  return { layout, cats, points, all, byName, maps, hasOnce: all.some((p) => p[8]) };
}

// 글 페이지 문구 (게임 소개·업데이트 기록·만드는 법·질문). src/i18n/pages/<언어>.json
import ko from '../i18n/pages/ko.json';
import en from '../i18n/pages/en.json';
import ja from '../i18n/pages/ja.json';
import zh from '../i18n/pages/zh.json';
import zhTw from '../i18n/pages/zh-tw.json';
import pt from '../i18n/pages/pt.json';
import ru from '../i18n/pages/ru.json';
import id from '../i18n/pages/id.json';
import es from '../i18n/pages/es.json';
import { readFileSync } from 'node:fs';
import type { Game } from './api';

type Texts = Omit<typeof ko, 'games'> & { games: Partial<typeof ko.games> };
const TEXTS: Record<string, Texts> = { ko, en, ja, zh, 'zh-tw': zhTw, pt, ru, id, es };
export const textOf = (lang: string) => TEXTS[lang];

type Names = Record<string, string>;
type Stats = { rows: { names: Names; n: number }[]; n: number; k: number; r: number; m: number };
type Point = [number, number, number, number, number, unknown?, unknown?];
// 빌드 때만 읽음. import 하면 지점 10만 개가 묶음에 들어가서 느려짐
const read = (game: Game, name: string) => JSON.parse(readFileSync(`public/${game}/map/data/${name}.json`, 'utf-8'));
const cache = new Map<Game, Stats>();

/** 지도 데이터에서 지점·분류·지역 수를 셈. 데이터를 갱신하면 글 속 숫자도 따라 바뀜 */
export const statsOf = (game: Game): Stats => {
  const hit = cache.get(game);
  if (hit) return hit;
  const cat = read(game, 'categories');
  const layout = read(game, 'layout');
  const points: Record<string, Point[]> = read(game, 'points');
  const pts = Object.values(points).flat();
  const names = new Map<string, Names>();
  let keyOf: (p: Point) => string | undefined = (p) => String(p[1]);
  if (game === 'hsr') {
    const planet = new Map<string, string>(layout.maps.map((m: any) => [String(m.key), String(m.group)]));
    layout.groups.forEach((g: any) => names.set(String(g.key), g.names));
    keyOf = (p) => planet.get(String(p[1]));
  } else if (game === 'silver') {
    cat.districts.forEach((x: any) => names.set(String(x.area_id), x.names));
    keyOf = (p) => (p[6] == null ? undefined : String(p[6]));
  } else cat.regions.forEach((r: any) => names.set(String(r.area_id), r.names));
  const count = new Map<string, number>();
  for (const p of pts) { const k = keyOf(p); if (k && names.has(k)) count.set(k, (count.get(k) ?? 0) + 1); }
  const rows = [...count].map(([k, n]) => ({ names: names.get(k)!, n })).sort((a, b) => b.n - a.n);
  const out = { rows, n: pts.length, k: Object.values(points).filter((x) => x.length).length, r: rows.length, m: game === 'silver' ? layout.maps.length - 1 : layout.maps.length };
  cache.set(game, out);
  return out;
};

// 문구 한곳. src/i18n/<언어>.json = { site, home, download, map, account }
import ko from '../i18n/ko.json';
import en from '../i18n/en.json';
import ja from '../i18n/ja.json';
import zh from '../i18n/zh.json';
import zhTw from '../i18n/zh-tw.json';
import pt from '../i18n/pt.json';
import ru from '../i18n/ru.json';
import id from '../i18n/id.json';
import es from '../i18n/es.json';
import { LANGS } from './langs';

type Dict = Record<string, string>;
export type Section = 'site' | 'home' | 'download' | 'map' | 'account';
export const STRINGS: Record<string, Record<Section, Dict>> = { ko, en, ja, zh, 'zh-tw': zhTw, pt, ru, id, es };

// 빌드 때 채우는 글자. 없으면 한국어 (예전 i18n.js window.t 와 같음)
export const siteT = (lang: string) => (key: string) => STRINGS[lang]?.site[key] ?? STRINGS.ko.site[key] ?? '';
export const pageT = (lang: string, sec: Section) => (key: string) => STRINGS[lang]?.[sec][key] ?? STRINGS.ko[sec][key];

// 브라우저용 사전 (언어 -> 문장). 지도 strings.js 는 예전 순서대로 en 먼저
export const dictOf = (sec: Section, order: readonly string[] = LANGS) =>
  Object.fromEntries(order.map((l) => [l, STRINGS[l][sec]]));

// src/scripts/*.js 의 __STRINGS__ 자리에 사전 넣어서 JS 파일로 내보냄
export const jsWith = (template: string, dict: unknown) =>
  new Response(template.replace('__STRINGS__', () => JSON.stringify(dict, null, 1)), {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });

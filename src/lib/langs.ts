// 언어 구성. 예전 tools/lang_pages.py 값 그대로
export const SITE = 'https://byeolji.app';
export const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es'] as const;
export type Lang = (typeof LANGS)[number];
export const HTML_LANG: Record<string, string> = { zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' };
export const HREFLANG: Record<string, string> = { zh: 'zh-Hans', 'zh-tw': 'zh-Hant' };
// 명조는 게임에 ru·id 번역 없음. 빠진 언어는 _redirects 가 /en/ 으로 보냄
const NO_RU_ID = LANGS.filter((l) => l !== 'ru' && l !== 'id');
export const PAGE_LANGS: Record<string, readonly string[]> = { '/wuwa/': NO_RU_ID, '/wuwa/map/': NO_RU_ID };
export const PAGES = ['/', '/download/', '/guide/', '/import/', '/about/', '/updates/', '/making/', '/genshin/', '/wuwa/', '/hsr/', '/silver/', '/genshin/map/', '/wuwa/map/', '/hsr/map/', '/silver/map/', '/account/'];
// sitemap 에서 뺄 페이지 (로그인 화면뿐, noindex)
export const NO_INDEX = new Set(['/account/']);

export const langsOf = (page: string) => PAGE_LANGS[page] ?? LANGS;

// 첫 화면만 영어가 루트, 한국어는 /ko/. 나머지 페이지는 한국어가 루트 (scripts/i18n.js hrefOf 와 같게)
export const rootLang = (page: string) => (page === '/' ? 'en' : 'ko');
const path = (lang: string, page: string) => (lang === rootLang(page) ? '' : '/' + lang) + page;

export const url = (lang: string, page: string) => SITE + path(lang, page);

// 안쪽 링크. 그 페이지에 없는 언어면 영어
export const pageHref = (lang: string, page: string) => path(langsOf(page).includes(lang) ? lang : 'en', page);

// HTML 덩어리 안 페이지 링크도 같은 언어로 (page_text 본문)
export const localizeLinks = (lang: string, html: string) =>
  PAGES.reduce((s, p) => s.split(`href="${p}"`).join(`href="${pageHref(lang, p)}"`), html);

// [lang] 페이지용. 루트에 있는 언어는 뺌
export const langPaths = (page: string) =>
  langsOf(page).filter((l) => l !== rootLang(page)).map((lang) => ({ params: { lang }, props: { lang } }));

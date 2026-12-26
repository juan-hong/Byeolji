// 게임 페이지 사진: 지도를 언어마다 열어서 찍음. 지도 화면 바뀌면 다시 돌림
// npm run build && npm run preview -- --port 4329 켜 두고: node tools/shoot_games.mjs [게임 [언어]]
// 로그인 화면은 가짜 계정으로 봄. 서버 요청은 전부 여기서 막아서 아무것도 안 올라감
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const BASE = 'http://localhost:4329';
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es'];
const W = 1000, H = 700, DPR = 1.5;
// cards = 켤 자원, view = [x, y, 확대], pick = 제보할 자리(화면 px), extra = 게임마다 다른 사진
const GAMES = {
  genshin: { cards: ['워프 포인트', '일곱신상', '몬드 보물상자', '낙락베리', '등불꽃'], view: [8700, 4950, 0], extra: 'once' },
  wuwa: { cards: ['중추 비콘', '소형 비콘', '보물 상자', '조석의 유산'], view: [7100, 6750, 0], extra: 'ach' },
  hsr: { cards: ['경계의 닻', '일반 전리품 (전리품)', '호화 전리품 (전리품)', '서적'], map: '331', extra: 'maps' },
  silver: { cards: ['자원 회수', '분실 소포', '사고 압핀', '미니 퀴즈'], view: [4154, 2618, 0], extra: 'region' },
};
const ONCE = { cards: ['워프 포인트', '노부시패'], view: [9752, 7982, 1.25], id: 10008824 };
const KEY = 'AIzaSyAp8rs5JtHK0mQkC0gITrGY7YIPPDMwZd4';   // auth.ts 와 같은 공개 키

const PORT = 9333 + Math.floor(Math.random() * 500);   // 게임별로 동시에 돌려도 안 겹치게
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const dir = mkdtempSync(join(tmpdir(), 'byeolji-shot-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, `--user-data-dir=${dir}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

async function page() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }); return (await r.json()).webSocketDebuggerUrl; } catch { await sleep(250); }
  }
  throw new Error('chrome 안 켜짐');
}

async function shoot(game, lang) {
  const g = GAMES[game], ws = new WebSocket(await page());
  await new Promise((ok) => { ws.onopen = ok; });
  let seq = 0; const wait = new Map();
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++seq, [ok, no]); ws.send(JSON.stringify({ id: seq, method, params })); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) { const [ok, no] = wait.get(d.id); wait.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); return; }
    if (d.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = d.params;
    if (request.url.startsWith(BASE) || /^https:\/\/(unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)\//.test(request.url)) return void send('Fetch.continueRequest', { requestId });
    if (/accounts:lookup/.test(request.url)) {
      const body = Buffer.from(JSON.stringify({ users: [{ localId: 'demo', email: 'demo@example.com', emailVerified: true }] })).toString('base64');
      return void send('Fetch.fulfillRequest', { requestId, responseCode: 200, body, responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Content-Type', value: 'application/json' }] });
    }
    send('Fetch.failRequest', { requestId, errorReason: 'Failed' });
  };
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${game} ${lang}: ${r.exceptionDetails.exception?.description}`);
    return r.result.value;
  };
  const until = async (expr, what) => { for (let i = 0; i < 80; i++) { if (await js(`!!(${expr})`)) return; await sleep(150); } throw new Error(`${game} ${lang}: ${what} 안 나옴`); };
  const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
  await send('Page.enable'); await send('Runtime.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
  // 뒤에 있는 탭이면 그리기가 느려져서 지도 칸이 빈 채로 찍힘
  await send('Page.bringToFront'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });

  const url = `${BASE}${lang === 'ko' ? '' : '/' + lang}/${game}/map/`;
  const open = async (store, q = '') => {
    const pre = game === 'genshin' ? 'byeolji.map.' : `byeolji.${game}.map.`;
    const token = ['{"alg":"none"}', JSON.stringify({ sub: 'demo', exp: 4e9, iat: 1 }), 'x'].map((s) => Buffer.from(s).toString('base64url')).join('.');
    const user = { uid: 'demo', email: 'demo@example.com', emailVerified: true, isAnonymous: false, providerData: [], createdAt: '1', lastLoginAt: '1', apiKey: KEY, appName: '[DEFAULT]',
      stsTokenManager: { refreshToken: 'x', accessToken: token, expirationTime: 4e12 } };
    const ls = { lang, 'byeolji.tourDone': '1', [`firebase:authUser:${KEY}:[DEFAULT]`]: JSON.stringify(user) };
    for (const [k, v] of Object.entries(store)) ls[pre + k] = JSON.stringify(v);
    await send('Page.navigate', { url: BASE + '/robots.txt' }); await sleep(250);
    await js(`localStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(ls)})) localStorage.setItem(k, v)`);
    await send('Page.navigate', { url: url + q });
    await until(`location.pathname.endsWith('/map/') && document.querySelectorAll('.mk').length > 0`, '마커');
    await js('document.fonts.ready.then(() => 1)');
    await sleep(500);
    await until(`document.querySelector('.leaflet-tile') && [...document.querySelectorAll('.leaflet-tile')].every((i) => i.classList.contains('leaflet-tile-loaded')) && [...document.querySelectorAll('.leaflet-base-pane img, .mk img')].every((i) => i.complete)`, '지도 그림');
    await js(`Promise.all([...document.querySelectorAll('#map img')].map((i) => i.decode().catch(() => 0))).then(() => 1)`);
    await sleep(900);
  };
  const snap = async (name, x, w) => {
    await sleep(400);
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x, y: 0, width: w, height: H, scale: 1 } });
    mkdirSync(`public/shots/${game}/${lang}`, { recursive: true });
    await sharp(Buffer.from(data, 'base64')).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 74 }).toFile(`public/shots/${game}/${lang}/${name}.webp`);
  };
  const base = { cards: g.cards, ...(g.view && { view: g.view }), ...(g.map && { mapKey: g.map }) };
  const CROP = 660;   // 왼쪽 패널 옆부터. 정보 창 사진용

  await open(base);
  await snap('web', 0, W);

  if (g.extra === 'once') {
    await open({ cards: ONCE.cards, view: ONCE.view });
    await click(`.mk[data-id="${ONCE.id}"]`);
    await until(`document.querySelector('.mk-panel .mk-done')`, '정보 창');
    await snap('extra', W - CROP, CROP);
  } else {
    if (g.extra === 'ach') { await click('.tabs button:nth-child(2)'); await until(`document.querySelector('.ach-sum ~ .chips')`, '업적'); await click('button.sec-h'); await until(`document.querySelector('.ach')`, '업적'); }
    if (g.extra === 'maps') await click('.map-pick-btn');
    if (g.extra === 'region') await click('#region-btn');
    await snap('extra', 0, 700);
  }

  await open(base, '?new');
  await until(`document.querySelector('#pick-bar')`, '자리 고르기');
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: 560, y: 350, button: 'left', clickCount: 1 });
  await until(`document.querySelector('.np-cat')`, '제보 창');
  await snap('report', W - CROP, CROP);

  // 반쯤 획득한 지도. 홑 마커만 표시가 보이니 화면에 있는 것 중에서 고름
  await open(base);
  const ids = await js(`[...document.querySelectorAll('.mk:not(:has(.n))')].filter((e) => { const r = e.getBoundingClientRect(); return r.x > 330 && r.x < 640 && r.y > 60 && r.y < 640; }).map((e) => +e.dataset.id)`);
  if (ids.length < 2) throw new Error(`${game}: 홑 마커 부족 ${ids.length}`);
  await open({ ...base, progress: ids.filter((_, i) => i % 2) });
  await click(`.mk[data-id="${ids[0]}"]`);
  await until(`document.querySelector('.mk-panel .mk-done')`, '정보 창');
  await snap('record', W - CROP, CROP);
  ws.close();
}

const [onlyGame, onlyLang] = process.argv.slice(2);
try {
  for (const game of Object.keys(GAMES)) for (const lang of LANGS) {
    if ((onlyGame && game !== onlyGame) || (onlyLang && lang !== onlyLang) || (game === 'wuwa' && ['ru', 'id'].includes(lang))) continue;
    await shoot(game, lang); console.log(game, lang);
  }
} finally { chrome.kill(); await sleep(500); try { rmSync(dir, { recursive: true, force: true }); } catch {} }

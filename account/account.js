// 마이페이지 (/account/): 로그인·회원가입, 계정 정보, 게임별 진행 현황·업적·다음 목표·즐겨찾기.
// 로그인·기록은 웹 지도(maplib/account.js)·앱과 같은 Firebase 계정 + 계정 서버 (/v1/progress, /v1/favorites).
// 실시간: 같은 브라우저의 지도 탭이 체크하면 localStorage 가 바뀜 -> storage 이벤트로 바로 다시 셈 (서버 요청 없음).
// 서버 기록은 들어올 때·탭으로 돌아올 때(30초에 한 번까지)·새로고침 버튼으로만 받음
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup, signOut,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const API = 'https://genshin-overlay-api-483165482465.us-central1.run.app';
const auth = getAuth(initializeApp({ apiKey: 'AIzaSyAp8rs5JtHK0mQkC0gITrGY7YIPPDMwZd4', authDomain: 'genshin-overlay.firebaseapp.com', projectId: 'genshin-overlay' }));

// 게임별: 지도 데이터 폴더, 지도 탭이 쓰는 localStorage 접두어 (maplib/map.js 와 같음)
const GAMES = {
  genshin: { prefix: 'byeolji.map.' },
  wuwa: { prefix: 'byeolji.wuwa.map.' },
};
const REFRESH_GAP = 30000;

// 마이페이지 전용 문구. 로그인 문구는 maplib/strings.js (웹 지도와 같음)
const STR = {
  ko: {
    admin: '관리자',
    title: '마이페이지', navLogin: '로그인', loginHint: '로그인하면 웹·PC·안드로이드 어디서든 획득 기록과 즐겨찾기가 이어지고, 여기서 게임별 진행 현황과 업적을 볼 수 있어요.',
    provider_password: '이메일 계정', provider_google: 'Google 계정', joined: '가입 {d}', lastSeen: '마지막 로그인 {d}',
    resetPw: '비밀번호 재설정 메일 받기', total: '전체 획득', achDone: '달성한 업적', favCount: '즐겨찾기',
    synced: '마지막 동기화 {t}', live: '지도 탭에서 체크하면 바로 반영돼요', refresh: '새로고침',
    genshin: '원신', wuwa: '명조', overall: '전체 진행', byRegion: '지역별 진행', bySection: '분류별 진행',
    goals: '거의 다 모은 자원', noGoals: '아직 추천할 자원이 없어요. 지도에서 자원을 체크해 보세요!',
    favorites: '즐겨찾기 진행', noFav: '즐겨찾기한 자원이 없어요. 지도에서 카드의 별을 눌러 보세요.',
    left: '{n}곳 남음', complete: '완료!', openMap: '지도 열기', achievements: '업적',
    ach_first: '첫 발자국', ach_first_d: '처음으로 한 곳 획득', ach_collect: '수집가 {n}', ach_collect_d: '{n}곳 획득',
    ach_complete: '완주 {n}', ach_complete_d: '자원 {n}종 모두 획득', ach_region: '탐험가 {p}%', ach_region_d: '한 지역을 {p}% 탐험',
    ach_fav: '단골', ach_fav_d: '즐겨찾기 3개 등록', newAch: '업적 달성: {name}', loadError: '기록을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.',
  },
  en: {
    admin: 'Admin',
    title: 'My page', navLogin: 'Sign in', loginHint: 'Sign in to carry your collected spots and favorites across web, PC and Android, and see your progress and achievements for each game here.',
    provider_password: 'Email account', provider_google: 'Google account', joined: 'Joined {d}', lastSeen: 'Last sign-in {d}',
    resetPw: 'Send password reset email', total: 'Collected', achDone: 'Achievements', favCount: 'Favorites',
    synced: 'Last synced {t}', live: 'Checks on the map tab show up here instantly', refresh: 'Refresh',
    genshin: 'Genshin Impact', wuwa: 'Wuthering Waves', overall: 'Overall progress', byRegion: 'By region', bySection: 'By category',
    goals: 'Almost done', noGoals: 'No suggestions yet. Start checking off resources on the map!',
    favorites: 'Favorites progress', noFav: 'No favorites yet. Tap the star on a card in the map.',
    left: '{n} left', complete: 'Complete!', openMap: 'Open map', achievements: 'Achievements',
    ach_first: 'First step', ach_first_d: 'Collect your first spot', ach_collect: 'Collector {n}', ach_collect_d: 'Collect {n} spots',
    ach_complete: 'Completionist {n}', ach_complete_d: 'Finish {n} resource types', ach_region: 'Explorer {p}%', ach_region_d: 'Explore {p}% of a region',
    ach_fav: 'Regular', ach_fav_d: 'Add 3 favorites', newAch: 'Achievement unlocked: {name}', loadError: "Couldn't load your progress. Please refresh in a moment.",
  },
  ja: {
    admin: '管理者',
    title: 'マイページ', navLogin: 'ログイン', loginHint: 'ログインすると Web・PC・Android どこでも獲得記録とお気に入りがつながり、ここでゲームごとの進行状況と実績を確認できます。',
    provider_password: 'メールアカウント', provider_google: 'Google アカウント', joined: '登録 {d}', lastSeen: '最終ログイン {d}',
    resetPw: 'パスワード再設定メールを受け取る', total: '獲得数', achDone: '達成した実績', favCount: 'お気に入り',
    synced: '最終同期 {t}', live: 'マップのタブでチェックするとすぐ反映されます', refresh: '更新',
    genshin: '原神', wuwa: '鳴潮', overall: '全体の進行', byRegion: '地域別の進行', bySection: '分類別の進行',
    goals: 'もう少しで完了', noGoals: 'おすすめはまだありません。マップで素材をチェックしてみましょう!',
    favorites: 'お気に入りの進行', noFav: 'お気に入りがありません。マップでカードの星を押してみてください。',
    left: '残り {n} か所', complete: '完了!', openMap: 'マップを開く', achievements: '実績',
    ach_first: 'はじめの一歩', ach_first_d: '初めて 1 か所獲得', ach_collect: 'コレクター {n}', ach_collect_d: '{n} か所獲得',
    ach_complete: 'コンプリート {n}', ach_complete_d: '素材 {n} 種類をすべて獲得', ach_region: '探検家 {p}%', ach_region_d: 'ひとつの地域を {p}% 探索',
    ach_fav: '常連', ach_fav_d: 'お気に入りを 3 つ登録', newAch: '実績達成: {name}', loadError: '記録を読み込めませんでした。しばらくしてから更新してください。',
  },
  zh: {
    admin: '管理员',
    title: '个人主页', navLogin: '登录', loginHint: '登录后，网页、电脑、安卓都能延续获取记录和收藏，并在这里查看各游戏的进度和成就。',
    provider_password: '邮箱账号', provider_google: 'Google 账号', joined: '注册于 {d}', lastSeen: '最后登录 {d}',
    resetPw: '发送重设密码邮件', total: '已获取', achDone: '已达成成就', favCount: '收藏',
    synced: '最后同步 {t}', live: '在地图标签页勾选后会立即反映', refresh: '刷新',
    genshin: '原神', wuwa: '鸣潮', overall: '总进度', byRegion: '按地区', bySection: '按分类',
    goals: '快要收集完', noGoals: '暂时没有推荐。先去地图上勾选资源吧!',
    favorites: '收藏进度', noFav: '还没有收藏。在地图上点卡片的星星试试。',
    left: '还剩 {n} 处', complete: '完成!', openMap: '打开地图', achievements: '成就',
    ach_first: '第一步', ach_first_d: '第一次获取 1 处', ach_collect: '收集家 {n}', ach_collect_d: '获取 {n} 处',
    ach_complete: '全收集 {n}', ach_complete_d: '{n} 种资源全部获取', ach_region: '探险家 {p}%', ach_region_d: '探索一个地区的 {p}%',
    ach_fav: '常客', ach_fav_d: '收藏 3 个', newAch: '达成成就: {name}', loadError: '无法读取记录，请稍后刷新。',
  },
  'zh-tw': {
    admin: '管理員',
    title: '個人頁面', navLogin: '登入', loginHint: '登入後，網頁、電腦、Android 都能延續收集紀錄和收藏，並在這裡查看各遊戲的進度和成就。',
    provider_password: '電子郵件帳號', provider_google: 'Google 帳號', joined: '註冊於 {d}', lastSeen: '最後登入 {d}',
    resetPw: '寄送重設密碼郵件', total: '已收集', achDone: '已達成成就', favCount: '收藏',
    synced: '最後同步 {t}', live: '在地圖分頁勾選後會立即反映', refresh: '重新整理',
    genshin: '原神', wuwa: '鳴潮', overall: '總進度', byRegion: '依地區', bySection: '依分類',
    goals: '快要收集完', noGoals: '暫時沒有推薦。先去地圖上勾選資源吧！',
    favorites: '收藏進度', noFav: '還沒有收藏。在地圖上點卡片的星號試試。',
    left: '還剩 {n} 處', complete: '完成！', openMap: '開啟地圖', achievements: '成就',
    ach_first: '第一步', ach_first_d: '第一次收集 1 處', ach_collect: '收集家 {n}', ach_collect_d: '收集 {n} 處',
    ach_complete: '全收集 {n}', ach_complete_d: '{n} 種資源全部收集', ach_region: '探險家 {p}%', ach_region_d: '探索一個地區的 {p}%',
    ach_fav: '常客', ach_fav_d: '收藏 3 個', newAch: '達成成就：{name}', loadError: '無法讀取紀錄，請稍後重新整理。',
  },
  pt: {
    admin: 'Admin',
    title: 'Minha página', navLogin: 'Entrar', loginHint: 'Entre na conta para levar seus locais coletados e favoritos entre web, PC e Android, e ver aqui o progresso e as conquistas de cada jogo.',
    provider_password: 'Conta de e-mail', provider_google: 'Conta Google', joined: 'Desde {d}', lastSeen: 'Último login {d}',
    resetPw: 'Enviar e-mail de redefinição de senha', total: 'Coletados', achDone: 'Conquistas', favCount: 'Favoritos',
    synced: 'Última sincronização {t}', live: 'O que você marcar na aba do mapa aparece aqui na hora', refresh: 'Atualizar',
    genshin: 'Genshin Impact', wuwa: 'Wuthering Waves', overall: 'Progresso geral', byRegion: 'Por região', bySection: 'Por categoria',
    goals: 'Quase lá', noGoals: 'Ainda sem sugestões. Comece a marcar recursos no mapa!',
    favorites: 'Progresso dos favoritos', noFav: 'Nenhum favorito ainda. Toque na estrela de um cartão no mapa.',
    left: 'faltam {n}', complete: 'Completo!', openMap: 'Abrir mapa', achievements: 'Conquistas',
    ach_first: 'Primeiro passo', ach_first_d: 'Colete seu primeiro local', ach_collect: 'Colecionador {n}', ach_collect_d: 'Colete {n} locais',
    ach_complete: 'Completista {n}', ach_complete_d: 'Complete {n} tipos de recurso', ach_region: 'Explorador {p}%', ach_region_d: 'Explore {p}% de uma região',
    ach_fav: 'Freguês', ach_fav_d: 'Adicione 3 favoritos', newAch: 'Conquista desbloqueada: {name}', loadError: 'Não foi possível carregar seu progresso. Atualize daqui a pouco.',
  },
  ru: {
    admin: 'Админ',
    title: 'Мой профиль', navLogin: 'Войти', loginHint: 'Войдите, чтобы собранные точки и избранное были с вами в вебе, на ПК и Android, а здесь смотрите прогресс и достижения по каждой игре.',
    provider_password: 'Аккаунт по почте', provider_google: 'Аккаунт Google', joined: 'С нами с {d}', lastSeen: 'Последний вход {d}',
    resetPw: 'Письмо для сброса пароля', total: 'Собрано', achDone: 'Достижения', favCount: 'Избранное',
    synced: 'Синхронизировано {t}', live: 'Отметки на вкладке карты появляются здесь сразу', refresh: 'Обновить',
    genshin: 'Genshin Impact', wuwa: 'Wuthering Waves', overall: 'Общий прогресс', byRegion: 'По регионам', bySection: 'По категориям',
    goals: 'Почти собрано', noGoals: 'Пока нечего предложить. Начните отмечать ресурсы на карте!',
    favorites: 'Прогресс избранного', noFav: 'Избранного пока нет. Нажмите звёздочку на карточке на карте.',
    left: 'осталось {n}', complete: 'Готово!', openMap: 'Открыть карту', achievements: 'Достижения',
    ach_first: 'Первый шаг', ach_first_d: 'Соберите первую точку', ach_collect: 'Собиратель {n}', ach_collect_d: 'Соберите {n} точек',
    ach_complete: 'Перфекционист {n}', ach_complete_d: 'Соберите все точки {n} видов ресурсов', ach_region: 'Исследователь {p}%', ach_region_d: 'Исследуйте регион на {p}%',
    ach_fav: 'Завсегдатай', ach_fav_d: 'Добавьте 3 в избранное', newAch: 'Достижение получено: {name}', loadError: 'Не удалось загрузить прогресс. Обновите страницу чуть позже.',
  },
  id: {
    admin: 'Admin',
    title: 'Halaman saya', navLogin: 'Masuk', loginHint: 'Masuk agar titik yang dikumpulkan dan favoritmu tersambung di web, PC, dan Android, lalu lihat progres dan pencapaian tiap game di sini.',
    provider_password: 'Akun email', provider_google: 'Akun Google', joined: 'Bergabung {d}', lastSeen: 'Terakhir masuk {d}',
    resetPw: 'Kirim email reset kata sandi', total: 'Terkumpul', achDone: 'Pencapaian', favCount: 'Favorit',
    synced: 'Terakhir sinkron {t}', live: 'Centang di tab peta langsung muncul di sini', refresh: 'Muat ulang',
    genshin: 'Genshin Impact', wuwa: 'Wuthering Waves', overall: 'Progres total', byRegion: 'Per wilayah', bySection: 'Per kategori',
    goals: 'Hampir selesai', noGoals: 'Belum ada saran. Mulai centang sumber daya di peta!',
    favorites: 'Progres favorit', noFav: 'Belum ada favorit. Ketuk bintang di kartu pada peta.',
    left: 'sisa {n}', complete: 'Selesai!', openMap: 'Buka peta', achievements: 'Pencapaian',
    ach_first: 'Langkah pertama', ach_first_d: 'Kumpulkan titik pertama', ach_collect: 'Kolektor {n}', ach_collect_d: 'Kumpulkan {n} titik',
    ach_complete: 'Tuntas {n}', ach_complete_d: 'Selesaikan {n} jenis sumber daya', ach_region: 'Penjelajah {p}%', ach_region_d: 'Jelajahi {p}% satu wilayah',
    ach_fav: 'Langganan', ach_fav_d: 'Tambahkan 3 favorit', newAch: 'Pencapaian terbuka: {name}', loadError: 'Gagal memuat progres. Coba muat ulang sebentar lagi.',
  },
  es: {
    admin: 'Admin',
    title: 'Mi página', navLogin: 'Iniciar sesión', loginHint: 'Inicia sesión para llevar tus puntos recogidos y favoritos entre web, PC y Android, y ver aquí tu progreso y logros de cada juego.',
    provider_password: 'Cuenta de correo', provider_google: 'Cuenta de Google', joined: 'Desde {d}', lastSeen: 'Último inicio {d}',
    resetPw: 'Enviar correo para cambiar la contraseña', total: 'Recogidos', achDone: 'Logros', favCount: 'Favoritos',
    synced: 'Sincronizado {t}', live: 'Lo que marques en la pestaña del mapa aparece aquí al instante', refresh: 'Actualizar',
    genshin: 'Genshin Impact', wuwa: 'Wuthering Waves', overall: 'Progreso total', byRegion: 'Por región', bySection: 'Por categoría',
    goals: 'Casi completos', noGoals: 'Aún no hay sugerencias. ¡Empieza a marcar recursos en el mapa!',
    favorites: 'Progreso de favoritos', noFav: 'Aún no tienes favoritos. Toca la estrella de una tarjeta en el mapa.',
    left: 'faltan {n}', complete: '¡Completo!', openMap: 'Abrir mapa', achievements: 'Logros',
    ach_first: 'Primer paso', ach_first_d: 'Recoge tu primer punto', ach_collect: 'Coleccionista {n}', ach_collect_d: 'Recoge {n} puntos',
    ach_complete: 'Completista {n}', ach_complete_d: 'Completa {n} tipos de recurso', ach_region: 'Explorador {p}%', ach_region_d: 'Explora el {p}% de una región',
    ach_fav: 'Habitual', ach_fav_d: 'Añade 3 favoritos', newAch: 'Logro desbloqueado: {name}', loadError: 'No se pudo cargar tu progreso. Actualiza en un momento.',
  },
};
const LANGS = Object.keys(STR);

const MAP_STR = window.BYEOLJI_STR || {};
let lang = 'ko';
const t = (k) => STR[lang]?.[k] ?? MAP_STR[lang]?.[k] ?? STR.en[k] ?? MAP_STR.en?.[k] ?? k;
const fmt = (k, o) => Object.entries(o).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, b), t(k));
// 브라우저 로캘 (번체·포르투갈어는 지역까지)
const locale = () => ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
const num = (n) => n.toLocaleString(locale());
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nameOf = (o) => (o.names && o.names[lang]) || o.name;
const pct = (d, n) => (n ? Math.floor((d / n) * 1000) / 10 : 0);
const $ = (id) => document.getElementById(id);
const root = () => $('acc-root');
// 언어별 주소(/en/account/ 등)면 지도 링크도 그 언어로
const langBase = () => {
  const p = document.querySelector('meta[name="byeolji-lang"]')?.content;
  return LANGS.includes(p) && p !== 'ko' ? '/' + p : '';
};

const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };

let user;            // undefined = 아직 모름(불러오는 중), null = 로그인 안 함
let mode = 'signIn';
let error = '';
let info = '';
let tab = lsGet('byeolji.account.tab', 'genshin');
const data = {};      // 게임 -> {cats, points: Map(id -> [area, label]), cardPts: Map(card -> ids)}
const remote = {};    // 게임 -> {collected: Set, favorites: []}
let lastSync = null;
let lastFetch = 0;
let loadFailed = false;
let seenAch = null;
let isAdmin = false;  // 서버 ADMIN_EMAILS (GET /v1/me)   // 지금 화면에 보인 달성 업적 (새로 달성하면 알림)

// --- 게임 데이터 (지도 페이지와 같은 파일, 브라우저 캐시 공유) ---
async function loadGame(g) {
  if (data[g]) return data[g];
  const [cats, points] = await Promise.all(
    ['categories', 'points'].map((f) => fetch(`/${g}/map/data/${f}.json`).then((r) => r.json())),
  );
  const byLabel = new Map();
  for (const [label, list] of Object.entries(points)) byLabel.set(+label, list);
  // 카드별 지점 id (지도 cardPoints 와 같은 규칙: 카드에 area_id 가 있으면 그 지역만)
  const cardPts = new Map();
  const all = new Map();
  for (const sec of cats.sections) {
    for (const c of sec.cards) {
      const ids = [];
      for (const l of c.label_ids) {
        for (const p of byLabel.get(l) || []) {
          if (c.area_id != null && p[1] !== c.area_id) continue;
          ids.push(p[0]);
          all.set(p[0], p[1]);
        }
      }
      cardPts.set(c.name, ids);
    }
  }
  data[g] = { cats, cardPts, all };
  return data[g];
}

// --- 서버 기록 ---
async function call(path) {
  const token = await user.getIdToken();
  const res = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}

async function fetchRemote(force = false) {
  if (!user) return;
  if (!force && Date.now() - lastFetch < REFRESH_GAP) return;
  lastFetch = Date.now();
  try {
    await Promise.all(Object.keys(GAMES).map(async (g) => {
      const [p, f] = await Promise.all([call(`/v1/progress?game=${g}`), call(`/v1/favorites?game=${g}`)]);
      remote[g] = { collected: new Set(p?.collected || []), favorites: f?.cards || [] };
    }));
    isAdmin = !!(await call('/v1/me').catch(() => null))?.is_admin;
    lastSync = new Date();
    loadFailed = false;
  } catch (e) {
    console.warn(e);
    loadFailed = true;
  }
  render();
}

// 서버 기록 + 이 브라우저 지도 탭의 기록 (아직 안 올라간 체크도 바로 보이게)
function collectedOf(g) {
  const s = new Set(remote[g]?.collected || []);
  for (const id of lsGet(GAMES[g].prefix + 'progress', [])) s.add(id);
  return s;
}
function favoritesOf(g) {
  const local = lsGet(GAMES[g].prefix + 'favorites', null);
  const dirty = lsGet(GAMES[g].prefix + 'favDirty', false);
  return (dirty && local) || remote[g]?.favorites || local || [];
}

// --- 계산 ---
function summary(g) {
  const d = data[g];
  if (!d) return null;
  const got = collectedOf(g);
  let done = 0;
  for (const id of d.all.keys()) if (got.has(id)) done++;
  const regions = (d.cats.regions || []).map((r) => {
    let n = 0, k = 0;
    for (const [id, area] of d.all) if (area === r.area_id) { n++; if (got.has(id)) k++; }
    return { r, n, k };
  }).filter((x) => x.n);
  const cards = [];
  const sections = d.cats.sections.map((s) => {
    const ids = new Set();
    for (const c of s.cards) {
      const list = d.cardPts.get(c.name) || [];
      let k = 0;
      for (const id of list) { ids.add(id); if (got.has(id)) k++; }
      if (list.length) cards.push({ c, n: list.length, k });
    }
    let k = 0;
    for (const id of ids) if (got.has(id)) k++;
    return { s, n: ids.size, k };
  }).filter((x) => x.n);
  return { total: d.all.size, done, regions, sections, cards, favorites: favoritesOf(g) };
}

// 업적 (게임별). [키, 제목, 설명, 지금 값, 목표]
function achievements(g, s) {
  const out = [['first', t('ach_first'), t('ach_first_d'), s.done, 1]];
  for (const n of [100, 500, 1000, 5000, 10000]) {
    if (n > s.total) break;
    out.push([`collect${n}`, fmt('ach_collect', { n: num(n) }), fmt('ach_collect_d', { n: num(n) }), s.done, n]);
  }
  const full = s.cards.filter((x) => x.n >= 3 && x.k === x.n).length;
  for (const n of [1, 10, 30]) out.push([`complete${n}`, fmt('ach_complete', { n }), fmt('ach_complete_d', { n }), full, n]);
  const best = Math.max(0, ...s.regions.map((x) => pct(x.k, x.n)));
  for (const p of [25, 50, 100]) out.push([`region${p}`, fmt('ach_region', { p }), fmt('ach_region_d', { p }), best, p]);
  out.push(['fav', t('ach_fav'), t('ach_fav_d'), s.favorites.length, 3]);
  return out.map(([key, title, desc, v, goal]) => ({ key: `${g}:${key}`, title, desc, v: Math.min(v, goal), goal, on: v >= goal }));
}

// --- 화면 ---
const bar = (d, n) => `<div class="bar"><i style="width:${n ? Math.min(100, (d / n) * 100) : 0}%"></i></div>`;
const mapLink = (g, card) => `${langBase()}/${g}/map/${card ? `?card=${encodeURIComponent(card)}` : ''}`;
const fmtDate = (s) => (s ? new Date(s).toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }) : '-');

function renderLogin() {
  const up = mode === 'signUp';
  root().innerHTML = `<div class="card login">
    <h2>${esc(t(up ? 'signUp' : 'signIn'))}</h2>
    <p class="hint">${esc(t('loginHint'))}</p>
    <div class="tabs" role="tablist">
      <button type="button" role="tab" aria-selected="${!up}" data-mode="signIn">${esc(t('signIn'))}</button>
      <button type="button" role="tab" aria-selected="${up}" data-mode="signUp">${esc(t('signUp'))}</button>
    </div>
    <form id="acc-form" novalidate>
      <label><span>${esc(t('email'))}</span><input id="acc-email" type="email" autocomplete="email" required></label>
      <label><span>${esc(t('password'))}</span><input id="acc-pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" required></label>
      <button class="btn primary go" type="submit">${esc(t(up ? 'signUp' : 'signIn'))}</button>
    </form>
    ${up ? '' : `<button class="link" id="acc-reset" type="button">${esc(t('forgotPassword'))}</button>`}
    ${error ? `<p class="err">${esc(error)}</p>` : ''}${info ? `<p class="ok">${esc(info)}</p>` : ''}
    <div class="or">${esc(t('or'))}</div>
    <button class="btn google" id="acc-google" type="button">${esc(t('google'))}</button>
  </div>`;
  root().querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { mode = b.dataset.mode; error = ''; info = ''; renderLogin(); }; });
  const email = () => $('acc-email').value.trim();
  $('acc-form').onsubmit = (e) => {
    e.preventDefault();
    run(() => (up ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email(), $('acc-pw').value));
  };
  if (!up) $('acc-reset').onclick = () => run(async () => { await sendPasswordResetEmail(auth, email()); info = t('resetSent'); });
  $('acc-google').onclick = () => run(() => signInWithPopup(auth, new GoogleAuthProvider()));
}

function renderAccount() {
  const games = Object.keys(GAMES);
  const sums = Object.fromEntries(games.map((g) => [g, summary(g)]));
  const achs = games.flatMap((g) => (sums[g] ? achievements(g, sums[g]) : []));
  const unlocked = achs.filter((a) => a.on);
  // 이 화면에 있는 동안 새로 달성한 업적은 알림
  if (seenAch) for (const a of unlocked) if (!seenAch.has(a.key)) toast(fmt('newAch', { name: a.title }));
  if (games.every((g) => sums[g])) seenAch = new Set(unlocked.map((a) => a.key));
  const totalDone = games.reduce((n, g) => n + (sums[g]?.done || 0), 0);
  const favN = games.reduce((n, g) => n + (sums[g]?.favorites.length || 0), 0);
  const provider = user.providerData[0]?.providerId === 'google.com' ? 'google' : 'password';
  const initial = (user.displayName || user.email || '?').trim()[0].toUpperCase();
  const s = sums[tab];

  root().innerHTML = `
  <div class="card">
    <div class="profile">
      <div class="avatar">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initial)}</div>
      <div>
        <div class="email">${esc(user.email || user.displayName || '')}${isAdmin ? ` <span class="admin">${esc(t('admin'))}</span>` : ''}</div>
        <div class="facts"><span>${esc(t('provider_' + provider))}</span>
          <span>${esc(fmt('joined', { d: fmtDate(user.metadata.creationTime) }))}</span>
          <span>${esc(fmt('lastSeen', { d: fmtDate(user.metadata.lastSignInTime) }))}</span></div>
      </div>
      <div class="row">
        <button class="btn" id="acc-out" type="button">${esc(t('signOut'))}</button>
        ${provider === 'password' ? `<button class="btn" id="acc-reset" type="button">${esc(t('resetPw'))}</button>` : ''}
      </div>
    </div>
    ${error ? `<p class="err">${esc(error)}</p>` : ''}${info ? `<p class="ok">${esc(info)}</p>` : ''}
  </div>

  <div class="card">
    <div class="stats">
      <div class="stat"><b>${num(totalDone)}</b><span>${esc(t('total'))}</span></div>
      <div class="stat"><b>${unlocked.length} / ${achs.length}</b><span>${esc(t('achDone'))}</span></div>
      <div class="stat"><b>${favN}</b><span>${esc(t('favCount'))}</span></div>
    </div>
    <div class="sync"><span><i class="live-dot" aria-hidden="true"></i>${esc(t('live'))}</span>
      <span>${lastSync ? esc(fmt('synced', { t: lastSync.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) })) : ''}
      <button class="btn" id="acc-refresh" type="button">${esc(t('refresh'))}</button></span></div>
    ${loadFailed ? `<p class="err">${esc(t('loadError'))}</p>` : ''}
  </div>

  <div class="game-tabs" role="tablist">${games.map((g) => `<button type="button" role="tab" aria-selected="${g === tab}" data-game="${g}">${esc(t(g))}</button>`).join('')}</div>
  ${s ? renderGame(tab, s, achs.filter((a) => a.key.startsWith(tab + ':'))) : `<p class="acc-loading">…</p>`}`;

  $('acc-out').onclick = () => run(() => signOut(auth));
  if ($('acc-reset')) $('acc-reset').onclick = () => run(async () => { await sendPasswordResetEmail(auth, user.email); info = t('resetSent'); });
  $('acc-refresh').onclick = () => fetchRemote(true);
  root().querySelectorAll('[data-game]').forEach((b) => {
    b.onclick = () => {
      tab = b.dataset.game;
      try { localStorage.setItem('byeolji.account.tab', JSON.stringify(tab)); } catch {}
      render();
    };
  });
}

function goalCard(g, x) {
  const c = x.c;
  const sub = x.k === x.n ? t('complete') : fmt('left', { n: num(x.n - x.k) });
  return `<a class="goal" href="${mapLink(g, c.name)}" title="${esc(t('openMap'))}">
    <span class="ic" style="--c:${esc(c.color)}"><img src="/${g}/map/icons/${c.icon}.png" alt="" loading="lazy"></span>
    <span class="nm">${esc(nameOf(c))}</span><span class="sub">${num(x.k)} / ${num(x.n)} · ${esc(sub)}</span>${bar(x.k, x.n)}</a>`;
}

function renderGame(g, s, achs) {
  const prog = (name, k, n) => `<div class="prog${n && k === n ? ' done' : ''}"><span class="nm">${esc(name)}</span>${bar(k, n)}<span class="n">${num(k)} / ${num(n)} · ${pct(k, n)}%</span></div>`;
  // 다음 목표: 5곳 이상이고 반 넘게 모았는데 아직 안 끝난 자원, 많이 모은 순 (같으면 남은 곳 적은 순)
  const goals = s.cards.filter((x) => x.n >= 5 && x.k < x.n && x.k / x.n >= 0.5)
    .sort((a, b) => b.k / b.n - a.k / a.n || (a.n - a.k) - (b.n - b.k)).slice(0, 6);
  const byName = new Map(s.cards.map((x) => [x.c.name, x]));
  const favs = s.favorites.map((n) => byName.get(n)).filter(Boolean);
  return `
  <div class="card">
    <h2>${esc(t('overall'))}</h2>
    <div class="big"><b>${pct(s.done, s.total)}%</b><span class="dim">${num(s.done)} / ${num(s.total)}</span>
      <a class="btn" href="${mapLink(g)}">${esc(t('openMap'))}</a></div>${bar(s.done, s.total)}
  </div>
  <div class="card">
    <h2>${esc(t('achievements'))}</h2>
    <div class="badges">${achs.map((a) => `<div class="badge${a.on ? ' on' : ''}"><span class="st" aria-hidden="true">${a.on ? '★' : '☆'}</span>
      <span class="t">${esc(a.title)}</span><span class="d">${esc(a.desc)} · ${num(Math.floor(a.v))} / ${num(a.goal)}</span>${a.on ? '' : bar(a.v, a.goal)}</div>`).join('')}</div>
  </div>
  <div class="card">
    <h2>${esc(t('goals'))}</h2>
    ${goals.length ? `<div class="goals">${goals.map((x) => goalCard(g, x)).join('')}</div>` : `<p class="empty">${esc(t('noGoals'))}</p>`}
    <h3>${esc(t('favorites'))}</h3>
    ${favs.length ? `<div class="goals">${favs.map((x) => goalCard(g, x)).join('')}</div>` : `<p class="empty">${esc(t('noFav'))}</p>`}
  </div>
  <div class="card cols">
    <div><h2>${esc(t('byRegion'))}</h2>${s.regions.map((x) => prog(nameOf(x.r), x.k, x.n)).join('')}</div>
    <div><h2>${esc(t('bySection'))}</h2>${s.sections.map((x) => prog(nameOf(x.s), x.k, x.n)).join('')}</div>
  </div>`;
}

function render() {
  $('acc-title').textContent = t('title');
  document.title = `Byeolji · ${t('title')}`;
  const nav = $('nav-account');
  if (nav) nav.textContent = user ? t('title') : t('navLogin');
  if (user === null) renderLogin();
  else if (user) renderAccount();
}

// Firebase 오류 코드 -> 지도와 같은 문구 (err_*)
function errText(e) {
  const c = e?.code || '';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/invalid-credential|wrong-password|user-not-found/.test(c)) return t('err_wrongCredentials');
  if (/invalid-email|missing-email/.test(c)) return t('err_invalidEmail');
  if (/weak-password|missing-password/.test(c)) return t('err_weakPassword');
  if (/email-already-in-use/.test(c)) return t('err_emailExists');
  if (/too-many-requests/.test(c)) return t('err_tooManyAttempts');
  if (/user-disabled/.test(c)) return t('err_userDisabled');
  if (/network/.test(c)) return t('err_network');
  return t('err_unknown');
}
async function run(fn) {
  error = ''; info = '';
  try { await fn(); } catch (e) { error = errText(e); }
  render();
}

let toastTimer;
function toast(text) {
  let el = $('acc-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'acc-toast';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:var(--gold);color:var(--ink);padding:10px 18px;border-radius:999px;font-weight:700;z-index:50;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
}

// --- 시작 ---
lang = window.byeoljiLang || 'ko';
document.addEventListener('langchange', () => { lang = window.byeoljiLang || lang; render(); });
// 지도 탭에서 체크·즐겨찾기를 바꾸면 바로 다시 셈
addEventListener('storage', (e) => {
  if (user && e.key && Object.values(GAMES).some((x) => e.key.startsWith(x.prefix))) render();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) fetchRemote(); });

onAuthStateChanged(auth, async (u) => {
  user = u;
  isAdmin = false;
  try { localStorage.setItem('byeolji.signedIn', u ? '1' : '0'); } catch {}
  error = ''; info = '';
  render();
  if (!u) return;
  await Promise.all(Object.keys(GAMES).map(loadGame)).catch((e) => { console.warn(e); loadFailed = true; });
  render();
  fetchRemote(true);
});
render();

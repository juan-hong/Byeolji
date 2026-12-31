// 마이페이지 (/account/): 로그인·회원가입, 계정 정보, 게임별 진행 현황·업적·다음 목표·즐겨찾기. 예전 account/account.js 를 React 로.
// 로그인·기록은 웹 지도·앱과 같은 Firebase 계정 + 계정 서버 (/v1/progress, /v1/favorites).
// 실시간: 같은 브라우저의 지도 탭이 체크하면 localStorage 가 바뀜 -> storage 이벤트로 바로 다시 셈 (서버 요청 없음).
// 서버 기록은 들어올 때·탭으로 돌아올 때(30초에 한 번까지)·새로고침 버튼으로만 받음
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { deleteMe, getFavorites, getMe, getProgress, setNickname, type Game } from '../../lib/api';
import { errKey, logOut, resetPassword, signIn, signInGoogle, signUp, watchUser, type User } from '../../lib/auth';
import { makeStore } from '../map/core';
import { makeRecord } from '../map/record';
import GoogleG from '../GoogleG';
import { AdminInbox, MyPhotos, MySuggestions } from './Suggestions';

type Dict = Record<string, Record<string, string>>;
type Props = { lang: string; acc: Dict; map: Dict };

const GAMES: Game[] = ['genshin', 'wuwa', 'hsr', 'silver'];
const REFRESH_GAP = 30000;

type Card = { name: string; names?: Record<string, string>; icon: string; color: string; label_ids: number[]; area_id?: number | null };
type Region = { area_id: number; name: string; names?: Record<string, string> };
type Cats = { sections: { name: string; names?: Record<string, string>; cards: Card[] }[]; regions?: Region[] };
// cardPts: 카드 -> 지점 id, all: 지점 id -> 지역
type GameData = { cats: Cats; cardPts: Map<string, number[]>; all: Map<number, number>; groups?: Group[]; groupOf: Map<number, string> };
type Group = { key: string; names: Record<string, string> };
type Remote = { collected: Set<number>; favorites: string[] };
type CardSum = { c: Card; n: number; k: number };
type Summary = {
  total: number; done: number; favorites: string[]; cards: CardSum[];
  regions: { key: string; r: Pick<Region, 'name' | 'names'>; n: number; k: number }[];
  sections: { s: Cats['sections'][number]; n: number; k: number }[];
};
type Ach = { key: string; title: string; desc: string; v: number; goal: number; on: boolean };

// 게임 데이터 (지도 페이지와 같은 파일, 브라우저 캐시 공유)
async function loadGame(g: Game): Promise<GameData> {
  const [cats, points, layout] = await Promise.all(
    ['categories', 'points', 'layout'].map((f) => fetch(`/${g}/map/data/${f}.json`).then((r) => r.json())),
  ) as [Cats, Record<string, number[][]>, { groups?: Group[]; maps?: { key: string; group?: string }[] }];
  // 스타레일·실팰은 지역이 방 하나라서 수백 개. 행성(묶음) 단위로 셈
  const groupOf = new Map((layout.maps || []).flatMap((m) => (m.group ? [[+m.key, m.group] as const] : [])));
  const byLabel = new Map<number, number[][]>();
  for (const [label, list] of Object.entries(points)) byLabel.set(+label, list);
  // 카드별 지점 id (지도 cardPoints 와 같은 규칙: 카드에 area_id 가 있으면 그 지역만)
  const cardPts = new Map<string, number[]>();
  const all = new Map<number, number>();
  for (const sec of cats.sections) {
    for (const c of sec.cards) {
      const ids: number[] = [];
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
  return { cats, cardPts, all, groups: layout.groups, groupOf };
}

const pct = (d: number, n: number) => (n ? Math.floor((d / n) * 1000) / 10 : 0);

export default function AccountApp({ lang: pageLang, acc, map }: Props) {
  // undefined = 아직 모름(불러오는 중), null = 로그인 안 함
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [lang, setLang] = useState(pageLang);
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [tab, setTab] = useState<Game>('genshin');
  const [data, setData] = useState<Partial<Record<Game, GameData>>>({});
  const [remote, setRemote] = useState<Partial<Record<Game, Remote>>>({});
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  // 사진 제보에 보이는 닉네임. null = 아직 모름
  const [nick, setNick] = useState<string | null>(null);
  const [nickMsg, setNickMsg] = useState('');
  // null = 보기, 문자열 = 고치는 중
  const [nickEdit, setNickEdit] = useState<string | null>(null);
  // 계정 삭제: 확인 상자 펼침 / 지우는 중 / 방금 지움
  const [delStep, setDelStep] = useState<'' | 'ask' | 'busy' | 'done'>('');
  const [tick, setTick] = useState(0);
  const [toastText, setToast] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  const lastFetch = useRef(0);
  // 지금 화면에 보인 달성 업적 (새로 달성하면 알림)
  const seenAch = useRef<Set<string> | null>(null);
  const stores = useMemo(() => Object.fromEntries(GAMES.map((g) => [g, makeStore(g)])) as Record<Game, ReturnType<typeof makeStore>>, []);

  // 브라우저에선 strings.js 들의 9개 언어 (언어 바꿈), 서버 렌더는 받은 것
  const w = typeof window !== 'undefined' ? (window as any) : {};
  const A: Dict = w.BYEOLJI_ACC_STR || acc;
  const M: Dict = w.BYEOLJI_STR || map;
  const t = (k: string) => A[lang]?.[k] ?? M[lang]?.[k] ?? A.en?.[k] ?? M.en?.[k] ?? k;
  const fmt = (k: string, o: Record<string, string | number>) => Object.entries(o).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), t(k));
  // 브라우저 로캘 (번체·포르투갈어는 지역까지)
  const locale = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' } as Record<string, string>)[lang] || lang;
  const num = (n: number) => n.toLocaleString(locale);
  const nameOf = (o: { name: string; names?: Record<string, string> }) => (o.names && o.names[lang]) || o.name;
  const fmtDate = (s?: string) => (s ? new Date(s).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) : '-');
  const fmtTime = (x: string) => new Date(x).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  // 지점 id -> 자원 이름. 새로 제보된 지점은 데이터에 없어서 분류(label)로 찾음
  const pointName = (g: Game, id: number, label?: number | null) => {
    const d = data[g];
    const card = d?.cats.sections.flatMap((x) => x.cards).find((c) => d.cardPts.get(c.name)?.includes(id) || (label != null && c.label_ids.includes(label)));
    return card ? nameOf(card) : '';
  };
  // 언어별 주소(/en/account/ 등)면 지도 링크도 그 언어로
  const mapLink = (g: Game, card?: string) => `${pageLang !== 'ko' ? '/' + pageLang : ''}/${g}/map/${card ? `?card=${encodeURIComponent(card)}` : ''}`;

  const fetchRemote = async (force = false) => {
    const u = userRef.current;
    if (!u) return;
    if (!force && Date.now() - lastFetch.current < REFRESH_GAP) return;
    lastFetch.current = Date.now();
    try {
      // 게임 하나 실패해도 나머지는 보이게
      const res = await Promise.allSettled(GAMES.map(async (g) => {
        const [p, f] = await Promise.all([getProgress(u, g), getFavorites(u, g)]);
        return [g, { collected: new Set(p?.collected || []), favorites: f?.cards || [] }] as const;
      }));
      const got = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      if (!got.length) throw (res[0] as PromiseRejectedResult).reason;
      // 받는 사이 계정이 바뀜
      if (userRef.current?.uid !== u.uid) return;
      setRemote(Object.fromEntries(got));
      const me = await getMe(u).catch(() => null);
      if (userRef.current?.uid !== u.uid) return;
      setIsAdmin(!!me?.is_admin);
      if (me) setNick(me.nickname || '');
      setLastSync(new Date());
      // 게임 하나만 못 받아도 그 게임 수치가 낮게 나오니 알림
      setLoadFailed(got.length < res.length);
    } catch (e) {
      console.warn(e);
      setLoadFailed(true);
    }
  };
  const fetchRef = useRef(fetchRemote);
  fetchRef.current = fetchRemote;

  useEffect(() => {
    setLang((window as any).byeoljiLang || pageLang);
    setTab(readTab());
    const onLang = () => setLang((window as any).byeoljiLang || pageLang);
    document.addEventListener('langchange', onLang);
    // 지도 탭에서 체크·즐겨찾기를 바꾸면 바로 다시 셈
    const onStorage = (e: StorageEvent) => {
      if (userRef.current && e.key && (e.key.startsWith('byeolji.map.') || /^byeolji\.(wuwa|hsr|silver)\.map\./.test(e.key))) setTick((x) => x + 1);
    };
    addEventListener('storage', onStorage);
    const onVis = () => { if (!document.hidden) fetchRef.current(); };
    document.addEventListener('visibilitychange', onVis);
    const off = watchUser(async (u) => {
      if (userRef.current?.uid !== u?.uid) {
        // 다른 계정: 앞 사람 기록·닉네임이 잠깐이라도 안 보이게
        setRemote({}); setNick(null); setNickEdit(null); setNickMsg(''); setLastSync(null); setLoadFailed(false);
        seenAch.current = null;
      }
      userRef.current = u;
      setUser(u);
      setIsAdmin(false);
      setError(''); setInfo('');
      if (u) setDelStep('');
      if (!u) return;
      try {
        const res = await Promise.allSettled(GAMES.map(async (g) => [g, await loadGame(g)] as const));
        const loaded = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
        if (!loaded.length) throw (res[0] as PromiseRejectedResult).reason;
        setData(Object.fromEntries(loaded));
      } catch (e) {
        console.warn(e);
        setLoadFailed(true);
      }
      fetchRef.current(true);
    });
    return () => {
      off();
      document.removeEventListener('langchange', onLang);
      removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // 제목·위쪽 메뉴
  useEffect(() => {
    document.title = `Byeolji · ${t('title')}`;
    const nav = document.getElementById('nav-account');
    if (nav && user !== undefined) nav.textContent = user ? t('title') : t('navLogin');
  }, [lang, user]);

  // 서버 기록 + 이 브라우저 지도 탭의 기록 (아직 안 올라간 체크도 바로 보이게)
  const summaries = useMemo(() => {
    const out: Partial<Record<Game, Summary>> = {};
    for (const g of GAMES) {
      const d = data[g];
      if (!d) continue;
      const st = stores[g];
      const got = new Set(remote[g]?.collected || []);
      // 이 브라우저 기록: 이 계정 것이면 아직 안 올린 변경만 얹고, 맞춘 적 없으면 합침. 다른 계정 것이면 안 봄
      const sync = makeRecord(st).sync();
      const mine = !sync.uid || sync.uid === user?.uid;
      if (sync.uid && mine && remote[g]) {
        for (const id of sync.removed) got.delete(id);
        for (const id of sync.added) got.add(id);
      } else if (mine) for (const id of st.get<number[]>('progress', [])) got.add(id);
      const local = mine ? st.get<string[] | null>('favorites', null) : null;
      const dirty = mine && st.get('favDirty', false);
      const favorites = (dirty && local) || remote[g]?.favorites || local || [];
      let done = 0;
      for (const id of d.all.keys()) if (got.has(id)) done++;
      const places = d.groups
        ? d.groups.map((x) => ({ key: x.key, r: { name: x.names.ko, names: x.names } }))
        : (d.cats.regions || []).map((r) => ({ key: String(r.area_id), r }));
      const tally = new Map<string, { n: number; k: number }>();
      for (const [id, area] of d.all) {
        const key = d.groups ? d.groupOf.get(area) : String(area);
        if (key == null) continue;
        const c = tally.get(key) || { n: 0, k: 0 };
        c.n++;
        if (got.has(id)) c.k++;
        tally.set(key, c);
      }
      const regions = places.flatMap((x) => { const c = tally.get(x.key); return c ? [{ ...x, ...c }] : []; });
      const cards: CardSum[] = [];
      const sections = d.cats.sections.map((s) => {
        const ids = new Set<number>();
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
      out[g] = { total: d.all.size, done, regions, sections, cards, favorites };
    }
    return out;
  }, [data, remote, tick, user]);

  // 업적 (게임별). [키, 제목, 설명, 지금 값, 목표]
  const achievements = (g: Game, s: Summary): Ach[] => {
    const out: [string, string, string, number, number][] = [['first', t('ach_first'), t('ach_first_d'), s.done, 1]];
    for (const n of [100, 500, 1000, 5000, 10000]) {
      if (n > s.total) break;
      out.push([`collect${n}`, fmt('ach_collect', { n: num(n) }), fmt('ach_collect_d', { n: num(n) }), s.done, n]);
    }
    const full = s.cards.filter((x) => x.n >= 3 && x.k === x.n).length;
    for (const n of [1, 10, 30]) out.push([`complete${n}`, fmt('ach_complete', { n }), fmt('ach_complete_d', { n }), full, n]);
    const best = Math.max(0, ...s.regions.filter((x) => x.n >= 10).map((x) => pct(x.k, x.n)));
    for (const p of [25, 50, 100]) out.push([`region${p}`, fmt('ach_region', { p }), fmt('ach_region_d', { p }), best, p]);
    out.push(['fav', t('ach_fav'), t('ach_fav_d'), s.favorites.length, 3]);
    return out.map(([key, title, desc, v, goal]) => ({ key: `${g}:${key}`, title, desc, v: Math.min(v, goal), goal, on: v >= goal }));
  };
  const achs = GAMES.flatMap((g) => (summaries[g] ? achievements(g, summaries[g]!) : []));
  const unlocked = achs.filter((a) => a.on);
  const unlockedKey = unlocked.map((a) => a.key).join(',');

  // 이 화면에 있는 동안 새로 달성한 업적은 알림
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!user) { seenAch.current = null; return; }
    if (seenAch.current) {
      for (const a of unlocked) {
        if (seenAch.current.has(a.key)) continue;
        setToast(fmt('newAch', { name: a.title }));
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 3000);
      }
    }
    if (GAMES.every((g) => summaries[g])) seenAch.current = new Set(unlocked.map((a) => a.key));
  }, [unlockedKey, user]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(''); setInfo('');
    try { await fn(); } catch (e) { const k = errKey(e); setError(k ? t(k) : ''); }
  };

  const removeAccount = (u: User) => run(async () => {
    setDelStep('busy');
    try { await deleteMe(u); } catch (e) { setDelStep('ask'); throw e; }
    setDelStep('done');
    await logOut();
  });

  const pickTab = (g: Game) => {
    setTab(g);
    try { localStorage.setItem('byeolji.account.tab', JSON.stringify(g)); } catch {}
  };

  const msgs = <>{error && <p className="err">{error}</p>}{info && <p className="ok">{info}</p>}{user === null && delStep === 'done' && <p className="ok">{t('delDone')}</p>}</>;

  let body;
  if (user === undefined) body = <p className="acc-loading">…</p>;
  else if (user === null) body = <Login t={t} mode={mode} setMode={(m) => { setMode(m); setError(''); setInfo(''); }} run={run} setInfo={setInfo} msgs={msgs} />;
  else {
    const totalDone = GAMES.reduce((n, g) => n + (summaries[g]?.done || 0), 0);
    const favN = GAMES.reduce((n, g) => n + (summaries[g]?.favorites.length || 0), 0);
    const provider = user.providerData[0]?.providerId === 'google.com' ? 'google' : 'password';
    const initial = (user.displayName || user.email || '?').trim()[0].toUpperCase();
    const s = summaries[tab];
    body = <>
      <div className="card">
        <div className="profile">
          <div className="avatar">{user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : initial}</div>
          <div>
            <div className="email">{user.email || user.displayName || ''}{isAdmin && <> <span className="admin">{t('admin')}</span></>}</div>
            <div className="facts"><span>{t('provider_' + provider)}</span>
              <span>{fmt('joined', { d: fmtDate(user.metadata.creationTime) })}</span>
              <span>{fmt('lastSeen', { d: fmtDate(user.metadata.lastSignInTime) })}</span></div>
            {nick !== null && (nickEdit === null
              ? <div className="nick"><span className="k">{t('nickname')}</span><b>{nick || t('nickNone')}</b>
                <button className="link" type="button" onClick={() => { setNickEdit(nick); setNickMsg(''); }}>{t('nickEdit')}</button>
                {nickMsg && <span className="nick-msg">{nickMsg}</span>}</div>
              : <form className="nick" onSubmit={(e) => {
                e.preventDefault();
                const v = nickEdit.trim();
                if (v && (v.length < 2 || v.length > 16)) { setNickMsg(t('nickBad')); return; }
                setNickMsg('');
                setNickname(user, v).then((r) => { setNick(r.nickname || ''); setNickEdit(null); setNickMsg(t('nickSaved')); },
                  (e) => setNickMsg(t(e?.status === 409 ? 'nickTaken' : e?.data?.detail === 'Daily nickname limit' ? 'nickLimit' : e?.data?.detail === 'Nickname reserved' ? 'nickReserved' : 'nickBad')));
              }}>
                <span className="k">{t('nickname')}</span>
                <input autoFocus value={nickEdit} maxLength={16} aria-label={t('nickname')} onChange={(e) => { setNickEdit(e.target.value); setNickMsg(''); }} />
                <button className="btn sm primary" type="submit">{t('nickSave')}</button>
                <button className="btn sm" type="button" onClick={() => { setNickEdit(null); setNickMsg(''); }}>{t('nickCancel')}</button>
                <small className="nick-hint">{nickMsg || t('nickHint')}</small>
              </form>)}
          </div>
          <div className="row">
            <button className="btn" id="acc-out" type="button" onClick={() => run(logOut)}>{t('signOut')}</button>
            {provider === 'password' && <button className="btn" id="acc-reset" type="button" onClick={() => run(async () => { await resetPassword(user.email || ''); setInfo(t('resetSent')); })}>{t('resetPw')}</button>}
            {delStep === '' && <button className="btn" id="acc-delete" type="button" onClick={() => setDelStep('ask')}>{t('delAccount')}</button>}
          </div>
        </div>
        {(delStep === 'ask' || delStep === 'busy') && <div className="del-box" role="alertdialog" aria-label={t('delAccount')}>
          <p className="err">{t('delWarn')}</p>
          <div className="row">
            <button className="btn" type="button" autoFocus disabled={delStep === 'busy'} onClick={() => setDelStep('')}>{t('nickCancel')}</button>
            <button className="btn danger" id="acc-delete-ok" type="button" disabled={delStep === 'busy'} onClick={() => removeAccount(user)}>{t('delOk')}</button>
          </div>
        </div>}
        {msgs}
      </div>

      <div className="card">
        <div className="stats">
          <div className="stat"><b>{num(totalDone)}</b><span>{t('total')}</span></div>
          <div className="stat"><b>{unlocked.length} / {achs.length}</b><span>{t('achDone')}</span></div>
          <div className="stat"><b>{favN}</b><span>{t('favCount')}</span></div>
        </div>
        <div className="sync"><span><i className="live-dot" aria-hidden="true"></i>{t('live')}</span>
          <span>{lastSync ? fmt('synced', { t: lastSync.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) }) : ''}
            <button className="btn" id="acc-refresh" type="button" onClick={() => fetchRemote(true)}>{t('refresh')}</button></span></div>
        {loadFailed && <p className="err">{t('loadError')}</p>}
      </div>

      {isAdmin && <AdminInbox key={'in' + user.uid} user={user} t={t} fmtTime={fmtTime} pointName={pointName} mapLink={(g) => mapLink(g)} />}

      <div className="game-tabs" role="tablist">{GAMES.map((g) => <button key={g} type="button" role="tab" aria-selected={g === tab} data-game={g} onClick={() => pickTab(g)}>{t(g)}</button>)}</div>
      {s ? <GameView g={tab} s={s} achs={achs.filter((a) => a.key.startsWith(tab + ':'))} t={t} fmt={fmt} num={num} nameOf={nameOf} mapLink={mapLink} /> : <p className="acc-loading">…</p>}
      <MyPhotos key={'ph' + user.uid} user={user} t={t} fmtTime={fmtTime} pointName={pointName} mapLink={(g) => mapLink(g)} />
      <MySuggestions key={user.uid} user={user} t={t} games={GAMES} fmtTime={fmtTime} />
    </>;
  }

  return <>
    <h1 className="page-title" id="acc-title">{t('title')}</h1>
    {/* 로그인 전: 로그인·회원가입 / 로그인 후: 계정·진행 현황·업적 */}
    <div id="acc-root" aria-live="polite">{body}</div>
    <div id="acc-toast" role="status" hidden={toastText == null} style={{ position: 'fixed', left: '50%', bottom: 28, transform: 'translateX(-50%)', background: 'var(--gold)', color: 'var(--ink)', padding: '10px 18px', borderRadius: 999, fontWeight: 700, zIndex: 50, boxShadow: '0 8px 24px rgba(0,0,0,.4)' }}>{toastText}</div>
  </>;
}

function readTab(): Game {
  try { const v = JSON.parse(localStorage.getItem('byeolji.account.tab') || 'null'); return GAMES.includes(v) ? v : 'genshin'; } catch { return 'genshin'; }
}

type T = (k: string) => string;

function Login({ t, mode, setMode, run, setInfo, msgs }: {
  t: T; mode: 'signIn' | 'signUp'; setMode: (m: 'signIn' | 'signUp') => void;
  run: (fn: () => Promise<unknown>) => void; setInfo: (s: string) => void; msgs: React.ReactNode;
}) {
  const up = mode === 'signUp';
  const email = useRef<HTMLInputElement>(null);
  const pw = useRef<HTMLInputElement>(null);
  const mail = () => email.current!.value.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(() => (up ? signUp : signIn)(mail(), pw.current!.value));
  };
  return <div className="card login">
    <h2>{t(up ? 'signUp' : 'signIn')}</h2>
    <p className="hint">{t('loginHint')}</p>
    <div className="tabs" role="tablist">
      <button type="button" role="tab" aria-selected={!up} data-mode="signIn" onClick={() => setMode('signIn')}>{t('signIn')}</button>
      <button type="button" role="tab" aria-selected={up} data-mode="signUp" onClick={() => setMode('signUp')}>{t('signUp')}</button>
    </div>
    <form id="acc-form" noValidate onSubmit={submit}>
      <label><span>{t('email')}</span><input id="acc-email" ref={email} type="email" autoComplete="email" required /></label>
      <label><span>{t('password')}</span><input id="acc-pw" ref={pw} type="password" autoComplete={up ? 'new-password' : 'current-password'} required /></label>
      <button className="btn primary go" type="submit">{t(up ? 'signUp' : 'signIn')}</button>
    </form>
    {!up && <button className="link" id="acc-reset" type="button" onClick={() => run(async () => { await resetPassword(mail()); setInfo(t('resetSent')); })}>{t('forgotPassword')}</button>}
    {msgs}
    <div className="or">{t('or')}</div>
    <button className="btn google gbtn" id="acc-google" type="button" onClick={() => run(signInGoogle)}><GoogleG /><span>{t('google')}</span></button>
  </div>;
}

const Bar = ({ d, n }: { d: number; n: number }) => <div className="bar"><i style={{ width: `${n ? Math.min(100, (d / n) * 100) : 0}%` }}></i></div>;

function GameView({ g, s, achs, t, fmt, num, nameOf, mapLink }: {
  g: Game; s: Summary; achs: Ach[]; t: T; fmt: (k: string, o: Record<string, string | number>) => string; num: (n: number) => string;
  nameOf: (o: { name: string; names?: Record<string, string> }) => string; mapLink: (g: Game, card?: string) => string;
}) {
  const prog = (key: string, name: string, k: number, n: number) => (
    <div key={key} className={'prog' + (n && k === n ? ' done' : '')}><span className="nm">{name}</span><Bar d={k} n={n} /><span className="n">{num(k)} / {num(n)} · {pct(k, n)}%</span></div>
  );
  const goalCard = (x: CardSum) => {
    const c = x.c;
    const sub = x.k === x.n ? t('complete') : fmt('left', { n: num(x.n - x.k) });
    return <a key={c.name} className="goal" href={mapLink(g, c.name)} title={t('openMap')}>
      <span className="ic" style={{ ['--c' as any]: c.color }}><img src={`/${g}/map/icons/${c.icon}.png`} alt="" loading="lazy" /></span>
      <span className="nm">{nameOf(c)}</span><span className="sub">{num(x.k)} / {num(x.n)} · {sub}</span><Bar d={x.k} n={x.n} /></a>;
  };
  // 다음 목표: 5곳 이상이고 반 넘게 모았는데 아직 안 끝난 자원, 많이 모은 순 (같으면 남은 곳 적은 순)
  const goals = s.cards.filter((x) => x.n >= 5 && x.k < x.n && x.k / x.n >= 0.5)
    .sort((a, b) => b.k / b.n - a.k / a.n || (a.n - a.k) - (b.n - b.k)).slice(0, 6);
  const byName = new Map(s.cards.map((x) => [x.c.name, x]));
  const favs = s.favorites.map((n) => byName.get(n)).filter(Boolean) as CardSum[];
  return <>
    <div className="card">
      <h2>{t('overall')}</h2>
      <div className="big"><b>{pct(s.done, s.total)}%</b><span className="dim">{num(s.done)} / {num(s.total)}</span>
        <a className="btn" href={mapLink(g)}>{t('openMap')}</a></div><Bar d={s.done} n={s.total} />
    </div>
    <div className="card">
      <h2>{t('achievements')}</h2>
      <div className="badges">{achs.map((a) => <div key={a.key} className={'badge' + (a.on ? ' on' : '')}><span className="st" aria-hidden="true">{a.on ? '★' : '☆'}</span>
        <span className="t">{a.title}</span><span className="d">{a.desc} · {num(Math.floor(a.v))} / {num(a.goal)}</span>{!a.on && <Bar d={a.v} n={a.goal} />}</div>)}</div>
    </div>
    <div className="card">
      <h2>{t('goals')}</h2>
      {goals.length ? <div className="goals">{goals.map(goalCard)}</div> : <p className="empty">{t('noGoals')}</p>}
      <h3>{t('favorites')}</h3>
      {favs.length ? <div className="goals">{favs.map(goalCard)}</div> : <p className="empty">{t('noFav')}</p>}
    </div>
    <div className="card cols">
      <div><h2>{t('byRegion')}</h2>{s.regions.map((x) => prog('r' + x.key, nameOf(x.r), x.k, x.n))}</div>
      <div><h2>{t('bySection')}</h2>{s.sections.map((x) => prog('s' + x.s.name, nameOf(x.s), x.k, x.n))}</div>
    </div>
  </>;
}

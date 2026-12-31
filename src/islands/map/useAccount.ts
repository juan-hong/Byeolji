// 지도 계정 동기화 (예전 maplib/account.js). 앱과 같은 Firebase 로그인 + 계정 서버 /v1/progress·/v1/favorites
import { useEffect, useMemo, useRef, useState } from 'react';
import { getFavorites, getProgress, putFavorites, putProgress, type Game } from '../../lib/api';
import { watchUser, type User } from '../../lib/auth';
import { makeSync, type Record_ } from './record';

type MapSide = {
  record: Record_;
  // 저장된 기록·즐겨찾기를 화면에 다시 읽음
  reload: () => void;
  favorites: () => { cards: string[]; at: number; dirty: boolean };
  setFavorites: (cards: string[], at: number) => void;
  favoritesPushed: () => void;
};

// 웹은 종료 시점이 없어서 바뀌고 이만큼 뒤 올림 (탭 숨길 때는 바로). 연달아 체크하면 몰아서 한 번
const PUSH_MS = 30_000;
const RETRY_MAX_MS = 600_000;
// 탭으로 돌아왔을 때 이만큼 지났으면 다른 기기가 바꾼 것 받음. 매번 받으면 서버 읽기가 늘어남
const REFRESH_MS = 300_000;

export function useAccount(game: Game, t: (k: string) => string, side: MapSide) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const syncedAt = useRef(0);
  const u = useRef<User | null>(null);
  const m = useRef(side);
  m.current = side;
  const tr = useRef(t);
  tr.current = t;
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const favTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fails = useRef(0);

  const run = useMemo(() => makeSync(side.record, {
    uid: () => u.current?.uid ?? null,
    get: () => getProgress(u.current!, game),
    put: (ids, base) => putProgress(u.current!, game, ids, base),
    changed: () => m.current.reload(),
  }), [game, side.record]);

  const later = (ms: number) => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => fns.current.push(), ms);
  };

  // 서버와 맞춤. 실패하면 간격을 늘려 가며 다시 (바꾼 것은 localStorage 에 남아 있어 창을 닫아도 다음에 올라감)
  const push = async () => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = null;
    const uid = u.current?.uid;
    if (!uid) return;
    setStatus(tr.current('syncing'));
    try {
      await run();
      fails.current = 0;
      syncedAt.current = Date.now();
      setFailed(false);
      if (u.current?.uid === uid) setStatus(tr.current('synced'));
    } catch (e) {
      console.warn(e);
      if (u.current?.uid !== uid) return;
      setStatus(tr.current('syncError'));
      setFailed(true);
      later(Math.min(PUSH_MS * 2 ** fails.current++, RETRY_MAX_MS));
    }
  };

  // 즐겨찾기: 로그인 때 서버와 로컬 중 나중에 바꾼 쪽을 씀, 바꾸면 2초 뒤 올림
  const pushFavorites = async () => {
    if (favTimer.current) clearTimeout(favTimer.current);
    favTimer.current = null;
    const uid = u.current?.uid;
    if (!uid) return;
    try {
      const { cards, at } = m.current.favorites();
      await putFavorites(u.current!, game, cards);
      // 올리는 사이 또 바꿨거나 계정이 바뀌었으면 그대로 둠
      if (u.current?.uid === uid && m.current.favorites().at === at) m.current.favoritesPushed();
    } catch (e) {
      console.warn(e);
    }
  };
  const pullFavorites = async () => {
    const uid = u.current?.uid;
    if (!uid) return;
    try {
      const data = await getFavorites(u.current!, game);
      if (u.current?.uid !== uid) return;
      const local = m.current.favorites();
      const remoteAt = data?.updated_at ? Date.parse(data.updated_at) : 0;
      if (!data?.updated_at || (local.dirty && local.at > remoteAt)) {
        if (local.cards.length || local.dirty) await pushFavorites();
        return;
      }
      m.current.setFavorites(data.cards || [], remoteAt);
    } catch (e) {
      console.warn(e);
    }
  };

  // 함수들이 늘 최신 ref 를 보게 묶음
  const fns = useRef({ push, pushFavorites, pullFavorites });
  fns.current = { push, pushFavorites, pullFavorites };

  useEffect(() => {
    const onHide = () => {
      if (document.hidden && pushTimer.current) fns.current.push();
      if (document.hidden && favTimer.current) fns.current.pushFavorites();
      if (!document.hidden && syncedAt.current && !fails.current && Date.now() - syncedAt.current > REFRESH_MS) fns.current.push();
    };
    // 인터넷이 돌아오면 기다리지 않고 다시
    const onOnline = () => { if (fails.current && pushTimer.current) fns.current.push(); };
    document.addEventListener('visibilitychange', onHide);
    addEventListener('online', onOnline);
    const off = watchUser((nu) => {
      const was = u.current;
      u.current = nu;
      setUser(nu);
      if (nu?.uid === was?.uid) return;
      for (const x of [pushTimer, favTimer]) { if (x.current) clearTimeout(x.current); x.current = null; }
      fails.current = 0;
      syncedAt.current = 0;
      setFailed(false);
      if (!nu) { setStatus(''); return; }
      // 기록부터: 계정이 바뀌었으면 여기서 즐겨찾기도 그 계정 것으로 바뀜
      fns.current.push().then(() => fns.current.pullFavorites());
    });
    return () => {
      off();
      document.removeEventListener('visibilitychange', onHide);
      removeEventListener('online', onOnline);
    };
  }, []);

  return {
    user,
    status,
    failed,
    localChanged() { if (u.current) later(PUSH_MS); },
    favoritesChanged() {
      if (!u.current) return;
      if (favTimer.current) clearTimeout(favTimer.current);
      favTimer.current = setTimeout(() => fns.current.pushFavorites(), 2000);
    },
    // 로그아웃 전에 남은 것 올림
    async flush() {
      if (m.current.record.pending()) await fns.current.push();
      if (favTimer.current) await fns.current.pushFavorites();
    },
  };
}

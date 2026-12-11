// 지도 계정 동기화 (예전 maplib/account.js). 앱과 같은 Firebase 로그인 + 계정 서버 /v1/progress·/v1/favorites
import { useEffect, useRef, useState } from 'react';
import { getFavorites, getProgress, putFavorites, putProgress, type Game } from '../../lib/api';
import { watchUser, type User } from '../../lib/auth';

type MapSide = {
  progress: () => number[];
  setProgress: (ids: number[]) => void;
  favorites: () => { cards: string[]; at: number; dirty: boolean };
  setFavorites: (cards: string[], at: number) => void;
  favoritesPushed: () => void;
};

export function useAccount(game: Game, t: (k: string) => string, side: MapSide) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState('');
  const u = useRef<User | null>(null);
  const m = useRef(side);
  m.current = side;
  const tr = useRef(t);
  tr.current = t;
  // 마지막으로 서버와 맞춘 updated_at (undefined = 아직 모름). 올릴 때 같이 보내서
  // 그 사이 앱·다른 탭이 쓴 기록을 덮어쓰지 않게 함. 409 면 서버 기록과 합쳐서 다시
  const serverAt = useRef<string | null | undefined>(undefined);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const favTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const upload = async () => {
    for (let i = 0; ; i++) {
      try {
        const res = await putProgress(u.current!, game, m.current.progress(), serverAt.current);
        serverAt.current = res?.updated_at ?? null;
        return;
      } catch (e: any) {
        if (e.status !== 409 || i >= 3) throw e;
        const local = new Set(m.current.progress());
        const merged = new Set([...(e.data?.collected || []), ...local]);
        if (merged.size !== local.size) m.current.setProgress([...merged]);
        serverAt.current = e.data?.updated_at ?? null;
      }
    }
  };

  // 로그인 직후: 서버 기록과 합집합 (앱과 같음). 로컬에만 있던 것도 올림
  const pullAndMerge = async () => {
    setStatus(tr.current('syncing'));
    try {
      const data = await getProgress(u.current!, game);
      serverAt.current = data?.updated_at ?? null;
      const remote = new Set(data?.collected || []);
      const local = new Set(m.current.progress());
      const merged = new Set([...remote, ...local]);
      if (merged.size !== local.size) m.current.setProgress([...merged]);
      if (merged.size !== remote.size) await upload();
      setStatus(tr.current('synced'));
    } catch (e) {
      console.warn(e);
      setStatus(tr.current('syncError'));
    }
  };

  // 웹은 종료 시점이 없어서 바뀌고 30초 뒤 올림 (탭 숨길 때는 바로). 연달아 체크하면 몰아서 한 번
  const push = async () => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = null;
    if (!u.current) return;
    setStatus(tr.current('syncing'));
    try {
      await upload();
      setStatus(tr.current('synced'));
    } catch (e) {
      console.warn(e);
      setStatus(tr.current('syncError'));
    }
  };

  // 즐겨찾기: 로그인 때 서버와 로컬 중 나중에 바꾼 쪽을 씀, 바꾸면 2초 뒤 올림
  const pushFavorites = async () => {
    if (favTimer.current) clearTimeout(favTimer.current);
    favTimer.current = null;
    if (!u.current) return;
    try {
      await putFavorites(u.current, game, m.current.favorites().cards);
      m.current.favoritesPushed();
    } catch (e) {
      console.warn(e);
    }
  };
  const pullFavorites = async () => {
    try {
      const data = await getFavorites(u.current!, game);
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
  const fns = useRef({ push, pushFavorites, pullAndMerge, pullFavorites });
  fns.current = { push, pushFavorites, pullAndMerge, pullFavorites };

  useEffect(() => {
    const onHide = () => {
      if (document.hidden && pushTimer.current) fns.current.push();
      if (document.hidden && favTimer.current) fns.current.pushFavorites();
    };
    document.addEventListener('visibilitychange', onHide);
    const off = watchUser((nu) => {
      const was = u.current;
      u.current = nu;
      setUser(nu);
      if (nu && !was) { fns.current.pullAndMerge(); fns.current.pullFavorites(); }
      if (!nu) { setStatus(''); serverAt.current = undefined; }
    });
    return () => { off(); document.removeEventListener('visibilitychange', onHide); };
  }, []);

  return {
    user,
    status,
    localChanged() {
      if (!u.current) return;
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => fns.current.push(), 30000);
    },
    favoritesChanged() {
      if (!u.current) return;
      if (favTimer.current) clearTimeout(favTimer.current);
      favTimer.current = setTimeout(() => fns.current.pushFavorites(), 2000);
    },
    // 로그아웃 전에 남은 것 올림
    async flush() {
      await fns.current.push();
      if (favTimer.current) await fns.current.pushFavorites();
    },
  };
}

// 획득 기록과 계정 동기화 (앱 categories.dart Progress · account_sync.dart 와 같은 규칙).
// 진짜 값은 localStorage 하나. 탭이 여러 개여도 바꿀 때마다 새로 읽고 써서 서로 안 덮음
import type { Store } from './core';

// uid = 이 기록을 맞춘 계정 (null = 아직), at = 그때 서버 updated_at, added·removed = 그 뒤 여기서 바꾼 것
type Sync = { uid: string | null; at: string | null; added: number[]; removed: number[] };
const NONE: Sync = { uid: null, at: null, added: [], removed: [] };
// 계정 바꿀 때 같이 치워 두는 것
const PER_ACCOUNT = ['progress', 'sync', 'favorites', 'favAt', 'favDirty'] as const;

export function makeRecord(store: Store) {
  const ids = () => new Set(store.get<number[]>('progress', []));
  const sync = (): Sync => ({ ...NONE, ...store.get<Sync>('sync', NONE) });
  const save = (set: Set<number>, s: Sync) => { store.set('progress', [...set]); store.set('sync', s); };
  return {
    ids,
    sync,
    pending: () => { const s = sync(); return s.added.length > 0 || s.removed.length > 0; },
    change(add: number[], remove: number[]) {
      const set = ids(), s = sync();
      const added = new Set(s.added), removed = new Set(s.removed);
      for (const id of add) { set.add(id); added.add(id); removed.delete(id); }
      for (const id of remove) { set.delete(id); removed.add(id); added.delete(id); }
      save(set, { ...s, added: [...added], removed: [...removed] });
    },
    /** 서버 기록 받음. 맞춘 적 있는 계정이면 서버 것에 여기서 바꾼 것만 얹고, 처음이면 합집합 */
    applyRemote(collected: number[], uid: string, at: string | null) {
      const s = sync(), remote = new Set(collected);
      if (s.uid === uid) {
        const set = new Set(remote);
        for (const id of s.removed) set.delete(id);
        for (const id of s.added) set.add(id);
        save(set, { uid, at, added: s.added.filter((x) => !remote.has(x)), removed: s.removed.filter((x) => remote.has(x)) });
      } else {
        const local = ids();
        save(new Set([...remote, ...local]), { uid, at, added: [...local].filter((x) => !remote.has(x)), removed: [] });
      }
    },
    /** 올리기 성공. 보낸 것만 지움 (올리는 사이 바꾼 것은 다음에) */
    sent(uid: string, at: string | null, sent: Sync) {
      const s = sync(), a = new Set(sent.added), r = new Set(sent.removed);
      store.set('sync', { uid, at, added: s.added.filter((x) => !a.has(x)), removed: s.removed.filter((x) => !r.has(x)) });
    },
    /** 다른 계정으로 로그인: 앞 계정 것은 치워 두고 이 계정 것을 꺼냄. 바꿨으면 true */
    switchTo(uid: string) {
      const owner = sync().uid;
      if (!owner || owner === uid) return false;
      store.set('account.' + owner, Object.fromEntries(PER_ACCOUNT.map((k) => [k, store.get(k, null)])));
      const mine = store.get<Record<string, unknown>>('account.' + uid, {});
      const empty = { progress: [], sync: NONE, favorites: [], favAt: 0, favDirty: false };
      for (const k of PER_ACCOUNT) store.set(k, mine[k] ?? empty[k]);
      return true;
    },
  };
}
export type Record_ = ReturnType<typeof makeRecord>;

type Remote = { collected?: number[]; updated_at?: string | null } | null;
type Hooks = {
  uid: () => string | null;
  get: () => Promise<Remote>;
  // base 와 서버 시각이 다르면 status 409 와 data(지금 서버 기록)를 던짐
  put: (ids: number[], base: string | null) => Promise<Remote>;
  // 저장된 기록이 바뀜 (화면 갱신)
  changed: () => void;
};

/** 받고 올리기. 겹치지 않게 차례로. 실패하면 던짐 */
export function makeSync(rec: Record_, h: Hooks) {
  let queue: Promise<unknown> = Promise.resolve();
  const stale = (uid: string) => h.uid() !== uid;

  const upload = async (uid: string) => {
    for (let i = 0; ; i++) {
      const s = rec.sync();
      try {
        const res = await h.put([...rec.ids()], s.at);
        if (!stale(uid)) rec.sent(uid, res?.updated_at ?? null, s);
        return;
      } catch (e: any) {
        if (e.status !== 409 || i >= 3) throw e;
        if (stale(uid)) return;
        rec.applyRemote(e.data?.collected || [], uid, e.data?.updated_at ?? null);
        h.changed();
      }
    }
  };

  const once = async () => {
    const uid = h.uid();
    if (!uid) return;
    if (rec.switchTo(uid)) h.changed();
    // 못 올린 것이 있으면 받지 않고 바로 올려 봄 (서버가 그대로면 읽기 한 번 아낌)
    if (rec.sync().uid !== uid || !rec.pending()) {
      const data = await h.get();
      if (stale(uid)) return;
      rec.applyRemote(data?.collected || [], uid, data?.updated_at ?? null);
      h.changed();
      if (!rec.pending()) return;
    }
    await upload(uid);
  };

  return () => {
    const job = queue.then(once);
    queue = job.catch(() => {});
    return job;
  };
}

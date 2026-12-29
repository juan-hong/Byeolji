// 획득 표시한 자리에 검증 중 사진이 있으면 물어봄: 방금 그 자리에 간 사람이 제일 정확함
import { useEffect, useState } from 'react';
import { photoUrl, votePhoto, type PhotoEntry } from '../../lib/photos';
import type { App } from './MapApp';
import { Ic } from './Panel';
import { photoErr } from './PhotoDialog';

const SHOW_MS = 12_000;
const DAY = 86_400_000;

/** 물어볼 사진. 이미 표 줬거나 한 번 물어본 건 뺌 */
export function photoToAsk({ store, account }: Pick<App, 'store' | 'account'>, photos: PhotoEntry[]) {
  if (!account.user || Date.now() < store.get('photoAskAfter', 0)) return null;
  const voted: Record<string, number> = store.get('photoVotes', {}), asked: string[] = store.get('photoAsked', []);
  return photos.find((e) => e.s === 'p' && !(e.id in voted) && !asked.includes(e.id)) ?? null;
}

export default function PhotoAsk({ app, e, base, onClose, onVoted }: {
  app: App; e: PhotoEntry; base: string; onClose: () => void; onVoted: (msg: string) => void;
}) {
  const { t, account, store } = app;
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    store.set('photoAsked', [...store.get('photoAsked', []), e.id].slice(-500));
    const timer = setTimeout(onClose, SHOW_MS);
    return () => clearTimeout(timer);
  }, [e.id]);
  const vote = async (v: 1 | -1) => {
    if (!account.user || busy) return;
    setBusy(true);
    let msg = 'photoVoted';
    try {
      await votePhoto(account.user, e.id, v);
      store.set('photoVotes', { ...store.get('photoVotes', {}), [e.id]: v });
    } catch (err: any) {
      msg = photoErr(err);
      // 가입 3일 전이면 하루 동안 안 물어봄
      if (err?.status === 403) store.set('photoAskAfter', Date.now() + DAY);
    }
    onVoted(t(msg));
  };
  return (
    <div id="photo-ask" role="dialog" aria-label={t('photoAsk')}>
      <img src={photoUrl(base, e)} alt="" />
      <div>
        <p>{t('photoAsk')}</p>
        <button className="ph-vote" type="button" disabled={busy} aria-label={t('photoAgree')} title={t('photoAgree')} onClick={() => vote(1)}>👍</button>
        <button className="ph-vote" type="button" disabled={busy} aria-label={t('photoDisagree')} title={t('photoDisagree')} onClick={() => vote(-1)}>👎</button>
      </div>
      <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
    </div>
  );
}

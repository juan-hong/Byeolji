// 사진 한 장: 그림·글·제보자(검증 중 표시)·👍/👎(왼쪽)·신고(오른쪽). 마커 정보 창·검증 목록이 같이 씀
import { useEffect, useState, type ReactNode } from 'react';
import { getPhotoText, type PhotoEntry } from '../../lib/photos';
import type { App } from './MapApp';

type Props = {
  app: App; src: string; e: PhotoEntry;
  // 지금 표 수 (투표 응답 받았으면 그 값), 내가 준 표
  up: number; down: number; mine?: 1 | -1;
  canVote: boolean; signedIn: boolean;
  onVote: (v: 1 | -1) => void; onReport: () => void;
  title?: ReactNode; extra?: ReactNode;
};

// 내 언어 번역. 없으면 빈 값
function useTranslated({ game, lang }: App, e: PhotoEntry) {
  const [tr, setTr] = useState('');
  useEffect(() => {
    let on = true;
    setTr('');
    if (e.t) getPhotoText(game, lang).then((v) => { if (on && typeof v[e.id] === 'string') setTr(v[e.id]); });
    return () => { on = false; };
  }, [game, lang, e.id, e.t]);
  return tr;
}

export default function PhotoCard({ app, src, e, up, down, mine, canVote, signedIn, onVote, onReport, title, extra }: Props) {
  const { t } = app;
  const tr = useTranslated(app, e);
  const [orig, setOrig] = useState(false);
  const text = tr && !orig ? tr : e.t;
  return (
    <figure className="ph-view">
      <img src={src} alt="" loading="lazy" />
      {(title || text) && <figcaption>{title}{title && text && ' · '}{text}
        {tr && <> <button className="link ph-tr" type="button" onClick={() => setOrig(!orig)}>{t(orig ? 'photoTranslated' : 'photoOriginal')}</button></>}</figcaption>}
      <div className="ph-by">{e.b ? t('photoBy').replace('{n}', e.b) : t('photoByAnon')}
        {e.s === 'p' && <span className="ph-badge">{t('photoBadgePending')}</span>}</div>
      <div className="ph-row ph-acts">
        <button className={'ph-vote ' + (mine === 1 ? 'on' : '')} type="button" disabled={!canVote}
          aria-label={t('photoAgree')} title={t('photoAgree')} onClick={() => onVote(1)}>👍 {up}</button>
        <button className={'ph-vote ' + (mine === -1 ? 'on' : '')} type="button" disabled={!canVote}
          aria-label={t('photoDisagree')} title={t('photoDisagree')} onClick={() => onVote(-1)}>👎 {down}</button>
        {extra}
        {signedIn && <button className="link ph-report" type="button" onClick={onReport}>{t('photoReport')}</button>}
      </div>
    </figure>
  );
}

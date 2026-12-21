// 사진 한 장: 그림·글·제보자(검증 중 표시)·👍/👎(왼쪽)·신고(오른쪽). 마커 정보 창·검증 목록이 같이 씀
import type { ReactNode } from 'react';
import type { PhotoEntry } from '../../lib/photos';
import type { App } from './MapApp';

type Props = {
  t: App['t']; src: string; e: PhotoEntry;
  // 지금 표 수 (투표 응답 받았으면 그 값), 내가 준 표
  up: number; down: number; mine?: 1 | -1;
  canVote: boolean; signedIn: boolean;
  onVote: (v: 1 | -1) => void; onReport: () => void;
  title?: ReactNode; extra?: ReactNode;
};

export default function PhotoCard({ t, src, e, up, down, mine, canVote, signedIn, onVote, onReport, title, extra }: Props) {
  return (
    <figure className="ph-view">
      <img src={src} alt="" loading="lazy" />
      {(title || e.t) && <figcaption>{title}{title && e.t && ' · '}{e.t}</figcaption>}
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

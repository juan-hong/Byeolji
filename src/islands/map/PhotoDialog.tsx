// 마커 정보 창 (원신맵스처럼 마커 누르면 오른쪽에 열림): 이름·번호·지역, 승인 사진, 획득 표시,
// 이 마커의 검증 중 사진에 동의/반대, 맨 아래 사진+글 제보. 마커가 정해져 있으니 따로 고를 것 없음
import { useEffect, useState } from 'react';
import {
  PHOTO_TEXT_MAX, getPending, photoUrl, preparePhoto, reportPhoto, submitPhoto, votePhoto,
  type PendingEntry, type PhotoEntry,
} from '../../lib/photos';
import type { App } from './MapApp';
import { Ic } from './Panel';

type Props = {
  app: App; point: number; title: string; region: string; icon: string; done: boolean; onToggle: () => void;
  photos: PhotoEntry[]; base: string; onClose: () => void;
};

// 서버 오류 -> 문구 키
export const photoErr = (e: any) =>
  e?.status === 429 ? 'photoLimit' : e?.status === 403 ? 'photoTooNew' : e?.message === 'too-big' ? 'photoTooBig' : 'photoFailed';

// 아이콘 이름은 파일 경로에 들어가니 형식 검사
const safeIcon = (x: string) => (/^[\w-]+$/.test(x) ? x : '0');

export default function PhotoDialog({ app, point, title, region, icon, done, onToggle, photos, base, onClose }: Props) {
  const { t, account, game } = app;
  const [i, setI] = useState(0);
  const [file, setFile] = useState<{ blob: Blob; type: string; url: string } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pending, setPending] = useState<{ base: string; items: PendingEntry[] } | null>(null);
  const [voted, setVoted] = useState<Record<string, 1 | -1>>({});
  const cur = photos[Math.min(i, photos.length - 1)];

  // 다른 마커로 바뀌면 처음부터
  useEffect(() => { setI(0); setFile(null); setText(''); setMsg(''); setErr(''); }, [point]);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  useEffect(() => { getPending(game).then(setPending).catch(() => setPending(null)); }, [game]);
  const here = pending ? pending.items.filter((e) => e.p === point) : [];

  const pick = async (f: File | undefined) => {
    setErr(''); setMsg('');
    if (!f) return;
    try { setFile(await preparePhoto(f)); } catch (e) { setErr(t(photoErr(e))); }
  };
  const send = async () => {
    if (!account.user || !file) return;
    setBusy(true); setErr('');
    try {
      await submitPhoto(account.user, game, point, text.trim(), file.blob, file.type);
      setFile(null); setText('');
      setMsg(t('photoSent'));
    } catch (e) { setErr(t(photoErr(e))); }
    setBusy(false);
  };
  const report = async (id: string) => {
    if (!account.user || !confirm(t('photoReportConfirm'))) return;
    setErr(''); setMsg('');
    try { await reportPhoto(account.user, id); setMsg(t('photoReported')); } catch (e) { setErr(t(photoErr(e))); }
  };
  const vote = async (id: string, v: 1 | -1) => {
    if (!account.user) return;
    setErr(''); setMsg('');
    try { await votePhoto(account.user, id, v); setVoted((o) => ({ ...o, [id]: v })); } catch (e) { setErr(t(photoErr(e))); }
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={title}>
      <header>
        <img className="mk-ic" src={`icons/${safeIcon(icon)}.png`} alt="" />
        <div className="mk-tt"><b>{title} <span className="dim">#{point}</span></b>{region && <small>{region}</small>}</div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>

      {cur ? (
        <figure className="ph-view">
          <img src={photoUrl(base, cur)} alt="" />
          {cur.t && <figcaption>{cur.t}</figcaption>}
          <div className="ph-row">
            {photos.length > 1 && <>
              <button className="outline" type="button" onClick={() => setI((i + photos.length - 1) % photos.length)}>‹</button>
              <span>{i + 1}/{photos.length}</span>
              <button className="outline" type="button" onClick={() => setI((i + 1) % photos.length)}>›</button>
            </>}
            {account.user && <button className="link" type="button" onClick={() => report(cur.id)}>{t('photoReport')}</button>}
          </div>
        </figure>
      ) : <p className="hint">{t('photoNone')}</p>}

      <button className={'mk-done ' + (done ? 'outline' : 'primary')} type="button" onClick={onToggle}>
        <Ic id="check" />{t(done ? 'markUncollect' : 'markCollect')}
      </button>

      {here.length > 0 && <>
        <h3>{t('photoPendingHere')}</h3>
        <p className="hint">{t('photoVerifyHint')}</p>
        {here.map((e) => (
          <figure key={e.id} className="ph-view">
            <img src={photoUrl(pending!.base, e)} alt="" loading="lazy" />
            {e.t && <figcaption>{e.t}</figcaption>}
            {account.user && <div className="ph-row">
              <button className={voted[e.id] === 1 ? 'primary' : 'outline'} type="button" onClick={() => vote(e.id, 1)}>{t('photoAgree')}</button>
              <button className={voted[e.id] === -1 ? 'primary' : 'outline'} type="button" onClick={() => vote(e.id, -1)}>{t('photoDisagree')}</button>
              <button className="link" type="button" onClick={() => report(e.id)}>{t('photoReport')}</button>
            </div>}
          </figure>
        ))}
      </>}

      <h3>{t('photoSubmit')}</h3>
      {!account.user ? <p className="hint">{t('photoLogin')}</p> : <>
        <p className="hint">{t('photoGuide')}</p>
        <label className="ph-file outline"><Ic id="cam" /><span>{t('photoPick')}</span>
          <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} /></label>
        {file && <img className="ph-prev" src={file.url} alt="" />}
        <textarea className="ph-text" maxLength={PHOTO_TEXT_MAX} rows={3} placeholder={t('photoTextHint')} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ph-row"><small>{text.length}/{PHOTO_TEXT_MAX}</small>
          <button className="primary" type="button" disabled={!file || busy} onClick={send}>{t(busy ? 'photoSending' : 'photoSend')}</button></div>
      </>}
      {err && <div className="err">{err}</div>}{msg && <div className="msg">{msg}</div>}
    </aside>
  );
}

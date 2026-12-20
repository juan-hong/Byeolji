// 마커 사진 창: 승인된 사진 보기·신고, 사진+글 제보 (마커 우클릭·길게 누르기로 엶)
import { useEffect, useState } from 'react';
import { PHOTO_TEXT_MAX, photoUrl, preparePhoto, reportPhoto, submitPhoto, type PhotoEntry } from '../../lib/photos';
import type { App } from './MapApp';
import { Ic } from './Panel';

type Props = { app: App; point: number; title: string; photos: PhotoEntry[]; base: string; onClose: () => void };

// 서버 오류 -> 문구 키
export const photoErr = (e: any) =>
  e?.status === 429 ? 'photoLimit' : e?.status === 403 ? 'photoTooNew' : e?.message === 'too-big' ? 'photoTooBig' : 'photoFailed';

export default function PhotoDialog({ app, point, title, photos, base, onClose }: Props) {
  const { t, account, game } = app;
  const [i, setI] = useState(0);
  const [file, setFile] = useState<{ blob: Blob; type: string; url: string } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const cur = photos[i];

  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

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
  const report = async () => {
    if (!account.user || !cur || !confirm(t('photoReportConfirm'))) return;
    try { await reportPhoto(account.user, cur.id); setMsg(t('photoReported')); } catch (e) { setErr(t(photoErr(e))); }
  };

  return (
    <div className="ph-back" onClick={onClose}>
      <div className="ph-dlg" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header><b>{title}</b><button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button></header>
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
              {account.user && <button className="link" type="button" onClick={report}>{t('photoReport')}</button>}
            </div>
          </figure>
        ) : <p className="hint">{t('photoNone')}</p>}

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
      </div>
    </div>
  );
}

// 빠진 곳 제보: 지도에서 고른 자리에 분류·사진·메모 붙여 새 지점으로 올림. 올리면 바로 '검증 중' 마커로 보임
import { useEffect, useState } from 'react';
import { PHOTO_TEXT_MAX, pastedImage, preparePhoto, submitPhoto } from '../../lib/photos';
import type { App } from './MapApp';
import { Ic, LoginHint } from './Panel';
import { photoErr } from './PhotoDialog';

type Props = { app: App; at: { x: number; y: number }; area: number; place: string; onClose: () => void; onSent: () => void };

export default function NewPointDialog({ app, at, area, place, onClose, onSent }: Props) {
  const { t, account, game, data, cur, nameOf } = app;
  const cards = data ? data.cats.sections.flatMap((s) => s.cards) : [];
  const [label, setLabel] = useState<number>(cards[0]?.label_ids[0] ?? 0);
  const [file, setFile] = useState<{ blob: Blob; type: string; url: string } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const pick = async (f: File | undefined) => {
    setErr('');
    if (!f) return;
    try { setFile(await preparePhoto(f)); } catch (e) { setErr(t(photoErr(e))); }
  };
  // 어디에 포커스가 있든 Ctrl+V 로 사진 받음. 글 붙여넣기는 그대로 둠
  useEffect(() => {
    if (!account.user) return;
    const p = (e: ClipboardEvent) => {
      const f = pastedImage(e);
      if (!f || busy) return;
      e.preventDefault();
      pick(f);
    };
    addEventListener('paste', p);
    return () => removeEventListener('paste', p);
  }, [account.user, busy]);
  const send = async () => {
    if (!account.user || !file) return;
    setBusy(true); setErr('');
    try {
      // 지도 안 좌표로 보냄. 캔버스 배치가 바뀌어도 자리가 안 밀림
      const where = cur ? { map: cur.key, x: Math.round(at.x - cur.rect[0]), y: Math.round(at.y - cur.rect[1]) } : at;
      await submitPhoto(account.user, game, 0, text.trim(), file.blob, file.type, { label, area, ...where });
      onSent();
    } catch (e) { setErr(t(photoErr(e))); setBusy(false); }
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={t('newPointTitle')}>
      <header>
        <div className="mk-tt"><b>{t('newPointTitle')}</b><small>{place}</small></div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>
      {!account.user ? <LoginHint app={app} /> : <>
        <p className="hint">{t('newPointGuide')}</p>
        <select className="np-cat" value={label} onChange={(e) => setLabel(+e.target.value)} aria-label={t('newPointCat')}>
          {cards.map((c) => <option key={c.name} value={c.label_ids[0]}>{nameOf(c)}</option>)}
        </select>
        <label className="ph-file outline"><Ic id="cam" /><span>{t('photoPick')}</span>
          <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} /></label>
        <p className="hint ph-paste">{t('photoPasteHint')}</p>
        {file && <img className="ph-prev" src={file.url} alt="" />}
        <textarea className="ph-text" maxLength={PHOTO_TEXT_MAX} rows={3} placeholder={t('photoTextHint')} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ph-row"><small>{text.length}/{PHOTO_TEXT_MAX}</small>
          <button className="primary" type="button" disabled={!file || busy} onClick={send}>{t(busy ? 'photoSending' : 'photoSend')}</button></div>
      </>}
      {err && <div className="err">{err}</div>}
    </aside>
  );
}

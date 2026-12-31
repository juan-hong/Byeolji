// 마커 정보 창 (원신맵스처럼 마커 누르면 오른쪽에 열림): 이름·번호·지역, 획득 표시, 사진마다 제보자·좋아요/싫어요·신고,
// 맨 아래 사진+글 제보. 마커가 정해져 있으니 따로 고를 것 없음
import { useEffect, useRef, useState } from 'react';
import {
  PHOTO_TEXT_MAX, SNAP_DELAY, getPending, pastedImage, photoUrl, preparePhoto, reportPhoto, submitPhoto, votePhoto,
  type PendingEntry, type PhotoEntry,
} from '../../lib/photos';
import type { App } from './MapApp';
import { Ic, LoginHint } from './Panel';
import PhotoCard from './PhotoCard';

type Props = {
  app: App; point: number; title: string; once: boolean; region: string; icon: string; done: boolean; onToggle: () => void;
  photos: PhotoEntry[]; base: string; onClose: () => void; onChanged: () => void;
};

// 서버 오류 -> 문구 키
export const photoErr = (e: any) =>
  e?.status === 429 ? 'photoLimit' : e?.status === 403 ? 'photoTooNew' : e?.message === 'too-big' ? 'photoTooBig' : 'photoFailed';

// 아이콘 이름은 파일 경로에 들어가니 형식 검사
const safeIcon = (x: string) => (/^[\w-]+$/.test(x) ? x : '0');

export default function PhotoDialog({ app, point, title, once, region, icon, done, onToggle, photos, base, onClose, onChanged }: Props) {
  const { t, account, game } = app;
  const [file, setFile] = useState<{ blob: Blob; type: string; url: string } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pending, setPending] = useState<{ base: string; items: PendingEntry[] } | null>(null);
  const [voted, setVoted] = useState<Record<string, 1 | -1>>(() => app.store.get('photoVotes', {}));
  // 투표 응답의 표 수. 스냅샷 다시 만들어지기 전에도 바로 보임
  const [counts, setCounts] = useState<Record<string, { u: number; n: number }>>({});

  // 키보드로 연 경우만 초점을 창으로, 닫으면 마커로 돌려줌
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    if (!from?.matches(':focus-visible')) return;
    box.current?.focus({ preventScroll: true });
    return () => { if (from.isConnected) from.focus({ preventScroll: true }); };
  }, []);
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}${location.pathname}?point=${point}`);
      setCopied(true);
    } catch { setErr(t('copyFailed')); }
  };
  useEffect(() => { setCopied(false); }, [point]);

  // 다른 마커로 바뀌면 처음부터
  useEffect(() => { setFile(null); setText(''); setMsg(''); setErr(''); }, [point]);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const loadPending = (fresh = false) => getPending(game, fresh).then(setPending).catch(() => setPending(null));
  useEffect(() => { loadPending(); }, [game]);
  // 내가 바꾼 뒤: 스냅샷 다시 만들어질 때쯤 새로 받기
  const changed = () => { onChanged(); setTimeout(() => loadPending(true), SNAP_DELAY); };

  // 마커 사진(검증됨 먼저 최대 3장) + 거기 못 든 검증 중 사진
  const shown = new Set(photos.map((e) => e.id));
  const list: { e: PhotoEntry; base: string }[] = [
    ...photos.map((e) => ({ e, base })),
    ...(pending ? pending.items.filter((e) => e.p === point && !shown.has(e.id)).map((e) => ({ e: { ...e, s: 'p' as const }, base: pending.base })) : []),
  ];

  const pick = async (f: File | undefined) => {
    setErr(''); setMsg('');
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
      await submitPhoto(account.user, game, point, text.trim(), file.blob, file.type);
      setFile(null); setText('');
      setMsg(t('photoSent'));
      changed();
    } catch (e) { setErr(t(photoErr(e))); }
    setBusy(false);
  };
  const report = async (id: string) => {
    if (!account.user || !confirm(t('photoReportConfirm'))) return;
    setErr(''); setMsg('');
    try { await reportPhoto(account.user, id); setMsg(t('photoReported')); changed(); } catch (e) { setErr(t(photoErr(e))); }
  };
  const vote = async (id: string, v: 1 | -1) => {
    if (!account.user) return;
    setErr(''); setMsg('');
    try {
      const r = await votePhoto(account.user, id, v);
      setVoted((o) => ({ ...o, [id]: v }));
      app.store.set('photoVotes', { ...app.store.get('photoVotes', {}), [id]: v });
      if (typeof r?.up === 'number') setCounts((o) => ({ ...o, [id]: { u: r.up, n: r.down } }));
      changed();
    } catch (e) { setErr(t(photoErr(e))); }
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={title} ref={box} tabIndex={-1}>
      <header>
        <img className="mk-ic" src={`icons/${safeIcon(icon)}.png`} alt="" />
        <div className="mk-tt"><b>{title} <span className="dim">#{point}</span></b>{region && <small>{region}</small>}</div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>

      {once && <p className="hint">{t('onceNote')}</p>}
      <button className={'mk-done ' + (done ? 'outline' : 'primary')} type="button" onClick={onToggle}>
        <Ic id="check" />{t(done ? 'markUncollect' : 'markCollect')}
      </button>
      <button className="link" type="button" onClick={copyLink}>{t(copied ? 'linkCopied' : 'copyLink')}</button>

      {list.length ? list.map(({ e, base: b }) => {
        const c = counts[e.id] ?? { u: e.u || 0, n: e.n || 0 };
        return <PhotoCard key={e.id} app={app} src={photoUrl(b, e)} e={e} up={c.u} down={c.n} mine={voted[e.id]}
          canVote={!!account.user} signedIn={!!account.user}
          onVote={(v) => vote(e.id, v)} onReport={() => report(e.id)} />;
      }) : <p className="hint">{t('photoNone')}</p>}

      <h3>{t('photoSubmit')}</h3>
      {!account.user ? <LoginHint app={app} /> : <>
        <p className="hint">{t('photoGuide')}</p>
        <label className="ph-file outline"><Ic id="cam" /><span>{t('photoPick')}</span>
          <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} /></label>
        <p className="hint ph-paste">{t('photoPasteHint')}</p>
        {file && <img className="ph-prev" src={file.url} alt="" />}
        <textarea className="ph-text" maxLength={PHOTO_TEXT_MAX} rows={3} placeholder={t('photoTextHint')} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="ph-row"><small>{text.length}/{PHOTO_TEXT_MAX}</small>
          <button className="primary" type="button" disabled={!file || busy} onClick={send}>{t(busy ? 'photoSending' : 'photoSend')}</button></div>
      </>}
      {err && <div className="err">{err}</div>}{msg && <div className="msg">{msg}</div>}
    </aside>
  );
}

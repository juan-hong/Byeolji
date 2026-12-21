// 마커 정보 창 (원신맵스처럼 마커 누르면 오른쪽에 열림): 이름·번호·지역, 획득 표시, 사진마다 제보자·좋아요/싫어요·신고,
// 맨 아래 사진+글 제보. 마커가 정해져 있으니 따로 고를 것 없음
import { useEffect, useState } from 'react';
import {
  PHOTO_TEXT_MAX, SNAP_DELAY, getPending, photoUrl, preparePhoto, reportPhoto, submitPhoto, votePhoto,
  type PendingEntry, type PhotoEntry,
} from '../../lib/photos';
import type { App } from './MapApp';
import { Ic } from './Panel';

type Props = {
  app: App; point: number; title: string; region: string; icon: string; done: boolean; onToggle: () => void;
  photos: PhotoEntry[]; base: string; onClose: () => void; onChanged: () => void;
};

// 서버 오류 -> 문구 키
export const photoErr = (e: any) =>
  e?.status === 429 ? 'photoLimit' : e?.status === 403 ? 'photoTooNew' : e?.message === 'too-big' ? 'photoTooBig' : 'photoFailed';

// 아이콘 이름은 파일 경로에 들어가니 형식 검사
const safeIcon = (x: string) => (/^[\w-]+$/.test(x) ? x : '0');

export default function PhotoDialog({ app, point, title, region, icon, done, onToggle, photos, base, onClose, onChanged }: Props) {
  const { t, account, game } = app;
  const [file, setFile] = useState<{ blob: Blob; type: string; url: string } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pending, setPending] = useState<{ base: string; items: PendingEntry[] } | null>(null);
  const [voted, setVoted] = useState<Record<string, 1 | -1>>({});
  // 투표 응답의 표 수. 스냅샷 다시 만들어지기 전에도 바로 보임
  const [counts, setCounts] = useState<Record<string, { u: number; n: number }>>({});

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
      if (typeof r?.up === 'number') setCounts((o) => ({ ...o, [id]: { u: r.up, n: r.down } }));
      changed();
    } catch (e) { setErr(t(photoErr(e))); }
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={title}>
      <header>
        <img className="mk-ic" src={`icons/${safeIcon(icon)}.png`} alt="" />
        <div className="mk-tt"><b>{title} <span className="dim">#{point}</span></b>{region && <small>{region}</small>}</div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>

      <button className={'mk-done ' + (done ? 'outline' : 'primary')} type="button" onClick={onToggle}>
        <Ic id="check" />{t(done ? 'markUncollect' : 'markCollect')}
      </button>

      {list.length ? list.map(({ e, base: b }) => {
        const open = e.s === 'p';
        const c = counts[e.id] ?? { u: e.u || 0, n: e.n || 0 };
        return (
          <figure key={e.id} className="ph-view">
            <img src={photoUrl(b, e)} alt="" loading="lazy" />
            {e.t && <figcaption>{e.t}</figcaption>}
            <div className="ph-by">{e.b ? t('photoBy').replace('{n}', e.b) : t('photoByAnon')}
              {open && <span className="ph-badge">{t('photoBadgePending')}</span>}</div>
            <div className="ph-row ph-acts">
              <button className={'ph-vote ' + (voted[e.id] === 1 ? 'on' : '')} type="button" disabled={!account.user || !open}
                aria-label={t('photoAgree')} title={t('photoAgree')} onClick={() => vote(e.id, 1)}>👍 {c.u}</button>
              <button className={'ph-vote ' + (voted[e.id] === -1 ? 'on' : '')} type="button" disabled={!account.user || !open}
                aria-label={t('photoDisagree')} title={t('photoDisagree')} onClick={() => vote(e.id, -1)}>👎 {c.n}</button>
              {account.user && <button className="link ph-report" type="button" onClick={() => report(e.id)}>{t('photoReport')}</button>}
            </div>
          </figure>
        );
      }) : <p className="hint">{t('photoNone')}</p>}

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

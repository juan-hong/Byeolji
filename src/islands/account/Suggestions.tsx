// 마이페이지 건의함. MySuggestions = 보내기 + 내가 보낸 건의, AdminInbox = 관리자만 보는 글 건의 + 네 게임 사진 제보
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Game } from '../../lib/api';
import type { User } from '../../lib/auth';
import { adminPhoto, adminPhotos, deletePhoto, myPhotos, type AdminPhoto, type MyPhoto } from '../../lib/photos';
import {
  adminDelete, adminSuggestions, adminUpdate, deleteSuggestion, KINDS, mySuggestions, PLATFORMS, replySuggestion, sendSuggestion, SG_TEXT_MAX, STATUSES,
  type SgStatus, type Suggestion,
} from '../../lib/suggestions';

type T = (k: string) => string;
type Common = { user: User; t: T; games: Game[]; fmtTime: (s: string) => string };

const platName = (t: T, p: string) => ({ pc: 'PC', android: 'Android' } as Record<string, string>)[p] || t('sgWeb');

// 마지막으로 본 답변 시각. 그 뒤에 달린 답변에 '새 답변' 표시
const SEEN = 'byeolji.sgSeen';
const lastAnswer = (x: Suggestion) => x.comments.reduce((a, c) => (!c.mine && c.at > a ? c.at : a), '');

function Item({ x, t, fmtTime, me, fresh, children }: { x: Suggestion; me: string; fresh?: boolean; t: T; fmtTime: Common['fmtTime']; children?: ReactNode }) {
  return <li className="sg-item">
    <div className="sg-meta">
      <span className={'sg-st ' + x.status}>{t('sgSt_' + x.status)}</span>
      {fresh && <span className="sg-st doing">{t('sgNew')}</span>}
      <span>{[t('sgKind_' + x.kind), x.game && t(x.game), x.platform && platName(t, x.platform), x.by, fmtTime(x.created_at)].filter(Boolean).join(' · ')}</span>
    </div>
    <p className="sg-text">{x.text}</p>
    {x.comments.map((c, i) => <div key={i} className={'sg-reply' + (c.mine ? ' mine' : '')}><b>{c.mine ? me : t('sgReply')}</b> <small>{fmtTime(c.at)}</small><p className="sg-text">{c.text}</p></div>)}
    {children}
  </li>;
}

export function MySuggestions({ user, t, games, fmtTime }: Common) {
  const [rows, setRows] = useState<Suggestion[] | null>(null);
  const [kind, setKind] = useState<Suggestion['kind']>('bug');
  const [game, setGame] = useState('');
  const [platform, setPlatform] = useState('');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; k: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState('');
  useEffect(() => {
    let live = true;
    mySuggestions(user).then((r) => {
      if (!live) return;
      const last = r.map(lastAnswer).reduce((a, b) => (b > a ? b : a), '');
      try { setSeen(localStorage.getItem(SEEN) || ''); if (last) localStorage.setItem(SEEN, last); } catch {}
      setRows(r);
    }, () => { if (live) setMsg({ ok: false, k: 'sgFail' }); });
    return () => { live = false; };
  }, [user]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true); setMsg(null);
    try {
      const x = await sendSuggestion(user, { kind, game: (game || null) as Game | null, platform: (platform || null) as Suggestion['platform'], text: text.trim() });
      setRows((o) => [x, ...(o || [])]);
      setText('');
      setMsg({ ok: true, k: 'sgSent' });
    } catch (err: any) {
      setMsg({ ok: false, k: err?.data?.detail === 'Daily suggestion limit' ? 'sgLimit' : 'sgFail' });
    }
    setBusy(false);
  };
  const remove = async (id: string) => {
    if (!confirm(t('sgDeleteAsk'))) return;
    try { await deleteSuggestion(user, id); setRows((o) => (o || []).filter((x) => x.id !== id)); } catch { setMsg({ ok: false, k: 'sgFail' }); }
  };

  const reply = async (id: string, s: string) => {
    setMsg(null);
    try { const x = await replySuggestion(user, id, s); setRows((o) => (o || []).map((y) => (y.id === id ? x : y))); return true; } catch { setMsg({ ok: false, k: 'sgFail' }); return false; }
  };

  return <section className="card sg" id="suggest">
    <h2>{t('sgTitle')}</h2>
    <p className="dim small">{t('sgHint')}</p>
    <form onSubmit={send}>
      <div className="sg-pick">
        <label><span>{t('sgKind')}</span><select value={kind} onChange={(e) => setKind(e.target.value as Suggestion['kind'])}>{KINDS.map((k) => <option key={k} value={k}>{t('sgKind_' + k)}</option>)}</select></label>
        <label><span>{t('sgGame')}</span><select value={game} onChange={(e) => setGame(e.target.value)}><option value="">{t('sgAny')}</option>{games.map((g) => <option key={g} value={g}>{t(g)}</option>)}</select></label>
        <label><span>{t('sgPlatform')}</span><select value={platform} onChange={(e) => setPlatform(e.target.value)}><option value="">{t('sgAny')}</option>{PLATFORMS.map((p) => <option key={p} value={p}>{platName(t, p)}</option>)}</select></label>
      </div>
      <textarea value={text} maxLength={SG_TEXT_MAX} rows={4} placeholder={t('sgText')} aria-label={t('sgTitle')} onChange={(e) => setText(e.target.value)} />
      <div className="sg-send"><small className="dim">{text.length}/{SG_TEXT_MAX}</small><button className="btn primary" type="submit" disabled={busy || !text.trim()}>{t('sgSend')}</button></div>
    </form>
    {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{t(msg.k)}</p>}
    <h3>{t('sgMine')}</h3>
    {rows && !rows.length && <p className="empty">{t('sgNone')}</p>}
    <ul className="sg-list">{(rows || []).map((x) => <Item key={x.id} x={x} t={t} fmtTime={fmtTime} me={t('sgMe')} fresh={lastAnswer(x) > seen}>
      {x.can_reply && <CommentBox hint={t('sgReplyHint')} add={t('sgReplyAdd')} onSend={(s) => reply(x.id, s)} />}
      <button className="sg-link" type="button" onClick={() => remove(x.id)}>{t('sgDelete')}</button></Item>)}</ul>
  </section>;
}

type PointName = (g: Game, id: number, label?: number | null) => string;
const MY_ST: Record<string, string> = { pending: 'photoStPending', approved: 'photoStApproved', hidden: 'photoStHidden', rejected: 'photoStRejected' };

/** 내가 올린 사진: 상태 보기, 지우기 */
export function MyPhotos({ user, t, fmtTime, pointName, mapLink }: Omit<Common, 'games'> & { pointName: PointName; mapLink: (g: Game) => string }) {
  const [rows, setRows] = useState<MyPhoto[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    myPhotos(user).then((r) => { if (live) setRows(r); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [user]);
  const remove = async (id: string) => {
    if (!confirm(t('photoDeleteConfirm'))) return;
    setFailed(false);
    try { await deletePhoto(user, id); setRows((o) => (o || []).filter((x) => x.id !== id)); } catch { setFailed(true); }
  };
  return <section className="card sg" id="my-photos">
    <h2>{t('myPhotos')}</h2>
    {failed && <p className="err" role="status">{t('sgFail')}</p>}
    {rows && !rows.length && <p className="empty">{t('myPhotosNone')}</p>}
    <ul className="sg-list">{(rows || []).map((p) => <li key={p.id} className="sg-item sg-photo">
      <a href={p.url} target="_blank" rel="noopener"><img src={p.url} alt="" loading="lazy" /></a>
      <div>
        <div className="sg-meta"><span className={'sg-st ' + (p.status === 'approved' ? 'done' : p.status === 'pending' ? 'doing' : 'seen')}>{t(MY_ST[p.status] || p.status)}</span>
          <span>{[t(p.game), pointName(p.game as Game, p.point, p.label), fmtTime(p.created_at)].filter(Boolean).join(' · ')} · 👍 {p.up} 👎 {p.down}</span></div>
        <p className="sg-text">{p.text}</p>
        <div className="row">
          {(p.status === 'pending' || p.status === 'approved') && <a className="btn sm" href={`${mapLink(p.game as Game)}?point=${p.point}`} target="_blank" rel="noopener">{t('photoShowOnMap')}</a>}
          <button className="sg-link" type="button" onClick={() => remove(p.id)}>{t('photoDelete')}</button>
        </div>
      </div>
    </li>)}</ul>
  </section>;
}

const PHOTO_ST = [['pending', 'photoStPending'], ['hidden', 'photoStHidden']] as const;

export function AdminInbox({ user, t, fmtTime, pointName, mapLink }: Omit<Common, 'games'> & {
  pointName: PointName; mapLink: (g: Game) => string;
}) {
  const [tab, setTab] = useState<'text' | 'photo'>('text');
  // 상태마다 따로 받음. 개수를 처음부터 보여 주려고 끝난 것 빼고 미리 받아 둠
  const [texts, setTexts] = useState<Partial<Record<SgStatus, Suggestion[]>>>({});
  const [photos, setPhotos] = useState<Partial<Record<string, AdminPhoto[]>>>({});
  const [st, setSt] = useState<SgStatus>('new');
  const [pst, setPst] = useState<string>('pending');
  const [failed, setFailed] = useState(false);
  const loadText = (s: SgStatus) => adminSuggestions(user, s).then((r) => setTexts((o) => ({ ...o, [s]: r })), () => setFailed(true));
  const loadPhoto = (s: string) => adminPhotos(user, s).then((r) => setPhotos((o) => ({ ...o, [s]: r })), () => setFailed(true));
  useEffect(() => { (['new', 'seen', 'doing'] as const).forEach(loadText); PHOTO_ST.forEach(([s]) => loadPhoto(s)); }, [user]);
  useEffect(() => { if (st === 'done' && !texts.done) loadText('done'); }, [st]);

  const act = async (fn: () => Promise<unknown>) => { setFailed(false); try { await fn(); return true; } catch (e: any) {
    setFailed(true);
    // 그새 답글이 와서 막힌 것: 새로 받아 보여 줌
    if (e?.data?.detail === 'New reply arrived') { loadText('new'); loadText(st); }
    return false;
  } };
  // 바뀐 건의를 새 상태 목록으로 옮김 (다시 안 받음)
  const put = (from: SgStatus, x: Suggestion) => setTexts((o) => {
    const next = { ...o, [from]: (o[from] || []).filter((y) => y.id !== x.id) };
    // 아직 안 받은 목록이면 열 때 통째로 받음
    if (next[x.status]) next[x.status] = from === x.status ? o[from]!.map((y) => (y.id === x.id ? x : y)) : [x, ...next[x.status]!];
    return next;
  });
  const n = (l?: unknown[]) => (l ? ` ${l.length}` : '');
  const wait = (texts.new?.length || 0) + (photos.pending?.length || 0) + (photos.hidden?.length || 0);

  return <section className="card sg" id="inbox">
    <h2>{t('sgInbox')} {wait > 0 && <span className="admin">{wait}</span>}</h2>
    <div className="sg-tabs">
      <button type="button" className={tab === 'text' ? 'on' : ''} onClick={() => setTab('text')}>{t('sgLetters')}</button>
      <button type="button" className={tab === 'photo' ? 'on' : ''} onClick={() => setTab('photo')}>{t('sgPhotos')}</button>
    </div>
    <div className="sg-chips">
      {tab === 'text'
        ? STATUSES.map((s) => <button key={s} type="button" className={st === s ? 'on' : ''} onClick={() => setSt(s)}>{t('sgSt_' + s)}{n(texts[s])}</button>)
        : PHOTO_ST.map(([s, k]) => <button key={s} type="button" className={pst === s ? 'on' : ''} onClick={() => setPst(s)}>{t(k)}{n(photos[s])}</button>)}
    </div>
    {failed && <p className="err">{t('sgFail')}</p>}
    {tab === 'text' ? <>
      {texts[st] && !texts[st]!.length && <p className="empty">{t('sgEmpty')}</p>}
      <ul className="sg-list">{(texts[st] || []).map((x) => <Item key={x.id} x={x} t={t} fmtTime={fmtTime} me={x.by || t('sgSender')}>
        <div className="sg-chips">{STATUSES.map((s) => <button key={s} type="button" className={x.status === s ? 'on' : ''} disabled={x.status === s}
          onClick={() => act(async () => put(st, await adminUpdate(user, x, { status: s })))}>{t('sgSt_' + s)}</button>)}</div>
        <CommentBox hint={t('sgCommentHint')} add={t('sgCommentAdd')} onSend={(comment) => act(async () => put(st, await adminUpdate(user, x, { comment })))} />
        <button className="sg-link" type="button" onClick={() => confirm(t('sgDeleteAsk')) && act(async () => { await adminDelete(user, x.id); setTexts((o) => ({ ...o, [st]: o[st]!.filter((y) => y.id !== x.id) })); })}>{t('sgDelete')}</button>
      </Item>)}</ul>
    </> : <>
      {photos[pst] && !photos[pst]!.length && <p className="empty">{t('sgEmpty')}</p>}
      <ul className="sg-list">{(photos[pst] || []).map((p) => {
        const go = (a: 'approve' | 'reject' | 'delete') => act(async () => {
          await adminPhoto(user, p.id, a);
          setPhotos((o) => ({ ...o, [pst]: o[pst]!.filter((y) => y.id !== p.id) }));
        });
        return <li key={p.id} className="sg-item sg-photo">
          <a href={p.url} target="_blank" rel="noopener"><img src={p.url} alt="" loading="lazy" /></a>
          <div>
            <div className="sg-meta"><span>{t(p.game)} · {pointName(p.game as Game, p.point, p.label)} #{p.point} · {fmtTime(p.created_at)} · +{p.up} / -{p.down} / !{p.reports}</span></div>
            <p className="sg-text">{p.text}</p>
            <div className="row">
              <button className="btn sm primary" type="button" onClick={() => go('approve')}>{t('photoApprove')}</button>
              <button className="btn sm" type="button" onClick={() => go('reject')}>{t('photoReject')}</button>
              <a className="btn sm" href={`${mapLink(p.game as Game)}?point=${p.point}`} target="_blank" rel="noopener">{t('photoShowOnMap')}</a>
              <button className="sg-link" type="button" onClick={() => confirm(t('photoDeleteConfirm')) && go('delete')}>{t('photoDelete')}</button>
            </div>
          </div>
        </li>;
      })}</ul>
    </>}
  </section>;
}

function CommentBox({ hint, add, onSend }: { hint: string; add: string; onSend: (s: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  return <form className="sg-comment" onSubmit={async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await onSend(text.trim())) setText('');
    setBusy(false);
  }}>
    <textarea rows={2} value={text} maxLength={SG_TEXT_MAX} placeholder={hint} aria-label={hint} onChange={(e) => setText(e.target.value)} />
    <button className="btn sm" type="submit" disabled={busy || !text.trim()}>{add}</button>
  </form>;
}

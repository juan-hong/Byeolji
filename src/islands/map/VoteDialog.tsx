// 사진 검증: 대기 중인 제보에 동의·반대 (5표면 판정). 관리자는 숨김·대기·승인 목록 관리
import { useEffect, useMemo, useState } from 'react';
import { getMe } from '../../lib/api';
import {
  adminPhoto, adminPhotos, getPending, photoUrl, reportPhoto, votePhoto, type AdminPhoto, type Pending,
} from '../../lib/photos';
import type { App } from './MapApp';
import { Ic } from './Panel';
import { photoErr } from './PhotoDialog';

const PAGE = 10;

export default function VoteDialog({ app, onClose, onShow }: { app: App; onClose: () => void; onShow: (point: number) => void }) {
  const { t, account, game, data, nameOf } = app;
  const [list, setList] = useState<Pending | null>(null);
  // 내가 이미 표 준 것 (이 브라우저). 서버도 같은 표는 한 번만 셈
  const [voted, setVoted] = useState<Record<string, number>>(() => app.store.get('photoVotes', {}));
  const [n, setN] = useState(PAGE);
  const [err, setErr] = useState('');
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState<'vote' | 'admin'>('vote');

  useEffect(() => { getPending(game).then(setList); }, [game]);
  useEffect(() => { if (account.user) getMe(account.user).then((m) => setAdmin(!!m?.is_admin)).catch(() => {}); }, [account.user]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  // 지점 id -> 자원 이름
  const nameOfPoint = useMemo(() => {
    const byLabel = new Map<number, string>();
    for (const sec of data?.cats.sections || []) for (const c of sec.cards) for (const l of c.label_ids) if (!byLabel.has(l)) byLabel.set(l, nameOf(c));
    const byId = new Map((data?.all || []).map((p) => [p[0], p]));
    return (id: number) => { const p = byId.get(id); return p ? byLabel.get(p[5]) || '' : ''; };
  }, [data, nameOf]);

  const mark = (id: string, v: number) => {
    const next = { ...voted, [id]: v };
    setVoted(next);
    app.store.set('photoVotes', next);
  };
  const vote = async (id: string, v: 1 | -1) => {
    if (!account.user) return;
    setErr('');
    try { await votePhoto(account.user, id, v); mark(id, v); } catch (e: any) {
      // 판정 끝났거나 내 사진이면 목록에서 치움
      if (e?.status === 409 || (e?.status === 403 && e?.data?.detail === 'Own photo')) mark(id, 0);
      else setErr(t(photoErr(e)));
    }
  };
  const report = async (id: string) => {
    if (!account.user || !confirm(t('photoReportConfirm'))) return;
    try { await reportPhoto(account.user, id); mark(id, 0); } catch (e) { setErr(t(photoErr(e))); }
  };

  const items = (list?.items || []).filter((e) => !(e.id in voted));
  return (
    <div className="ph-back" onClick={onClose}>
      <div className="ph-dlg wide" role="dialog" aria-modal="true" aria-label={t('photoVerify')} onClick={(e) => e.stopPropagation()}>
        <header><b>{t('photoVerify')}</b><button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button></header>
        {admin && <div className="chips">
          <button type="button" className={'chip' + (tab === 'vote' ? ' on' : '')} onClick={() => setTab('vote')}>{t('photoVerify')}</button>
          <button type="button" className={'chip' + (tab === 'admin' ? ' on' : '')} onClick={() => setTab('admin')}>{t('photoAdmin')}</button></div>}
        {tab === 'admin' && admin ? <AdminList app={app} nameOfPoint={nameOfPoint} /> : <>
          <p className="hint">{t(account.user ? 'photoVerifyHint' : 'photoLogin')}</p>
          {list && !items.length && <p className="hint">{t('photoVerifyEmpty')}</p>}
          {items.slice(0, n).map((e) => (
            <figure key={e.id} className="ph-view">
              <img src={photoUrl(list!.base, e)} alt="" loading="lazy" />
              <figcaption><b>{nameOfPoint(e.p)}</b>{e.t && <> · {e.t}</>}<div className="ph-by">{e.b ? t('photoBy').replace('{n}', e.b) : t('photoByAnon')} · 👍 {e.u || 0} · 👎 {e.n || 0}</div></figcaption>
              <div className="ph-row">
                <button className="outline" type="button" onClick={() => onShow(e.p)}><Ic id="loc" />{t('photoShowOnMap')}</button>
                {account.user && <>
                  <button className="primary" type="button" onClick={() => vote(e.id, 1)}>{t('photoAgree')}</button>
                  <button className="outline" type="button" onClick={() => vote(e.id, -1)}>{t('photoDisagree')}</button>
                  <button className="link" type="button" onClick={() => report(e.id)}>{t('photoReport')}</button>
                </>}
              </div>
            </figure>
          ))}
          {items.length > n && <button className="outline" type="button" onClick={() => setN(n + PAGE)}>{t('photoMore')}</button>}
          {err && <div className="err">{err}</div>}
        </>}
      </div>
    </div>
  );
}

function AdminList({ app, nameOfPoint }: { app: App; nameOfPoint: (id: number) => string }) {
  const { t, account, game } = app;
  const [status, setStatus] = useState('hidden');
  const [rows, setRows] = useState<AdminPhoto[]>([]);
  const load = () => { if (account.user) adminPhotos(account.user, status).then((r) => setRows(r.filter((x) => x.game === game))).catch(() => setRows([])); };
  useEffect(load, [status, account.user]);
  const act = async (id: string, a: 'approve' | 'reject' | 'delete') => {
    if (a === 'delete' && !confirm(t('photoDeleteConfirm'))) return;
    await adminPhoto(account.user!, id, a).catch(() => {});
    load();
  };
  return <>
    <div className="chips">
      {([['hidden', 'photoStHidden'], ['pending', 'photoStPending'], ['approved', 'photoStApproved']] as const).map(([s, k]) => (
        <button key={s} type="button" className={'chip' + (status === s ? ' on' : '')} onClick={() => setStatus(s)}>{t(k)}</button>
      ))}
    </div>
    {rows.map((r) => (
      <figure key={r.id} className="ph-view">
        <img src={r.url} alt="" loading="lazy" />
        <figcaption><b>{nameOfPoint(r.point)}</b> · {r.text} <small>(+{r.up} / -{r.down} / !{r.reports})</small></figcaption>
        <div className="ph-row">
          <button className="primary" type="button" onClick={() => act(r.id, 'approve')}>{t('photoApprove')}</button>
          <button className="outline" type="button" onClick={() => act(r.id, 'reject')}>{t('photoReject')}</button>
          <button className="link" type="button" onClick={() => act(r.id, 'delete')}>{t('photoDelete')}</button>
        </div>
      </figure>
    ))}
  </>;
}

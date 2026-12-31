// 다른 지도 사이트 캡처에서 획득 기록 가져오기. 찾은 것은 지도에 먼저 보여 주고, 저장을 눌러야 기록에 더함.
// 획득은 더하기만 하고 기존 기록은 안 지움
import { useEffect, useRef, useState } from 'react';
import { SITES, type Pixels, type Shot, type Site } from '../../lib/shotImport';
import type { ShotJob } from '../../lib/shotWorker';
import { useEscape } from './hooks';
import type { App } from './MapApp';
import { Ic } from './Panel';

// 한 번에 이만큼. 한 장에 몇 초씩 걸림
const MAX_SHOTS = 10;
// 이보다 큰 사진은 줄여서 읽음 (메모리)
const MAX_SIDE = 4096;

export const sitesOf = (game: string): Site[] => Object.values(SITES).filter((x) => x.game === game);

async function pixels(f: File) {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return g.getImageData(0, 0, c.width, c.height);
}

/** 워커에 한 장 맡김. 픽셀은 복사 안 하고 넘김 */
const ask = (w: Worker, { data, width, height }: Pixels, rest: Omit<ShotJob, 'im'>) => new Promise<Shot | null>((ok, no) => {
  w.onmessage = (e: MessageEvent<Shot | null>) => ok(e.data);
  w.onerror = (e) => no(e.message || 'worker');
  w.postMessage({ im: { data, width, height }, ...rest } satisfies ShotJob, [data.buffer]);
});

type Props = {
  app: App;
  // 처음 고를 사이트 key, 이 게임의 사이트 전부
  from: string;
  sites: { key: string; name: string; names?: Record<string, string> }[];
  onSite: (key: string) => void;
  // 새로 저장할 지점
  picks: Set<number>;
  onFound: (shot: Shot) => void;
  // 저장하고, 실제로 새로 더한 지점을 돌려줌
  onSave: () => number[];
  onUndo: (ids: number[]) => void;
  onClose: () => void;
};

/** 저장·되돌리기 (CodeDialog 도 씀) */
export function SaveBar({ t, n, hint, onSave, onUndo }: { t: App['t']; n: number; hint: string; onSave: () => number[]; onUndo: (ids: number[]) => void }) {
  const [saved, setSaved] = useState<number[] | null>(null);
  return saved ? <>
    <p className="hint" role="status">{t('shotSaved').replace('{n}', String(saved.length))}</p>
    {saved.length > 0 && <button id="shot-undo" className="outline" type="button" onClick={() => { onUndo(saved); setSaved(null); }}>{t('shotUndo')}</button>}
  </> : <>
    <p className="hint">{t(hint)}</p>
    <button id="shot-save" className="primary" type="button" disabled={!n} onClick={() => setSaved(onSave())}>{t('shotSave').replace('{n}', String(n))}</button>
  </>;
}

export default function ShotDialog({ app, from: first, sites: all, onSite, picks, onFound, onSave, onUndo, onClose }: Props) {
  const { t, data, game, nameOf } = app;
  const sites = sitesOf(game);
  const site = sites.find((x) => x.key === first) ?? sites[0];
  const [busy, setBusy] = useState<[number, number] | null>(null);
  const [ok, setOk] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [tight, setTight] = useState<string[]>([]);
  // 새로 읽을 때마다 저장 칸을 처음으로
  const [round, setRound] = useState(0);
  const dead = useRef(false);
  const worker = useRef<Worker | null>(null);
  // 닫으면 읽던 것도 멈춤
  useEffect(() => { dead.current = false; return () => { dead.current = true; worker.current?.terminate(); worker.current = null; }; }, []);
  useEscape(onClose);

  const read = async (list: File[]) => {
    if (!data || !list.length) return;
    setRound((n) => n + 1); setMissed([]); setTight([]);
    const spots = site.labels.flatMap((l) => data.points[l] || []).map((p) => ({ id: p[0], area: p[1], x: p[2], y: p[3] }));
    for (let i = 0; i < list.length; i++) {
      setBusy([i + 1, list.length]);
      const w = worker.current ??= new Worker(new URL('../../lib/shotWorker.ts', import.meta.url), { type: 'module' });
      const shot = await pixels(list[i]).then((im) => ask(w, im, { spots, site })).catch((e) => {
        console.warn(e);
        // 죽은 워커는 대답이 없어서 다음 장은 새로 띄움
        w.terminate(); worker.current = null;
        return null;
      });
      if (dead.current) return;
      if (shot?.tight) setTight((m) => [...m, list[i].name]);
      if (shot) { setOk((n) => n + 1); onFound(shot); } else setMissed((m) => [...m, list[i].name]);
    }
    setBusy(null);
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={t('shotImport')}>
      <header>
        <div className="mk-tt"><b>{t('shotImport')}</b><small>{nameOf(site)}</small></div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>
      {all.length > 1 && <div className="chips">{all.map((x) => (
        <button key={x.key} type="button" disabled={!!busy} className={'chip' + (x.key === site.key ? ' on' : '')} onClick={() => onSite(x.key)}>{nameOf(x)}</button>))}</div>}
      <p className="hint">{t('shotHint').replace('{site}', nameOf(site)).replace('{n}', String(MAX_SHOTS))}</p>
      <div className="shot-ex">{(['good', 'bad'] as const).map((k) => (
        <figure key={k} className={k}><img src={`/shots/import/${site.key}-${k}.webp`} width={800} height={500} alt="" /><figcaption>{k === 'good' ? '✓' : '✕'} {t(k === 'good' ? 'shotGood' : 'shotBad')}</figcaption></figure>))}</div>
      {!busy && <label className="ph-file outline"><Ic id="cam" /><span>{t('shotPick')}</span>
        <input id="shot-files" type="file" accept="image/*" multiple hidden
          onChange={(e) => { const l = [...(e.target.files || [])].slice(0, MAX_SHOTS); e.target.value = ''; read(l); }} /></label>}
      {busy && <p className="hint" role="status">{t('shotBusy').replace('{i}', String(busy[0])).replace('{n}', String(busy[1]))}</p>}
      {missed.length > 0 && <div className="err">{t('shotMiss').replace('{list}', missed.join(', '))}</div>}
      {tight.length > 0 && <div className="err">{t('shotTight').replace('{list}', tight.join(', '))}</div>}
      {ok > 0 && !busy && <SaveBar key={round} t={t} n={picks.size} hint="shotCheck" onSave={onSave} onUndo={onUndo} />}
    </aside>
  );
}

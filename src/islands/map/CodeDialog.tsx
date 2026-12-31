// 다른 지도 사이트의 기록 코드로 획득 기록 가져오기. 지도에 먼저 보여 주고 저장을 눌러야 기록에 더함 (ShotDialog 와 같음)
import { useEffect, useState } from 'react';
import { CODE_SITES, matchCode, matchPins, openCode, openPins, type CodeSite, type IdTable, type NearTable, type Pin } from '../../lib/codeImport';
import type { App } from './MapApp';
import { Ic } from './Panel';
import { SaveBar } from './ShotDialog';

export const codeSitesOf = (game: string): CodeSite[] => Object.values(CODE_SITES).filter((x) => x.game === game);

type Props = {
  app: App;
  // 처음 고를 사이트 key, 이 게임의 사이트 전부
  from: string;
  sites: { key: string; name: string; names?: Record<string, string> }[];
  onSite: (key: string) => void;
  picks: Set<number>;
  onFound: (r: { found: number[]; seen: number[] }) => void;
  onSave: () => number[];
  onUndo: (ids: number[]) => void;
  onClose: () => void;
};

export default function CodeDialog({ app, from: first, sites: all, onSite, picks, onFound, onSave, onUndo, onClose }: Props) {
  const { t, data, game, nameOf } = app;
  const sites = codeSitesOf(game);
  const [site, setSite] = useState(sites.find((x) => x.key === first) ?? sites[0]);
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<'codeBad' | 'codeFileBad' | 'codeNet' | null>(null);
  const [res, setRes] = useState<{ n: number; miss: number } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const read = async (text: string) => {
    if (!data) return;
    setBusy(true); setBad(null); setRes(null);
    // 다른 사이트를 골라 둔 채 붙여넣는 일이 있음. 고른 곳부터 읽어 보고 안 되면 나머지도 봄
    let from = site, pins: Pin[] | null = null, list: string[] | null = null;
    for (from of [site, ...sites.filter((x) => x !== site)]) {
      if (from.near) pins = openPins(text, from); else list = await openCode(text, from);
      if (pins || list) break;
    }
    if (pins || list) setSite(from);
    else { setBusy(false); setBad(site.backup ? 'codeFileBad' : 'codeBad'); return; }
    try {
      const r = await fetch(`data/${from.key}.json`);
      if (!r.ok) throw new Error(String(r.status));
      const table = await r.json();
      const { found, miss } = pins ? matchPins(pins, table as NearTable, data.all.map((p) => [p[0], p[5], p[2], p[3]] as [number, number, number, number]))
        : matchCode(list!, table as IdTable, new Set(data.all.map((p) => p[0])));
      setRes({ n: found.length, miss });
      setRound((n) => n + 1);
      if (found.length) onFound({ found, seen: found });
    } catch (e) { console.warn(e); setBad('codeNet'); }
    setBusy(false);
  };

  return (
    <aside className="mk-panel" role="dialog" aria-label={t('codeImport')}>
      <header>
        <div className="mk-tt"><b>{t('codeImport')}</b><small>{nameOf(site)}</small></div>
        <button className="ib" type="button" aria-label={t('close')} onClick={onClose}><Ic id="close" /></button>
      </header>
      {all.length > 1 && <div className="chips">{all.map((x) => (
        <button key={x.key} type="button" disabled={busy} className={'chip' + (x.key === site.key ? ' on' : '')}
          onClick={() => onSite(x.key)}>{nameOf(x)}</button>))}</div>}
      <p className="hint">{t(site.backup ? 'codeBackupHint' : site.cmd ? 'codeCmdHint' : 'codeHint').replaceAll('{site}', nameOf(site))}</p>
      {site.login && <p className="hint">{t('codeLogin').replace('{site}', nameOf(site))}</p>}
      {site.cmd && <>
        <a className="outline" href={site.url} target="_blank" rel="noopener noreferrer">{nameOf(site)} ↗</a>
        <code id="code-cmd" className="code-in">{site.cmd}</code>
        <button id="code-copy" className="outline" type="button" onClick={() => navigator.clipboard.writeText(site.cmd!).then(() => setCopied(true), () => setCopied(false))}>{t(copied ? 'codeCopied' : 'codeCopy')}</button>
      </>}
      {site.backup ? <>
        <a className="outline" href={site.url} target="_blank" rel="noopener noreferrer">{nameOf(site)} ↗</a>
        <label className="ph-file outline"><span>{t('codeFile')}</span>
          <input id="code-file" type="file" accept=".json,application/json" hidden disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) f.text().then(read, () => setBad('codeFileBad')); }} /></label>
      </> : <>
      <textarea id="code-text" className="code-in" rows={4} spellCheck={false} autoComplete="off" aria-label={t('codeImport')} placeholder={site.head + '…'}
        value={text} onChange={(e) => setText(e.target.value)} />
      <button id="code-read" className="outline" type="button" disabled={busy || !text.trim()} onClick={() => read(text)}>{t('codeRead')}</button>
      </>}
      {bad && <div className="err" role="alert">{t(bad).replace('{site}', nameOf(site))}</div>}
      {res && <p className="hint" role="status">{t('codeFound').replace('{n}', String(res.n))}{res.miss > 0 && ' ' + t(site.near ? 'codeMissNear' : 'codeMiss').replace('{n}', String(res.miss))}</p>}
      {res && res.n > 0 && <SaveBar key={round} t={t} n={picks.size} hint="codeCheck" onSave={onSave} onUndo={onUndo} />}
    </aside>
  );
}

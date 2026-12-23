// 다른 지도 사이트의 기록 코드로 획득 기록 가져오기. 지도에 먼저 보여 주고 저장을 눌러야 기록에 더함 (ShotDialog 와 같음)
import { useEffect, useState } from 'react';
import { CODE_SITES, matchCode, openCode, type CodeSite, type IdTable } from '../../lib/codeImport';
import type { App } from './MapApp';
import { Ic } from './Panel';
import { SaveBar } from './ShotDialog';

export const codeSiteOf = (game: string): CodeSite | undefined => Object.values(CODE_SITES).find((x) => x.game === game);

type Props = {
  app: App;
  site: CodeSite;
  picks: Set<number>;
  onFound: (r: { found: number[]; seen: number[] }) => void;
  onSave: () => number[];
  onUndo: (ids: number[]) => void;
  onClose: () => void;
};

export default function CodeDialog({ app, site, picks, onFound, onSave, onUndo, onClose }: Props) {
  const { t, data, nameOf } = app;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<'codeBad' | 'codeNet' | null>(null);
  const [res, setRes] = useState<{ n: number; miss: number } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);

  const read = async () => {
    if (!data) return;
    setBusy(true); setBad(null); setRes(null);
    const list = await openCode(text, site);
    if (!list) { setBusy(false); setBad('codeBad'); return; }
    try {
      const r = await fetch(`data/${site.key}.json`);
      if (!r.ok) throw new Error(String(r.status));
      const { found, miss } = matchCode(list, (await r.json()) as IdTable, new Set(data.all.map((p) => p[0])));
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
      <p className="hint">{t('codeHint').replaceAll('{site}', nameOf(site))}</p>
      <textarea id="code-text" className="code-in" rows={4} spellCheck={false} autoComplete="off" aria-label={t('codeImport')} placeholder={site.head + '…'}
        value={text} onChange={(e) => setText(e.target.value)} />
      <button id="code-read" className="outline" type="button" disabled={busy || !text.trim()} onClick={read}>{t('codeRead')}</button>
      {bad && <div className="err" role="alert">{t(bad)}</div>}
      {res && <p className="hint" role="status">{t('codeFound').replace('{n}', String(res.n))}{res.miss > 0 && ' ' + t('codeMiss').replace('{n}', String(res.miss))}</p>}
      {res && res.n > 0 && <SaveBar key={round} t={t} n={picks.size} hint="codeCheck" onSave={onSave} onUndo={onUndo} />}
    </aside>
  );
}

// 설정의 획득 기록 백업: 코드로 복사해 두거나 다른 기기에 붙여넣음. 불러오기는 합치기만 함
import { useState } from 'react';
import { decodeBackup, encodeBackup } from '../../lib/backup';
import type { App } from './MapApp';

export default function Backup({ app }: { app: App }) {
  const { t, game, progress } = app;
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  const copy = async () => {
    const text = await encodeBackup(game, progress);
    try {
      await navigator.clipboard.writeText(text);
      setMsg(t('backupCopied').replace('{n}', String(progress.size)));
    } catch {
      // 복사가 막힌 브라우저: 직접 고르게 칸에 넣어 줌
      setCode(text);
      setMsg(t('copyFailed'));
    }
  };
  const load = async () => {
    const r = await decodeBackup(code);
    if (!r) { setMsg(t('backupBad')); return; }
    if (r.game !== game) { setMsg(t('backupOther')); return; }
    const add = r.ids.filter((id) => !progress.has(id));
    if (add.length) app.addCollected(add);
    setCode('');
    setMsg(t('backupDone').replace('{n}', String(add.length)));
  };
  return <div className="backup">
    <p className="hint">{t('backupHint')}</p>
    <button type="button" className="chip" onClick={copy}>{t('backupCopy')}</button>
    <textarea rows={2} value={code} placeholder="BYEOLJI1:…" aria-label={t('backupPaste')} spellCheck={false} onChange={(e) => setCode(e.target.value)} />
    <button type="button" className="chip" disabled={!code.trim()} onClick={load}>{t('backupPaste')}</button>
    {msg && <p className="hint" role="status">{msg}</p>}
  </div>;
}

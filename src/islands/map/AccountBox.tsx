// 계정 화면 (앱 계정 화면과 같은 배치: 안내 · 로그인/회원가입 탭 · 입력 · 버튼 · 또는 · Google)
import { useEffect, useState } from 'react';
import { getMe, setNickname } from '../../lib/api';
import { errKey, logOut, resetPassword, signIn, signInGoogle, signUp, type User } from '../../lib/auth';
import type { App } from './MapApp';
import { Ic } from './Panel';
import GoogleG from '../GoogleG';

export default function AccountBox({ app }: { app: App }) {
  const { t, account } = app;
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const run = async (fn: () => Promise<unknown>) => {
    setError(''); setInfo('');
    try { await fn(); } catch (e) { const k = errKey(e); setError(k ? t(k) : ''); }
  };

  if (account.user) {
    return <>
      <div className="who"><b>{account.user.email || ''}</b><span className="msg">{account.status || t('synced')}</span></div>
      <NickRow app={app} user={account.user} />
      <button className="outline" id="acc-out" type="button" onClick={() => run(async () => { await account.flush(); await logOut(); })}>{t('signOut')}</button>
      {error && <div className="err">{error}</div>}
    </>;
  }
  const up = mode === 'signUp';
  const go = () => run(() => (up ? signUp : signIn)(email.trim(), pw));
  const tab = (m: 'signIn' | 'signUp') => () => { setMode(m); setError(''); setInfo(''); };
  return <>
    <p className="hint">{t('accountHint')}</p>
    <div className="chips" style={{ marginBottom: 12 }}>
      <button type="button" className={'chip' + (up ? '' : ' on')} onClick={tab('signIn')}>{t('signIn')}</button>
      <button type="button" className={'chip' + (up ? ' on' : '')} onClick={tab('signUp')}>{t('signUp')}</button></div>
    <label className="field"><Ic id="mail" /><input id="acc-email" type="email" autoComplete="email" placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label className="field"><Ic id="lock" /><input id="acc-pw" type="password" autoComplete={up ? 'new-password' : 'current-password'} placeholder={t('password')} value={pw}
      onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(); }} /></label>
    <button className="primary" id="acc-go" type="button" onClick={go}>{t(up ? 'signUp' : 'signIn')}</button>
    {!up && <div className="right"><button className="link" id="acc-reset" type="button" onClick={() => run(async () => { await resetPassword(email.trim()); setInfo(t('resetSent')); })}>{t('forgotPassword')}</button></div>}
    {error && <div className="err">{error}</div>}{info && <div className="msg">{info}</div>}
    <div className="or">{t('or')}</div>
    <button className="outline gbtn" id="acc-google" type="button" onClick={() => run(signInGoogle)}><GoogleG /><span>{t('google')}</span></button>
  </>;
}

// 닉네임 (사진 제보에 "OO님의 제보"로 보임). 누르면 팝업에서 바꿈. 중복이면 서버가 409
function NickRow({ app, user }: { app: App; user: User }) {
  const { t } = app;
  const [nick, setNick] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { getMe(user).then((m) => setNick(m?.nickname || ''), () => setNick(null)); }, [user]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open]);
  if (nick === null) return null;

  const save = async () => {
    const v = val.trim();
    if (v && (v.length < 2 || v.length > 16)) { setErr(t('nickBad')); return; }
    setBusy(true); setErr('');
    try {
      const r = await setNickname(user, v);
      setNick(r.nickname || '');
      setOpen(false);
    } catch (e: any) { setErr(t(e?.status === 409 ? 'nickTaken' : e?.data?.detail === 'Daily nickname limit' ? 'nickLimit' : e?.data?.detail === 'Nickname reserved' ? 'nickReserved' : 'nickBad')); }
    setBusy(false);
  };

  return <>
    <div className="nick-row">
      <div><small>{t('nickname')}</small><b>{nick || t('nickNone')}</b></div>
      <button className="nick-btn" type="button" onClick={() => { setVal(nick); setErr(''); setOpen(true); }}>{t('nickEdit')}</button>
    </div>
    {open && <div className="ph-back" onClick={() => setOpen(false)}>
      <div className="ph-dlg" role="dialog" aria-label={t('nickname')} onClick={(e) => e.stopPropagation()}>
        <header><h3>{t('nickname')}</h3>
          <button className="ib" type="button" aria-label={t('close')} onClick={() => setOpen(false)}><Ic id="close" /></button></header>
        <p className="hint">{t('nickHint')}</p>
        <input className="nick-in" autoFocus maxLength={16} value={val} onChange={(e) => { setVal(e.target.value); setErr(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
        {err && <div className="err">{err}</div>}
        <div className="ph-row ph-acts"><span style={{ marginRight: 'auto' }} />
          <button className="outline" type="button" onClick={() => setOpen(false)}>{t('cancel')}</button>
          <button className="primary" type="button" disabled={busy} onClick={save}>{t('nickSave')}</button></div>
      </div>
    </div>}
  </>;
}

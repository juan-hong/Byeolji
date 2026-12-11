// 계정 화면 (앱 계정 화면과 같은 배치: 안내 · 로그인/회원가입 탭 · 입력 · 버튼 · 또는 · Google)
import { useState } from 'react';
import { errKey, logOut, resetPassword, signIn, signInGoogle, signUp } from '../../lib/auth';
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

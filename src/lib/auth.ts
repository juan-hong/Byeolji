// Firebase 로그인 한곳 (지도·나중 마이페이지·커뮤니티 공용).
// 웹 Firebase 키는 원래 공개용 (앱 설치 파일에도 들어 있음). 권한은 서버가 토큰으로 확인
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup, signOut, type User,
} from 'firebase/auth';

export type { User };

let auth: ReturnType<typeof getAuth> | null = null;
// 브라우저에서 처음 쓸 때만 만듦 (빌드 때 서버 렌더에서 안 돌게)
const a = () => {
  if (!auth) {
    const app = initializeApp({ apiKey: 'AIzaSyAp8rs5JtHK0mQkC0gITrGY7YIPPDMwZd4', authDomain: 'genshin-overlay.firebaseapp.com', projectId: 'genshin-overlay' });
    auth = getAuth(app);
  }
  return auth;
};

// 로그인 상태 구독. 다른 페이지 위쪽 메뉴(account/nav.js)용 byeolji.signedIn 도 여기서 씀
export const watchUser = (cb: (u: User | null) => void) =>
  onAuthStateChanged(a(), (u) => {
    try { localStorage.setItem('byeolji.signedIn', u ? '1' : '0'); } catch {}
    cb(u);
  });

export const signIn = (email: string, pw: string) => signInWithEmailAndPassword(a(), email, pw);
export const signUp = (email: string, pw: string) => createUserWithEmailAndPassword(a(), email, pw);
export const resetPassword = (email: string) => sendPasswordResetEmail(a(), email);
export const signInGoogle = () => signInWithPopup(a(), new GoogleAuthProvider());
export const logOut = () => signOut(a());

// Firebase 오류 코드 -> 앱과 같은 문구 키 (err_*). 팝업 닫음은 '' (안 보여 줌)
export const errKey = (e: any) => {
  const c = e?.code || '';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/invalid-credential|wrong-password|user-not-found/.test(c)) return 'err_wrongCredentials';
  if (/invalid-email|missing-email/.test(c)) return 'err_invalidEmail';
  if (/weak-password|missing-password/.test(c)) return 'err_weakPassword';
  if (/email-already-in-use/.test(c)) return 'err_emailExists';
  if (/too-many-requests/.test(c)) return 'err_tooManyAttempts';
  if (/user-disabled/.test(c)) return 'err_userDisabled';
  if (/network/.test(c)) return 'err_network';
  return 'err_unknown';
};

// 위쪽 메뉴 '로그인' / '마이페이지' (로그인 여부는 지도·마이페이지가 남긴 byeolji.signedIn). i18n.js 뒤에 불러옴
(() => {
  const el = document.getElementById('nav-account');
  if (!el) return;
  const set = () => {
    let on = false;
    try { on = localStorage.getItem('byeolji.signedIn') === '1'; } catch {}
    const key = on ? 'nav.mypage' : 'nav.login';
    el.textContent = (window.t && window.t(key)) || (on ? '마이페이지' : '로그인');
  };
  set();
  document.addEventListener('langchange', set);
  addEventListener('storage', (e) => { if (e.key === 'byeolji.signedIn') set(); });
})();

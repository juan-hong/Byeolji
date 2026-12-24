// 사이트 번역. 문장은 src/i18n/<언어>.json 의 site (빌드 때 아래 자리에 들어감)
window.I18N = __STRINGS__;

// 적용: 고른 언어 문장으로 바꿈. 없는 문장은 한국어
(() => {
  const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es'];
  const ko = window.I18N.ko;

  // 언어별 주소(/en/ 등) 페이지는 그 언어로 고정 (Base.astro 가 넣는 meta)
  const pageLang = document.querySelector('meta[name="byeolji-lang"]')?.content;
  const pick = () => {
    if (LANGS.includes(pageLang)) return pageLang;
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
    for (const l of navigator.languages || [navigator.language || 'en']) {
      const lc = String(l).toLowerCase();
      const base = /^zh-(tw|hk|mo|hant)/.test(lc) ? 'zh-tw' : lc.split('-')[0];
      if (LANGS.includes(base)) return base;
    }
    return 'en';
  };

  window.t = (key) => (window.I18N[window.byeoljiLang] || {})[key] ?? ko[key] ?? '';

  const apply = (lang) => {
    window.byeoljiLang = lang;
    document.documentElement.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = window.t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const [attr, key] = el.dataset.i18nAttr.split(':');
      el.setAttribute(attr, window.t(key));
    });
    document.querySelectorAll('[data-only]').forEach((el) => { el.hidden = el.dataset.only !== lang; });
    const sel = document.getElementById('lang');
    if (sel) sel.value = lang;
    document.dispatchEvent(new CustomEvent('langchange'));
  };

  apply(pick());
  document.getElementById('lang')?.addEventListener('change', (e) => {
    const next = e.target.value;
    try { localStorage.setItem('lang', next); } catch {}
    // 메인·다운로드·사용법·지도 페이지면 그 언어 주소로 이동 (한국어는 루트)
    const path = location.pathname.replace(/^\/(en|ja|zh-tw|zh|pt|ru|id|es)(?=\/)/, '');
    if (['/', '/download/', '/guide/', '/import/', '/about/', '/genshin/map/', '/wuwa/map/', '/hsr/map/', '/silver/map/', '/account/'].includes(path)) {
      const to = path === '/wuwa/map/' && (next === 'ru' || next === 'id') ? 'en' : next;
      const target = (to === 'ko' ? '' : '/' + to) + path;
      if (target !== location.pathname) { location.href = target + location.hash; return; }
    }
    apply(next);
  });
})();

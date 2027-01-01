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

  const PAGES = ['/', '/download/', '/guide/', '/import/', '/about/', '/updates/', '/making/', '/genshin/', '/wuwa/', '/hsr/', '/silver/', '/genshin/map/', '/wuwa/map/', '/hsr/map/', '/silver/map/', '/account/'];
  // 첫 화면은 영어가 루트, 한국어가 /ko/. 명조는 ru·id 페이지 없음
  const hrefOf = (lang, path) => (lang === (path === '/' ? 'en' : 'ko') ? '' : '/' + (path.startsWith('/wuwa/') && (lang === 'ru' || lang === 'id') ? 'en' : lang)) + path;

  const bare = (path) => path.replace(/^\/(ko|en|ja|zh-tw|zh|pt|ru|id|es)(?=\/)/, '');
  const titles = document.querySelector('meta[name="byeolji-titles"]')?.content;

  const apply = (lang) => {
    window.byeoljiLang = lang;
    document.documentElement.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
    if (titles) document.title = JSON.parse(titles)[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = window.t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const [attr, key] = el.dataset.i18nAttr.split(':');
      el.setAttribute(attr, window.t(key));
    });
    document.querySelectorAll('[data-only]').forEach((el) => { el.hidden = el.dataset.only !== lang; });
    // 글 페이지는 언어마다 주소가 달라서, 번역해 보여 주는 루트 페이지는 링크도 맞춤
    if (!pageLang) document.querySelectorAll('a[href^="/"]').forEach((el) => {
      el.dataset.path ??= bare(el.getAttribute('href'));
      const [path, hash] = el.dataset.path.split('#');
      if (PAGES.includes(path)) el.setAttribute('href', hrefOf(lang, path) + (hash ? '#' + hash : ''));
    });
    const sel = document.getElementById('lang');
    if (sel) sel.value = lang;
    document.dispatchEvent(new CustomEvent('langchange'));
  };

  apply(pick());
  document.getElementById('lang')?.addEventListener('change', (e) => {
    const next = e.target.value;
    try { localStorage.setItem('lang', next); } catch {}
    // 메인·다운로드·사용법·지도 페이지면 그 언어 주소로 이동
    const path = bare(location.pathname);
    if (PAGES.includes(path)) {
      const target = hrefOf(next, path);
      if (target !== location.pathname) { location.href = target + location.hash; return; }
    }
    apply(next);
  });
})();

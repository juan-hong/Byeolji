(() => {
  // 문장은 src/i18n/<언어>.json 의 home
  const S = __STRINGS__;
  const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es'];
  const ko = S.ko;
  const pick = () => {
    // 언어별 주소(/en/ 등)는 그 언어로 고정 (i18n.js 와 같음)
    const page = document.querySelector('meta[name="byeolji-lang"]')?.content;
    if (LANGS.includes(page)) return page;
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
    for (const l of navigator.languages || ['en']) { const lc = String(l).toLowerCase(); const b = /^zh-(tw|hk|mo|hant)/.test(lc) ? 'zh-tw' : lc.split('-')[0]; if (LANGS.includes(b)) return b; }
    return 'en';
  };
  const apply = (lang) => {
    document.documentElement.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = (S[lang] || ko)[el.dataset.t] ?? ko[el.dataset.t]; });
    document.getElementById('lang').value = lang;
  };
  document.getElementById('lang').addEventListener('change', (e) => {
    try { localStorage.setItem('lang', e.target.value); } catch {}
    apply(e.target.value);
  });
  apply(pick());
  // 표제란 최신 버전: 예비 주소의 latest.json (릴리스 때 r2_upload.py 가 올림). 못 읽으면 숫자 칸 숨긴 채로 둠
  const ver = document.getElementById('ver-num');
  if (ver) {
    fetch('https://dl.byeolji.app/Byeolji/latest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { if (j.tag) { ver.textContent = String(j.tag); ver.hidden = false; } })
      .catch(() => {});
  }
})();

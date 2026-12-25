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
  // 예전에 /genshin/ 등을 지도로 넘기던 301 이 브라우저에 남아 있으면 새로 받아 덮어씀
  document.querySelectorAll('.game .cover').forEach(async (a) => {
    try {
      const r = await fetch(a.href, { cache: 'force-cache', redirect: 'manual' });
      if (r.type === 'opaqueredirect') await fetch(a.href, { cache: 'reload', redirect: 'manual' });
    } catch {}
  });
  // FAQ 펼침·접힘: 답 칸 높이를 Web Animations 로 밀어서 부드럽게. 움직임 줄이기 켜져 있으면 그냥 토글
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.faq details').forEach((d) => {
    const sum = d.querySelector('summary');
    const ans = d.querySelector('.ans');
    if (!sum || !ans) return;
    let anim = null;
    sum.addEventListener('click', (e) => {
      if (calm.matches) return;
      e.preventDefault();
      const opening = !d.open || d.dataset.closing === '1';
      // 닫힌 details 안은 숨김 상태라도 옛 높이가 잡힘. 열 때는 0부터
      const from = d.open ? ans.getBoundingClientRect().height : 0;
      if (anim) anim.cancel();
      d.open = true;
      d.dataset.closing = opening ? '' : '1';
      const to = opening ? ans.scrollHeight : 0;
      anim = ans.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
      anim.onfinish = () => { anim = null; if (!opening) d.open = false; d.dataset.closing = ''; };
    });
  });

  // 표제란 최신 버전: GitHub 최신 릴리스를 매번 읽어 번호·날짜·바뀐 점 제목을 지금 언어로. 막히면 예비 주소 latest.json 번호만
  const ver = document.getElementById('ver-num');
  const notes = document.getElementById('ver-notes');
  const link = document.getElementById('ver-link');
  // 릴리스 본문 <summary> 언어 이름. 본문은 언어별 <details> 묶음
  const LABEL = { en: 'English', ko: '한국어', ja: '日本語', zh: '中文 (简体)', 'zh-tw': '繁體中文', pt: 'Português', ru: 'Русский', id: 'Bahasa Indonesia', es: 'Español' };
  let rel = null;
  const heads = (body, lang) => {
    const blocks = String(body || '').split('<details>');
    const blk = blocks.find((b) => b.includes('<b>' + LABEL[lang] + '</b>')) || blocks.find((b) => b.includes('<b>English</b>'));
    if (!blk) return [];
    // 굵은 글씨로 시작하는 줄 = 묶음 제목. 바로 밑이 "- " 목록인 것만 바뀐 점 묶음.
    // 목록 없는 제목(경고 안내 등)이 나오면 바뀐 점 끝. "PC"·"공통" 같은 짧은 기기·분류 이름은 뺌
    const lines = blk.split('\n').map((l) => l.trim());
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const m = /^\*\*(.+?)\*\*/.exec(lines[i]);
      if (!m) continue;
      let k = i + 1;
      while (k < lines.length && !lines[k]) k++;
      if (!(lines[k] || '').startsWith('- ')) { if (out.length) break; continue; }
      const h = m[1].trim();
      // 한중일 글자는 2칸으로 셈
      const w = [...h.replace(/\(.*?\)/g, '').trim()].reduce((n, c) => n + (/[\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 2 : 1), 0);
      if (w >= 12) out.push(h);
    }
    return out.slice(0, 4);
  };
  const showRel = (lang) => {
    if (!rel || !ver) return;
    ver.textContent = String(rel.tag_name || '');
    const day = rel.published_at ? new Date(rel.published_at) : null;
    if (day && !isNaN(day)) {
      const sm = document.createElement('small');
      sm.textContent = day.toLocaleDateString(document.documentElement.lang || lang, { year: 'numeric', month: 'short', day: 'numeric' });
      ver.appendChild(sm);
    }
    ver.hidden = false;
    if (notes) {
      notes.replaceChildren(...heads(rel.body, lang).map((h) => { const li = document.createElement('li'); li.textContent = h; return li; }));
      notes.hidden = !notes.children.length;
    }
    if (link && /^https:\/\/github\.com\//.test(rel.html_url || '')) link.href = rel.html_url;
  };
  if (ver) {
    fetch('https://api.github.com/repos/juan-hong/Byeolji/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { rel = j; showRel(document.getElementById('lang').value); })
      .catch(() => fetch('https://dl.byeolji.app/Byeolji/latest.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((j) => { if (j.tag) { ver.textContent = String(j.tag); ver.hidden = false; } })
        .catch(() => {}));
    document.getElementById('lang').addEventListener('change', (e) => showRel(e.target.value));
  }
})();

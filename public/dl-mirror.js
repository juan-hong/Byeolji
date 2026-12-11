// GitHub 가 막힌 곳(일부 나라·회사망)용: 다운로드 버튼 밑에 예비 주소(Cloudflare R2) 링크.
// 최신 버전 목록은 dl.byeolji.app/Byeolji/latest.json (별지 저장소 tools/r2_upload.py 가 릴리스 때 올림)
(() => {
  const BASE = 'https://dl.byeolji.app';
  const targets = [['win-dl', /\.exe$/i], ['and-dl', /\.apk$/i]]
    .map(([id, re]) => [document.getElementById(id), re])
    .filter(([el]) => el);
  if (!targets.length) return;
  const label = () => (window.t && window.t('dl.mirror')) || 'GitHub가 안 열리면 예비 주소에서 받기';
  fetch(`${BASE}/Byeolji/latest.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const links = [];
      for (const [el, re] of targets) {
        const a = (rel.assets || []).find((x) => re.test(x.name));
        if (!a) continue;
        const alt = document.createElement('a');
        alt.className = 'dl-alt';
        alt.href = `${BASE}/Byeolji/${encodeURIComponent(rel.tag)}/${encodeURIComponent(a.name)}`;
        alt.rel = 'nofollow';
        el.insertAdjacentElement('afterend', alt);
        links.push(alt);
      }
      const render = () => links.forEach((l) => { l.textContent = label(); });
      render();
      document.addEventListener('langchange', render);
    })
    .catch(() => {});
})();

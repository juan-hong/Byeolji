(() => {
  // 문장은 src/i18n/<언어>.json 의 download
  const S = __STRINGS__;
  const ko = S.ko;
  const tabs = { win: ['tab-win', 'install'], and: ['tab-and', 'and-guide'] };
  function showGuide(which) {
    for (const [k, [tab, panel]] of Object.entries(tabs)) {
      document.getElementById(tab).setAttribute('aria-selected', String(k === which));
      document.getElementById(panel).hidden = k !== which;
    }
  }
  document.getElementById('tab-win').addEventListener('click', () => showGuide('win'));
  document.getElementById('tab-and').addEventListener('click', () => showGuide('and'));
  if (location.hash === '#android' || /Android/i.test(navigator.userAgent)) showGuide('and');
  // 폰으로 왔으면 폰용 앱 칸을 먼저
  if (/Android/i.test(navigator.userAgent)) document.querySelector('.platforms').prepend(document.querySelector('.platform.sub'));
  const tr = (k) => (S[window.byeoljiLang] || {})[k] ?? ko[k];
  let apk = false;
  const apply = () => {
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
    document.getElementById('and-label').textContent = tr(apk ? 'andBtn' : 'soon');
  };
  apply();
  document.addEventListener('langchange', apply);

  // 최신 릴리스에서 설치 파일(exe)·APK 찾아 버튼 연결. APK 가 아직 없으면 준비 중 그대로.
  // GitHub API 한도(IP당 시간 60번) 걸리면 예비 주소 latest.json 으로 같은 모양 만들어 씀. 받는 주소는 GitHub 릴리스 그대로
  const fromMirror = () => fetch('https://dl.byeolji.app/Byeolji/latest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((j) => ({
      tag_name: j.tag,
      assets: (j.assets || []).map((x) => ({ name: x.name, size: x.size,
        browser_download_url: `https://github.com/juan-hong/Byeolji/releases/download/${encodeURIComponent(j.tag)}/${encodeURIComponent(x.name)}` })),
    }));
  fetch('https://api.github.com/repos/juan-hong/Byeolji/releases/latest')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .catch(fromMirror)
    .then((rel) => {
      const v = String(rel.tag_name || '').replace(/^v/i, '');
      const mb = (a) => Math.round(a.size / 1048576);
      const exe = (rel.assets || []).find((a) => /\.exe$/i.test(a.name));
      if (exe) {
        document.getElementById('win-dl').href = exe.browser_download_url;
        document.getElementById('win-ver').textContent = `v${v} · ${mb(exe)}MB`;
      }
      const a = (rel.assets || []).find((x) => /\.apk$/i.test(x.name));
      if (a) {
        apk = true;
        const btn = document.getElementById('and-dl');
        btn.href = a.browser_download_url;
        btn.classList.remove('off');
        btn.removeAttribute('aria-disabled');
        document.getElementById('and-ver').textContent = `v${v} · ${mb(a)}MB`;
        apply();
      }
    })
    .catch(() => {});
})();

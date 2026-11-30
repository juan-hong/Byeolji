// 첫 화면: 실제 지도 위 투명 시트. 시트를 끌면 덮인 쪽에만 마커가 보임 (앱의 마커 켜기/끄기와 같은 느낌)
(() => {
  const plate = document.getElementById('plate');
  const film = document.getElementById('film');
  const edge = document.getElementById('edge');
  const box = document.getElementById('markers');
  if (!plate || !window.MOND) return;

  // 게임별 첫 화면: 지도 그림 + 마커(shots/<이름>.js) + 문구 키 (i18n.js)
  const GAMES = {
    genshin: {
      img: '/shots/mond.webp', data: window.MOND,
      keys: { alt: 'hero.alt', lede: 'hero.lede', fine: 'hero.fine', caption: 'hero.caption', 'map-d': 'how.map.d' },
      // 범례 기호 아이콘 [그림, 색]
      sym: { map: ['/icons/3.png', '#295A6B'], mini: ['/icons/43.png', '#6B4F29'], done: ['/icons/37.png', '#6B4B29'] },
    },
    // 명조는 컨트롤러 조작 모드 인식이 없어서 지도 설명 문장이 다름
    wuwa: {
      img: '/shots/huanglong.webp', data: window.HUANGLONG,
      keys: { alt: 'hero.wuwa.alt', lede: 'hero.wuwa.lede', fine: 'hero.wuwa.fine', caption: 'hero.wuwa.caption', 'map-d': 'how.wuwa.map.d' },
      sym: { map: ['/wuwa/map/icons/2.png', '#295E6B'], mini: ['/wuwa/map/icons/122.png', '#6B2930'], done: ['/wuwa/map/icons/7.png', '#29596B'] },
    },
  };
  const drawMarkers = (data) => {
    box.textContent = '';
    for (const [x, y, k] of data.m) {
      const kind = data.kinds[k];
      const el = document.createElement('span');
      el.className = 'mk';
      el.style.left = x + '%';
      el.style.top = y + '%';
      el.style.setProperty('--c', kind.color);
      el.innerHTML = `<img src="${kind.src || `/icons/${kind.icon}.png`}" alt="">`;
      box.appendChild(el);
    }
  };
  drawMarkers(window.MOND);

  const tabs = document.querySelectorAll('.hero-tabs [data-game]');
  const show = (id) => {
    const g = GAMES[id];
    if (!g?.data) return;
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.game === id)));
    const img = document.getElementById('hero-map');
    img.src = g.img;
    // 언어 바꿀 때도 이 키로 다시 번역 (i18n.js 가 data-i18n 을 다시 읽음)
    img.dataset.i18nAttr = 'alt:' + g.keys.alt;
    img.alt = window.t?.(g.keys.alt) || img.alt;
    for (const k of ['lede', 'fine', 'caption', 'map-d']) {
      const el = document.getElementById((k === 'map-d' ? 'how-' : 'hero-') + k);
      if (!el) continue;
      el.dataset.i18n = g.keys[k];
      el.innerHTML = window.t?.(g.keys[k]) || el.innerHTML;
    }
    drawMarkers(g.data);
    for (const [k, [src, color]] of Object.entries(g.sym)) {
      const el = document.getElementById('sym-' + k);
      if (!el) continue;
      el.style.setProperty('--c', color);
      el.querySelector('img').src = src;
    }
  };
  tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.game)));
  // 다른 게임 그림은 첫 화면 뜬 뒤 미리 받아 둠 (탭 누를 때 깜빡임 없게)
  addEventListener('load', () => { for (const g of Object.values(GAMES)) new Image().src = g.img; });

  let cut = 40;
  const set = (v) => {
    cut = Math.max(0, Math.min(100, v));
    plate.style.setProperty('--cut', cut + '%');
    edge.setAttribute('aria-valuenow', Math.round(cut));
  };
  // 처음 들어오는 움직임은 CSS(sheet-in). 손을 대면 그 자리부터 직접 조절
  const touch = () => {
    if (plate.classList.contains('touched')) return;
    const now = parseFloat(getComputedStyle(plate).getPropertyValue('--cut'));
    plate.classList.add('touched');
    if (!Number.isNaN(now)) set(now);
  };

  const toPct = (clientX) => {
    const r = plate.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * 100;
  };
  let dragging = false;
  const start = (e) => {
    dragging = true;
    touch();
    edge.classList.add('dragging');
    edge.setPointerCapture?.(e.pointerId);
    set(toPct(e.clientX));
  };
  edge.addEventListener('pointerdown', start);
  plate.addEventListener('pointerdown', (e) => { if (e.target === plate || e.target.closest('.film')) start(e); });
  window.addEventListener('pointermove', (e) => { if (dragging) set(toPct(e.clientX)); });
  window.addEventListener('pointerup', () => { dragging = false; edge.classList.remove('dragging'); });
  edge.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    touch();
    set(cut + d);
  });
})();

// 내려받기 버튼: 최신 릴리스의 설치 파일로 바로 (못 읽으면 릴리스 페이지 그대로)
(() => {
  const dl = document.getElementById('dl');
  const fine = document.getElementById('fine');
  if (!dl || !fine) return;
  fetch('https://api.github.com/repos/juan-hong/Byeolji/releases/latest')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const asset = (rel.assets || []).find((a) => /\.exe$/i.test(a.name));
      if (!asset) return;
      dl.href = asset.browser_download_url;
      const v = String(rel.tag_name || '').replace(/^v/i, '');
      const mb = Math.round(asset.size / 1048576);
      // 버전·크기 + 그 언어의 안내 문장 (언어를 바꾸면 다시)
      const render = () => { fine.textContent = `${v} · ${mb}MB · ${window.t ? window.t('hero.fine') : ''}`; };
      render();
      document.addEventListener('langchange', render);
    })
    .catch(() => {});
})();

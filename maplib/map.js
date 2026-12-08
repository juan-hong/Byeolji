// 별지 웹 지도 (모든 게임 공용, /<게임>/map/ 페이지가 불러 씀). 데이터는 별지 저장소
// games/<게임>/pipeline/build_web_map.py 가 만든 <게임>/map/data, tiles, icons, themes.
// 게임별 차이는 data/layout.json 값으로만: themes(테마 목록), attribution(지도 출처),
// maps(캔버스에 붙인 지도 한 장씩: 고른 지도 영역만 보여 주고 나머지는 가림)
// 좌표 = 앱 지도 캔버스 px. 줌 0 = 원본 1:1, -1 = 1/2 ...
// 패널은 앱 패널(category_panel.dart)과 같은 구성. 앱에서만 되는 것(단축키·미니맵·투명도·업데이트)은 뺌
(() => {
  const API = 'https://genshin-overlay-api-483165482465.us-central1.run.app';
  const S = window.BYEOLJI_STR || {};
  const LANG_NAMES = { en: 'English', ko: '한국어', ja: '日本語', zh: '简体中文', 'zh-tw': '繁體中文', pt: 'Português', ru: 'Русский', id: 'Bahasa Indonesia', es: 'Español' };
  // 주소의 게임 (/genshin/map/, /en/wuwa/map/ ...). 서버 기록·브라우저 저장도 게임마다 따로
  const GAME = (location.pathname.match(/\/(genshin|wuwa)\/map\//) || [null, 'genshin'])[1];
  // 게임별 언어 (앱 games/<게임>/game.json languages 와 같게). 명조는 게임에 ru·id 번역이 없어서 뺌
  const LANGS = Object.keys(LANG_NAMES).filter((l) => GAME !== 'wuwa' || (l !== 'ru' && l !== 'id'));
  // 원신 테마. 다른 게임은 layout.json themes 로 바꿈 (load 뒤)
  let THEMES = ['d', 'mond', 'liyue', 'inazuma', 'sumeru', 'fontaine', 'natlan', 'nodkrai', 'snezhnaya'];
  const SCALES = [[0.9, 'uiScaleS'], [1, 'uiScaleM'], [1.15, 'uiScaleL'], [1.3, 'uiScaleXL']];
  // 마커 크기 배율. 앱 kMarkerScales 와 같은 값
  const MARKER_SCALES = [[0.6, 'uiScaleS'], [0.8, 'uiScaleM'], [1, 'uiScaleL'], [1.25, 'uiScaleXL']];
  const MK = 30;

  // 원신은 예전 키 그대로 (이미 쓰던 사람 기록), 다른 게임은 byeolji.<게임>.map.
  const PREFIX = GAME === 'genshin' ? 'byeolji.map.' : `byeolji.${GAME}.map.`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch {} },
  };
  const pickLang = () => {
    // 언어별 주소(/en/genshin/map/ 등)는 그 언어로 고정
    const pageLang = document.querySelector('meta[name="byeolji-lang"]')?.content;
    if (LANGS.includes(pageLang)) return pageLang;
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
    for (const l of navigator.languages || ['en']) { const lc = String(l).toLowerCase(); const b = /^zh-(tw|hk|mo|hant)/.test(lc) ? 'zh-tw' : lc.split('-')[0]; if (LANGS.includes(b)) return b; }
    return 'en';
  };

  let lang = pickLang();
  const t = (k) => (S[lang] && S[lang][k]) ?? (S.en && S.en[k]) ?? (S.ko && S.ko[k]) ?? k;
  const nameOf = (o) => (o.names && o.names[lang]) || o.name;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (id) => `<svg><use href="#i-${id}"/></svg>`;

  const state = {
    cards: new Set(store.get('cards', [])),
    regionAuto: store.get('regionAuto', true),
    region: store.get('region', null),
    hideDone: store.get('hideDone', false),
    folded: new Set(store.get('folded', [])),
    layout: store.get('layout', 'list'),
    ui: store.get('ui', 1),
    txt: store.get('txt', 1),
    mk: store.get('mk', 1),
    theme: store.get('theme', 'd'),
    guideDone: store.get('guideDone', false),
    dismissed: new Set(store.get('dismissed', [])),
    // 즐겨찾기 카드 이름 (넣은 순서). 맨 위 모음. favAt = 마지막으로 바꾼 시각(ms), favDirty = 아직 안 올림
    favorites: store.get('favorites', []),
    favAt: store.get('favAt', 0),
    favDirty: store.get('favDirty', false),
    query: '',
    area: null,          // 지금 보고 있는 지역 (자동)
    mapKey: store.get('mapKey', null),
    view: 'main',
  };
  // 획득 기록 (point id). 로그인하면 account.js 가 서버와 합침
  const progress = new Set(store.get('progress', []));
  const saveProgress = () => store.set('progress', [...progress]);

  let data;      // {layout, cats, points}
  let byName;    // 카드 이름 -> 카드
  let allPoints = [];
  let notices = null;
  let map, markerLayer, mask;
  let MAPS = [];   // [{key, names, rect:[x,y,w,h]}]
  let cur;         // 지금 고른 지도
  const inMap = (p, m = cur) => p[2] >= m.rect[0] && p[2] < m.rect[0] + m.rect[2] && p[3] >= m.rect[1] && p[3] < m.rect[1] + m.rect[3];
  const rectBounds = (m) => L.latLngBounds([m.rect[1], m.rect[0]], [m.rect[1] + m.rect[3], m.rect[0] + m.rect[2]]);
  let visible = [];       // [{p, card, group}]
  let clusterCache = { key: null, list: [] };

  const $ = (id) => document.getElementById(id);

  async function load() {
    const [layout, cats, points] = await Promise.all(
      ['layout', 'categories', 'points'].map((f) => fetch(`data/${f}.json`).then((r) => r.json())),
    );
    data = { layout, cats, points };
    byName = new Map();
    for (const sec of cats.sections) for (const c of sec.cards) byName.set(c.name, c);
    // p[5] = 지점 종류, p[6] = 같은 종류 안 변형(노부시 무리 등, 없으면 undefined). 마커 아이콘은 앱처럼 <종류>(_<변형>).png
    for (const [label, list] of Object.entries(points)) {
      for (const p of list) { p[6] = p[5]; p[5] = +label; }
      allPoints.push(...list);
    }
    // maps 없는 예전 데이터는 캔버스 전체 한 장
    MAPS = layout.maps?.length ? layout.maps : [{ key: 'all', name: '', rect: [0, 0, layout.width, layout.height] }];
    cur = MAPS.find((m) => m.key === state.mapKey) || MAPS[0];
    // ?card=<카드 이름> (마이페이지 '지도 열기'): 그 자원을 켜고, 첫 지점이 있는 지도를 통째로 보여 줌
    const want = new URLSearchParams(location.search).get('card');
    const wc = want && byName.get(want);
    if (wc) {
      state.cards.add(want);
      store.set('cards', [...state.cards]);
      // 고정 지역이면 그 자원이 안 보일 수 있어서 자동으로
      state.regionAuto = true;
      store.set('regionAuto', true);
      const p = wc.label_ids.flatMap((l) => points[l] || []).find((x) => wc.area_id == null || x[1] === wc.area_id);
      const m = p && MAPS.find((x) => inMap([0, 0, p[2], p[3]], x));
      if (m) { cur = m; state.mapKey = m.key; }
      store.set('view', null);
    }
    if (layout.theme_opacity != null) $('panel').style.setProperty('--bg-op', layout.theme_opacity);
    if (layout.themes) {
      THEMES = layout.themes;
      if (!THEMES.includes(state.theme)) state.theme = 'd';
    }
  }

  // --- 지도 ---
  function initMap() {
    const { width: W, height: H, tile, levels } = data.layout;
    // 위도=y(아래로 증가), 경도=x. 줌 0 에서 1 = 캔버스 1px
    const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1, 0, 1, 0) });
    const bounds = L.latLngBounds([0, 0], [H, W]);
    map = L.map('map', {
      // 최대 0.5: 원본 1px 를 화면 1.4px 까지만 (더 키우면 흐려짐)
      crs, minZoom: -5, maxZoom: 0.5, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90,
      maxBounds: bounds.pad(0.25), maxBoundsViscosity: 0.6, attributionControl: true, zoomControl: false,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    map.attributionControl.setPrefix('').addAttribution(`${data.layout.attribution || 'Map © HoYoverse'} · <a href="/">Byeolji</a>`);
    // 밑그림 전용 층: 타일(200) 아래. 기본 오버레이 층(400)에 두면 선명한 타일을 덮어 버림
    map.createPane('base').style.zIndex = 150;
    L.imageOverlay('tiles/base.webp', bounds, { interactive: false, pane: 'base' }).addTo(map);
    // 바다뿐인 칸은 파일이 없음: 요청 안 하고 투명
    const have = Object.fromEntries(Object.entries(data.layout.have).map(([lv, list]) => [lv, new Set(list)]));
    const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    const Tiles = L.TileLayer.extend({
      getTileUrl: (c) => (have[-c.z]?.has(`${c.x}_${c.y}`) ? `tiles/${-c.z}/${c.x}_${c.y}.webp` : EMPTY),
    });
    new Tiles('', {
      tileSize: tile, minNativeZoom: -(levels - 1), maxNativeZoom: 0, minZoom: -5,
      // 지도 상한(0.5)보다 커야 함: Leaflet 이 줌을 반올림(0.5 -> 1)해서 타일을 고름
      maxZoom: 2, bounds, noWrap: true,
      keepBuffer: 3, errorTileUrl: EMPTY,
    }).addTo(map);
    // 고른 지도 밖 가림막: 타일(200) 위, 마커(600) 아래
    map.createPane('mask').style.zIndex = 250;
    // padding 2 = 화면 5배 크기로 그려 둠. 기본(0.1)이면 줌아웃 애니메이션 중 가림막이 같이 줄어 옆 지도가 잠깐 보임
    mask = L.polygon([], {
      renderer: L.svg({ pane: 'mask', padding: 2 }), stroke: false, fillColor: '#10171F', fillOpacity: 1, interactive: false,
    }).addTo(map);
    markerLayer = L.layerGroup().addTo(map);
    L.Control.MapPick = L.Control.extend({
      onAdd() {
        const d = L.DomUtil.create('div', 'map-pick');
        d.id = 'map-pick';
        L.DomEvent.disableClickPropagation(d);
        L.DomEvent.disableScrollPropagation(d);
        return d;
      },
    });
    new L.Control.MapPick({ position: 'topright' }).addTo(map);
    const saved = store.get('view', null);
    // 저장한 자리가 고른 지도 안이면 그대로
    const keep = saved && inMap([0, 0, saved[0], saved[1]]);
    if (keep) map.setView([saved[1], saved[0]], saved[2]);
    showMap(cur, !keep);
    map.on('zoomend moveend', () => {
      const c = map.getCenter();
      store.set('view', [Math.round(c.lng), Math.round(c.lat), map.getZoom()]);
      drawMarkers();
      updateArea();
    });
  }

  // 지도 고르기: 그 영역만 보이게 가리고 움직일 수 있는 범위·최소 줌도 그 영역으로
  function showMap(m, fit = true) {
    cur = m;
    state.mapKey = m.key;
    store.set('mapKey', m.key);
    const b = rectBounds(m);
    const far = 1e6;
    mask.setLatLngs([
      [[-far, -far], [-far, far], [far, far], [far, -far]],
      [b.getNorthWest(), b.getNorthEast(), b.getSouthEast(), b.getSouthWest()],
    ]);
    map.setMaxBounds(b.pad(0.25));
    map.setMinZoom(Math.min(map.getBoundsZoom(b), 0) - 1);
    if (fit) map.fitBounds(b);
    areaAt = null;
    renderMapPick();
    updateVisible(); updateArea();
  }

  function renderMapPick() {
    const el = $('map-pick');
    if (!el) return;
    el.hidden = MAPS.length < 2;
    el.innerHTML = `<button type="button" class="map-pick-btn" title="${esc(t('pickMap'))}"><span class="val">${esc(nameOf(cur))}</span><span class="chev">${icon('down')}</span></button>
      <div class="menu" hidden>${MAPS.map((m) => `<button type="button" data-map="${esc(m.key)}" class="${m === cur ? 'on' : ''}"><span class="ck">${icon('check')}</span>${esc(nameOf(m))}</button>`).join('')}</div>`;
  }

  // 지도 가운데 가까운 지점들의 지역 다수결 = 지금 보고 있는 지역 (앱 _updateArea)
  let areaAt = null;
  function updateArea() {
    const c = map.getCenter();
    if (areaAt && Math.hypot(c.lng - areaAt[0], c.lat - areaAt[1]) < 80) return;
    areaAt = [c.lng, c.lat];
    const near = [];
    for (const p of allPoints) {
      if (!inMap(p)) continue;
      const d = (p[2] - c.lng) ** 2 + (p[3] - c.lat) ** 2;
      if (d > 600 * 600) continue;
      near.push([d, p[1]]);
    }
    let area = null;
    if (near.length) {
      near.sort((a, b) => a[0] - b[0]);
      const votes = new Map();
      for (const [, a] of near.slice(0, 15)) votes.set(a, (votes.get(a) || 0) + 1);
      area = [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    }
    if (area === state.area) return;
    state.area = area;
    if (state.regionAuto) { renderRegion(); renderSections(); }
  }

  // 패널 목록·개수의 지역 (자동이면 지금 보는 지역). 지도 마커는 고정 지역일 때만 거름
  const panelRegion = () => (state.regionAuto ? state.area : state.region);
  const markerRegion = () => (state.regionAuto ? null : state.region);

  // --- 표시할 지점 ---
  function cardPoints(card, region) {
    const out = [];
    for (const label of card.label_ids) {
      for (const p of data.points[label] || []) {
        if (card.area_id != null && p[1] !== card.area_id) continue;
        if (region != null && p[1] !== region) continue;
        out.push(p);
      }
    }
    return out;
  }

  const markerIcon = (p) => (p[6] ? `${p[5]}_${p[6]}` : p[5]);

  function updateVisible() {
    const seen = new Set();
    visible = [];
    for (const sec of data.cats.sections) {
      for (const card of sec.cards) {
        if (!state.cards.has(card.name)) continue;
        for (const p of cardPoints(card, markerRegion())) {
          if (seen.has(p[0]) || !inMap(p)) continue;
          seen.add(p[0]);
          if (state.hideDone && progress.has(p[0])) continue;
          visible.push({ p, card, group: card.name + (p[4] ? '|u' : '') + '|' + markerIcon(p) });
        }
      }
    }
    clusterCache.key = null;
    drawMarkers();
  }

  // 같은 카드끼리 화면에서 30px 안이면 묶음. 줌 0 이상이면 하나씩
  function clusters() {
    const zoom = map.getZoom();
    const key = zoom + ':' + visible.length;
    if (clusterCache.key === key) return clusterCache.list;
    let list;
    if (zoom >= 0) {
      list = visible.map((v) => ({ items: [v], x: v.p[2], y: v.p[3] }));
    } else {
      const cell = 30 / Math.pow(2, zoom);
      const grid = new Map();
      list = [];
      for (const v of visible) {
        const gx = Math.floor(v.p[2] / cell), gy = Math.floor(v.p[3] / cell);
        let target = null;
        for (let dx = -1; dx <= 1 && !target; dx++) {
          for (let dy = -1; dy <= 1 && !target; dy++) {
            for (const c of grid.get(`${v.group}|${gx + dx}|${gy + dy}`) || []) {
              const ax = c.items[0].p[2] - v.p[2], ay = c.items[0].p[3] - v.p[3];
              if (ax * ax + ay * ay <= cell * cell) { target = c; break; }
            }
          }
        }
        if (target) target.items.push(v);
        else {
          const c = { items: [v] };
          list.push(c);
          const k = `${v.group}|${gx}|${gy}`;
          (grid.get(k) || grid.set(k, []).get(k)).push(c);
        }
      }
      for (const c of list) {
        c.x = c.items.reduce((s, v) => s + v.p[2], 0) / c.items.length;
        c.y = c.items.reduce((s, v) => s + v.p[3], 0) / c.items.length;
      }
    }
    clusterCache = { key, list };
    return list;
  }

  function drawMarkers() {
    if (!map) return;
    markerLayer.clearLayers();
    const b = map.getBounds().pad(0.15);
    for (const c of clusters()) {
      if (!b.contains([c.y, c.x])) continue;
      const first = c.items[0];
      const done = c.items.filter((v) => progress.has(v.p[0])).length;
      const single = c.items.length === 1;
      const cls = 'mk' + (single && done ? ' done' : '') + (first.p[4] ? ' under' : '');
      const n = single ? '' : `<span class="n">${done}/${c.items.length}</span>`;
      const sz = Math.round(MK * (Number(state.mk) || 1));
      const ic = L.divIcon({
        className: '', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
        html: `<div class="${cls}" style="background:${first.card.color}"><img src="icons/${markerIcon(first.p)}.png" alt="">${n}</div>`,
      });
      const m = L.marker([c.y, c.x], { icon: ic, keyboard: false, title: nameOf(first.card) });
      m.on('click', () => {
        if (single) toggle(first.p[0]);
        else map.setView([c.y, c.x], Math.min(map.getZoom() + 2, 0.5));
      });
      markerLayer.addLayer(m);
    }
  }

  function changedProgress() {
    saveProgress();
    window.ByeoljiAccount?.localChanged([...progress]);
    if (state.hideDone) updateVisible(); else drawMarkers();
    renderSections();
  }

  function toggle(id) {
    progress.has(id) ? progress.delete(id) : progress.add(id);
    toast(progress.has(id) ? t('collected') : t('uncollected'));
    changedProgress();
  }

  let toastTimer;
  function toast(text) {
    const el = $('toast');
    el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 1200);
  }

  // --- 패널: 공통 ---
  function applyLook() {
    const root = document.documentElement;
    root.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
    root.dataset.theme = state.theme;
    root.style.setProperty('--ui', state.ui);
    root.style.setProperty('--txt', state.txt);
    root.style.setProperty('--mk', state.mk);
    const panel = $('panel');
    panel.classList.toggle('big', state.txt > 1);
    // 기본 테마는 바탕 그림 없음 (앱과 같음)
    panel.classList.toggle('has-backdrop', state.theme !== 'd');
    // 절대 주소로: CSS 변수의 상대 주소는 map.css 위치(/maplib/) 기준으로 풀림
    panel.style.setProperty('--bg-img', state.theme === 'd' ? 'none' : `url("${new URL(`themes/${state.theme}.webp`, location.href).href}")`);
    // 그림 진하기 (layout.json theme_opacity = game.json app.theme_backdrop_opacity, 앱과 같음)
    if (data?.layout.theme_opacity != null) panel.style.setProperty('--bg-op', data.layout.theme_opacity);
  }

  function renderStatic() {
    applyLook();
    $('search').placeholder = t('search');
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $('btn-guide').title = t('guide');
    $('btn-guide').setAttribute('aria-label', t('guide'));
    $('btn-settings').title = t('settings');
    $('btn-account').title = t('account');
    $('close-panel').title = t('closePanel');
    $('privacy').href = API + '/privacy';
    $('hide-done').checked = state.hideDone;
    renderRegion();
    renderMapPick();
    renderSettings();
    renderDonate();
    window.ByeoljiAccount?.render(lang);
  }

  function showView(v) {
    state.view = v;
    for (const id of ['main', 'settings', 'account']) $('view-' + id).hidden = id !== v;
    $('btn-settings').classList.toggle('on', v === 'settings');
    $('btn-account').classList.toggle('on', v === 'account');
  }

  // --- 지역 바 ---
  function regionName(area) {
    if (area == null) return t('allRegions');
    const r = data.cats.regions.find((x) => x.area_id === area);
    return r ? nameOf(r) : t('allRegions');
  }

  function renderRegion() {
    const auto = state.regionAuto;
    // 자동인데 근처에 지점이 없으면(전체를 보거나 바다) 전체 목록
    const value = auto ? regionName(state.area) : regionName(state.region);
    $('region-btn').innerHTML = `<span class="ico">${icon(auto ? 'loc' : 'pin')}</span>
      <span class="lb">${esc(auto ? t('here') : t('region'))}</span><span class="val">${esc(value)}</span>
      <span class="mode">${esc(auto ? t('autoRegion') : t('fixedRegion'))}</span><span class="chev">${icon('down')}</span>`;
    const item = (v, label, on) => `<button type="button" data-region="${v}" class="${on ? 'on' : ''}"><span class="ck">${icon('check')}</span>${esc(label)}</button>`;
    $('region-menu').innerHTML = item('auto', t('autoRegion'), auto) + '<hr>' +
      item('all', t('allRegions'), !auto && state.region == null) +
      data.cats.regions.map((r) => item(r.area_id, nameOf(r), !auto && state.region === r.area_id)).join('');
  }

  function setRegion(v) {
    state.regionAuto = v === 'auto';
    state.region = v === 'auto' || v === 'all' ? null : Number(v);
    store.set('regionAuto', state.regionAuto);
    store.set('region', state.region);
    $('region-menu').hidden = true;
    // 다른 지도에 있는 지역을 고르면 그 지도로
    if (state.region != null) {
      const p = allPoints.find((x) => x[1] === state.region);
      const m = p && MAPS.find((x) => inMap(p, x));
      if (m && m !== cur) showMap(m);
    }
    renderRegion(); renderSections(); updateVisible();
  }

  // --- 사용법·공지 ---
  function renderTop() {
    const out = [];
    if (!state.guideDone) {
      out.push(`<div class="box"><h3>${esc(t('guideTitle'))}</h3><ol>
        ${[1, 2, 3, 4].map((i) => `<li>${esc(t(i === 4 && GAME === 'wuwa' ? 'guide4_wuwa' : 'guide' + i))}</li>`).join('')}</ol>
        <button type="button" class="ok" data-guide-done>${esc(t('guideDone'))}</button></div>`);
    }
    for (const n of notices?.notices || []) {
      // 버전을 정해 둔 공지(앱 전용)와 웹에서 볼 필요 없는 공지는 뺌
      if (n.min_version || n.max_version || n.apps_only || state.dismissed.has(n.id)) continue;
      const pick = (m) => (m && (m[lang] || m.en || m.ko)) || '';
      out.push(`<div class="box"><h3>${icon('mega')}${esc(pick(n.title))}</h3><p>${esc(pick(n.body))}</p>
        <button type="button" class="ib x" data-dismiss="${esc(n.id)}" title="${esc(t('dismiss'))}">${icon('close')}</button></div>`);
    }
    $('top-cards').innerHTML = out.join('');
  }

  async function loadNotices() {
    try {
      // version 을 안 보냄: 앱 실행 횟수에 안 세고 업데이트 안내도 없음
      notices = await (await fetch(API + '/v1/notices')).json();
      renderTop(); renderDonate();
    } catch (e) { console.warn('notices', e); }
  }

  function renderDonate() {
    const box = $('donate');
    const kofi = notices?.donate_url, kakao = lang === 'ko' ? notices?.kakaopay_url : null;
    if (!kofi && !kakao) { box.innerHTML = ''; return; }
    box.innerHTML = `<p>${esc(t('donateHint'))}</p>` +
      (kakao ? `<a href="${esc(kakao)}" target="_blank" rel="noopener">${esc(t('donateKakao'))}</a>` : '') +
      (kofi ? `<a href="${esc(kofi)}" target="_blank" rel="noopener">${esc(t('donateKofi'))}</a>` : '');
  }

  // --- 섹션 ---
  function renderSections() {
    if (!data) return;
    const q = state.query.trim().toLowerCase();
    const region = panelRegion();
    const html = [];
    let any = false;
    // 즐겨찾기 모음을 맨 위에 (카드는 원래 섹션에도 그대로)
    const favSec = { name: FAV_SEC, names: { [lang]: t('favorites') }, cards: state.favorites.map((n) => byName.get(n)).filter(Boolean) };
    for (const sec of favSec.cards.length ? [favSec, ...data.cats.sections] : data.cats.sections) {
      const cards = sec.cards.filter((c) => {
        if (region != null && c.count_by_area && !c.count_by_area[region]) return false;
        if (!q) return true;
        return nameOf(c).toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
      });
      if (!cards.length) continue;
      any = true;
      const on = cards.filter((c) => state.cards.has(c.name)).length;
      const closed = state.folded.has(sec.name) && !q;
      const body = state.layout === 'card'
        ? `<div class="grid">${cards.map((c) => tile(c, region)).join('')}</div>`
        : cards.map((c) => row(c, region)).join('');
      html.push(`<section class="sec${closed ? ' closed' : ''}${sec === favSec ? ' favs' : ''}" data-sec="${esc(sec.name)}">
        <div class="sec-h"><span class="nm">${esc(nameOf(sec))}</span><span class="ct${on ? ' on' : ''}">${on ? on + ' / ' : ''}${cards.length}</span><span class="chev">${icon('down')}</span></div>
        <div class="body">${body}</div></section>`);
    }
    if (!any) {
      html.push(q
        ? `<div class="empty"><b>${esc(t('noMatch').replace('{q}', state.query.trim()))}</b>${esc(t('noMatchHint'))}</div>`
        : `<div class="empty"><b>${esc(t('noCardsInRegion'))}</b><button type="button" class="link" data-region-all>${esc(t('showAllRegions'))}</button></div>`);
    }
    $('sections').innerHTML = html.join('');
    $('sel-count').textContent = t('showing').replace('{n}', state.cards.size);
  }

  function counts(card, region) {
    const pts = cardPoints(card, region);
    return [pts.filter((p) => progress.has(p[0])).length, pts.length];
  }

  const badge = (c) => `<span class="badge" style="background:${c.color}"><img src="icons/${c.icon}.png" alt="" loading="lazy"></span>`;
  const FAV_SEC = '__favorites__';
  const fav = (c) => {
    const on = state.favorites.includes(c.name);
    return `<span class="fav${on ? ' on' : ''}" data-fav="${esc(c.name)}" title="${esc(t(on ? 'favoriteRemove' : 'favoriteAdd'))}">${icon(on ? 'star' : 'star-o')}</span>`;
  };
  function toggleFav(name) {
    const i = state.favorites.indexOf(name);
    i >= 0 ? state.favorites.splice(i, 1) : state.favorites.push(name);
    state.favAt = Date.now();
    state.favDirty = true;
    saveFavorites();
    renderSections();
    window.ByeoljiAccount?.favoritesChanged();
  }
  function saveFavorites() {
    store.set('favorites', state.favorites);
    store.set('favAt', state.favAt);
    store.set('favDirty', state.favDirty);
  }
  const acts = (c) => `<span class="acts"><span data-bulk="1" data-name="${esc(c.name)}" title="${esc(t('collectAll'))}">${icon('all')}</span><span data-bulk="0" data-name="${esc(c.name)}" title="${esc(t('uncollectAll'))}">${icon('none')}</span></span>`;

  // 목록 한 줄: 아이콘 · 이름 · 개수 · 스위치, 아래 획득 막대
  function row(c, region) {
    const on = state.cards.has(c.name);
    const [done, total] = counts(c, region);
    return `<div role="button" tabindex="0" aria-pressed="${on}" class="row${on ? ' on' : ''}" data-card="${esc(c.name)}">${badge(c)}
      <span class="nm">${esc(nameOf(c))}</span>${acts(c)}<span class="ct">${done}/${total}</span>${fav(c)}
      <input type="checkbox" class="sw" tabindex="-1" ${on ? 'checked' : ''} aria-hidden="true">
      <span class="bar" style="width:${total ? (done / total) * 100 : 0}%"></span></div>`;
  }

  // 카드 (3열): 아이콘, 고르면 체크, 이름, 곳 수
  function tile(c, region) {
    const on = state.cards.has(c.name);
    const [done, total] = counts(c, region);
    const sub = done > 0 ? t('progress').replace('{done}', done).replace('{total}', total) : t('spots').replace('{n}', total);
    return `<div role="button" tabindex="0" aria-pressed="${on}" class="tile${on ? ' on' : ''}" data-card="${esc(c.name)}">${badge(c)}
      <span class="ck">${icon('check')}</span>${fav(c)}<span class="nm">${esc(nameOf(c))}</span><span class="ct">${esc(sub)}</span>${acts(c)}</div>`;
  }

  function bulk(name, collected) {
    const c = byName.get(name);
    const pts = cardPoints(c, panelRegion());
    const msg = t(collected ? 'confirmCollectAll' : 'confirmUncollectAll').replace('{name}', nameOf(c)).replace('{n}', pts.length);
    if (!confirm(msg)) return;
    for (const p of pts) collected ? progress.add(p[0]) : progress.delete(p[0]);
    changedProgress();
  }

  // --- 설정 ---
  function renderSettings() {
    const chip = (attr, v, label, on) => `<button type="button" class="chip${on ? ' on' : ''}" ${attr}="${v}">${esc(label)}</button>`;
    $('set-lang').innerHTML = LANGS.map((l) => chip('data-lang', l, LANG_NAMES[l], l === lang)).join('');
    $('set-layout').innerHTML = chip('data-layout', 'list', t('layoutList'), state.layout === 'list') + chip('data-layout', 'card', t('layoutCard'), state.layout === 'card');
    $('set-ui').innerHTML = SCALES.map(([v, k]) => chip('data-ui', v, t(k), v === state.ui)).join('');
    $('set-text').innerHTML = SCALES.map(([v, k]) => chip('data-txt', v, t(k), v === state.txt)).join('');
    const mkEl = $('set-marker');
    if (mkEl) mkEl.innerHTML = MARKER_SCALES.map(([v, k]) => chip('data-mk', v, t(k), v === state.mk)).join('');
    // 테마 버튼은 그 테마 색으로 (data-theme 이 그 버튼의 변수를 바꿈)
    $('set-theme').innerHTML = THEMES.map((id) => `<button type="button" class="theme${id === state.theme ? ' on' : ''}" data-theme="${id}" data-set-theme="${id}" style="background:var(--panel);color:var(--text)"><i style="background:var(--accent)"></i>${esc(t('theme_' + id))}</button>`).join('');
  }

  function setSetting(key, value) {
    state[key] = value;
    store.set(key, value);
    applyLook(); renderSettings();
    if (key === 'layout' || key === 'txt') renderSections();
    if (key === 'mk') drawMarkers();
  }

  // --- 이벤트 ---
  function bindPanel() {
    $('sections').addEventListener('click', (e) => {
      const b = e.target.closest('[data-bulk]');
      if (b) { e.stopPropagation(); bulk(b.dataset.name, b.dataset.bulk === '1'); return; }
      const f = e.target.closest('[data-fav]');
      if (f) { e.stopPropagation(); toggleFav(f.dataset.fav); return; }
      const card = e.target.closest('[data-card]');
      if (card) {
        const name = card.dataset.card;
        state.cards.has(name) ? state.cards.delete(name) : state.cards.add(name);
        store.set('cards', [...state.cards]);
        renderSections(); updateVisible();
        return;
      }
      if (e.target.closest('[data-region-all]')) { setRegion('all'); return; }
      const h = e.target.closest('.sec-h');
      if (h) {
        const sec = h.parentElement.dataset.sec;
        state.folded.has(sec) ? state.folded.delete(sec) : state.folded.add(sec);
        store.set('folded', [...state.folded]);
        h.parentElement.classList.toggle('closed');
      }
    });
    // 줄·카드는 div 라서 엔터·스페이스도 누름으로
    $('sections').addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-card]')) { e.preventDefault(); e.target.click(); }
    });
    $('top-cards').addEventListener('click', (e) => {
      if (e.target.closest('[data-guide-done]')) { state.guideDone = true; store.set('guideDone', true); renderTop(); return; }
      const d = e.target.closest('[data-dismiss]');
      if (d) { state.dismissed.add(d.dataset.dismiss); store.set('dismissed', [...state.dismissed]); renderTop(); }
    });
    $('search').addEventListener('input', (e) => { state.query = e.target.value; renderSections(); });
    $('region-btn').addEventListener('click', (e) => { e.stopPropagation(); $('region-menu').hidden = !$('region-menu').hidden; });
    $('region-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-region]'); if (b) setRegion(b.dataset.region); });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.region-wrap')) $('region-menu').hidden = true;
      if (!e.target.closest('.map-pick')) { const mm = document.querySelector('#map-pick .menu'); if (mm) mm.hidden = true; }
    });
    $('map-pick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-map]');
      if (b) { $('map-pick').querySelector('.menu').hidden = true; showMap(MAPS.find((m) => m.key === b.dataset.map)); return; }
      if (e.target.closest('.map-pick-btn')) { const mm = $('map-pick').querySelector('.menu'); mm.hidden = !mm.hidden; }
    });
    $('clear').addEventListener('click', () => { state.cards.clear(); store.set('cards', []); renderSections(); updateVisible(); });
    $('view-settings').addEventListener('click', (e) => {
      const el = e.target.closest('button');
      if (!el) return;
      if (el.dataset.lang) {
        lang = el.dataset.lang;
        try { localStorage.setItem('lang', lang); } catch {}
        renderStatic(); renderTop(); renderSections(); drawMarkers();
      } else if (el.dataset.layout) setSetting('layout', el.dataset.layout);
      else if (el.dataset.ui) setSetting('ui', Number(el.dataset.ui));
      else if (el.dataset.txt) setSetting('txt', Number(el.dataset.txt));
      else if (el.dataset.mk) setSetting('mk', Number(el.dataset.mk));
      else if (el.dataset.setTheme) setSetting('theme', el.dataset.setTheme);
      else if (el.id === 'show-guide') { state.guideDone = false; store.set('guideDone', false); renderTop(); showView('main'); }
    });
    $('hide-done').addEventListener('change', (e) => { state.hideDone = e.target.checked; store.set('hideDone', state.hideDone); updateVisible(); });
  }

  // 화면 전환·패널 열기는 데이터 받기 전에도 되게 (받는 데 1~2초)
  function bindViews() {
    $('btn-settings').addEventListener('click', () => showView(state.view === 'settings' ? 'main' : 'settings'));
    $('btn-account').addEventListener('click', () => showView(state.view === 'account' ? 'main' : 'account'));
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => showView('main')));
    $('open-panel').addEventListener('click', () => $('panel').classList.add('open'));
    $('close-panel').addEventListener('click', () => $('panel').classList.remove('open'));
    bindPanelResize();
  }

  // 패널 오른쪽 끝을 끌어 폭 조절 (넓은 화면만). 폭은 패널 크기 배율 적용 전 px 로 저장
  const PANEL_W = [260, 720];
  function bindPanelResize() {
    const panel = $('panel');
    const grip = document.createElement('div');
    grip.className = 'grip';
    grip.setAttribute('role', 'separator');
    grip.setAttribute('aria-orientation', 'vertical');
    panel.appendChild(grip);
    const apply = (w) => {
      w = Math.round(Math.min(PANEL_W[1], Math.max(PANEL_W[0], w)));
      document.documentElement.style.setProperty('--panel-w', w + 'px');
      if (map) map.invalidateSize({ pan: false });
      return w;
    };
    let w = store.get('panelW', null);
    if (w) w = apply(w);
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      const w0 = panel.getBoundingClientRect().width / (Number(state.ui) || 1);
      const move = (ev) => { w = apply(w0 + (ev.clientX - x0) / (Number(state.ui) || 1)); };
      const up = () => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('pointercancel', up);
        if (w) store.set('panelW', w);
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('pointercancel', up);
    });
    // 두 번 누르면 기본 폭
    grip.addEventListener('dblclick', () => {
      document.documentElement.style.removeProperty('--panel-w');
      w = null; store.set('panelW', null);
      if (map) map.invalidateSize({ pan: false });
    });
  }

  // account.js 가 서버 기록을 합친 뒤 부름
  window.ByeoljiMap = {
    progress: () => [...progress],
    setProgress(ids) {
      progress.clear(); ids.forEach((id) => progress.add(id));
      saveProgress();
      if (data) { updateVisible(); renderSections(); }
    },
    // 즐겨찾기 동기화 (account.js): 마지막에 바꾼 쪽이 이김
    favorites: () => ({ cards: [...state.favorites], at: state.favAt, dirty: state.favDirty }),
    setFavorites(cards, at) {
      state.favorites = [...cards]; state.favAt = at; state.favDirty = false;
      saveFavorites();
      if (data) renderSections();
    },
    favoritesPushed() { state.favDirty = false; saveFavorites(); },
    lang: () => lang,
    t,
  };

  applyLook(); bindViews();
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  load().then(() => {
    initMap(); bindPanel(); renderStatic(); renderTop(); updateArea(); renderSections(); updateVisible();
    loadNotices();
    // 처음 온 사람: 패널부터 (좁은 화면)
    if (!state.cards.size && innerWidth <= 720) $('panel').classList.add('open');
  });
})();

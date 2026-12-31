// Leaflet 지도. React 는 껍데기만, 지도·마커는 Leaflet 이 직접 그림 (마커 수천 개라 React 부품으로 안 만듦)
import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import { MK, inMap, markerIcon, type Card, type Data, type MapRect, type Point, type Store } from './core';
import type { Approved } from '../../lib/photos';

export type Visible = { p: Point; card: Card; group: string };
type Cluster = { items: Visible[]; x: number; y: number };

type Props = {
  data: Data | null;
  cur: MapRect | null;
  fitKey: number;            // 바뀌면 고른 지도 전체가 보이게 맞춤
  visible: Visible[];
  progress: Set<number>;
  mk: number;
  nameOf: (o: { name: string; names?: Record<string, string> }) => string;
  store: Store;
  onToggle: (id: number) => void;
  // 승인된 마커 사진 (호버). 마커 누르면 정보 창, Ctrl+클릭은 바로 획득 표시
  photos: Approved | null;
  photoHint: string;
  photoBadge: string;
  // 제보 글 번역 (제보 id -> 글). 사진에 처음 마우스 올릴 때 받음
  photoText: () => Promise<Record<string, string>>;
  onMenu: (p: Point, card: Card) => void;
  // 특수 지도 입구면 안에 있는 전리품 (획득, 전체)
  inside: (id: number) => { done: number; total: number } | null;
  // 정보 창 열린 지점 (테두리 강조)
  selected: number | null;
  onArea: (area: number | null) => void;
  onReady: (api: { invalidate: () => void; focus: (p: Point) => void; fit: (r: MapRect['rect']) => void }) => void;
  // 빠진 곳 제보 자리 고르는 중이면 지도 클릭 = 자리
  picking: boolean;
  onPick: (x: number, y: number) => void;
};

// 최대 확대. 원본 타일(0)보다 4배까지 늘려 봄
const MAX_ZOOM = 2;
const safeColor = (c: string) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#888');
const safeIcon = (x: string) => (/^[\w-]+$/.test(x) ? x : '0');
const esc = (x: string) => x.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
// 스냅샷 파일 이름·주소 형식 검사 (html 로 들어감)
const safeFile = (f: string) => /^[\w-]+\.(webp|jpg)$/.test(f);
const safeBase = (b: string) => b.startsWith('https://dl.byeolji.app/photos/');

export default function MapView(props: Props) {
  const el = useRef<HTMLElement>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const mask = useRef<Leaflet.Polygon | null>(null);
  const cache = useRef<{ key: string | null; list: Cluster[] }>({ key: null, list: [] });
  const areaAt = useRef<[number, number] | null>(null);
  const areaNow = useRef<number | null | undefined>(undefined);
  // 이벤트 안에서 최신 값 보려고
  const p = useRef(props);
  p.current = props;

  // 같은 카드끼리 화면에서 30px 안이면 묶음. 줌 0 이상이면 하나씩
  const clusters = (): Cluster[] => {
    const m = map.current!;
    const { visible } = p.current;
    const zoom = m.getZoom();
    const key = zoom + ':' + visible.length;
    if (cache.current.key === key) return cache.current.list;
    let list: Cluster[];
    if (zoom >= 0) {
      list = visible.map((v) => ({ items: [v], x: v.p[2], y: v.p[3] }));
    } else {
      const cell = 30 / Math.pow(2, zoom);
      const grid = new Map<string, Cluster[]>();
      list = [];
      for (const v of visible) {
        const gx = Math.floor(v.p[2] / cell), gy = Math.floor(v.p[3] / cell);
        let target: Cluster | null = null;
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
          const c: Cluster = { items: [v], x: 0, y: 0 };
          list.push(c);
          const k = `${v.group}|${gx}|${gy}`;
          (grid.get(k) || grid.set(k, []).get(k)!).push(c);
        }
      }
      for (const c of list) {
        c.x = c.items.reduce((s, v) => s + v.p[2], 0) / c.items.length;
        c.y = c.items.reduce((s, v) => s + v.p[3], 0) / c.items.length;
      }
    }
    cache.current = { key, list };
    return list;
  };

  const draw = () => {
    const m = map.current, Lf = L.current;
    if (!m || !Lf) return;
    const { progress, mk, nameOf, onToggle, photos, photoHint, photoBadge, photoText, onMenu, selected, inside } = p.current;
    // 다시 그려도 키보드로 고른 마커는 그대로
    const focused = (document.activeElement as HTMLElement | null)?.closest?.('.leaflet-marker-icon')?.querySelector<HTMLElement>('.mk')?.dataset.id;
    layer.current!.clearLayers();
    const b = m.getBounds().pad(0.15);
    for (const c of clusters()) {
      if (!b.contains([c.y, c.x])) continue;
      const first = c.items[0];
      const done = c.items.filter((v) => progress.has(v.p[0])).length;
      const single = c.items.length === 1;
      const ph = single && photos && safeBase(photos.base) ? (photos.points[first.p[0]] || []).filter((e) => safeFile(e.f)) : [];
      // 입구는 안쪽 전리품 수. 입구끼리 묶이면 합침. 획득으로 표시한 입구는 뺌
      const ins = c.items.flatMap((v) => (progress.has(v.p[0]) ? [] : inside(v.p[0]) ?? []));
      const room = ins.length ? { done: ins.reduce((n, v) => n + v.done, 0), total: ins.reduce((n, v) => n + v.total, 0) } : null;
      const cls = 'mk' + (single && done ? ' done' : '') + (room && room.done >= room.total ? ' all' : '') + (first.p[4] ? ' under' : '') + (ph.length ? ' mk-ph' : '') + (single && first.p[0] === selected ? ' sel' : '');
      const n = room ? `<span class="n">${room.done}/${room.total}</span>` : single ? '' : `<span class="n">${done}/${c.items.length}</span>`;
      const sz = Math.round(MK * (Number(mk) || 1));
      const ic = Lf.divIcon({
        className: '', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
        // 긁어 온 데이터가 html 로 들어가니 형식 검사
        html: `<div class="${cls}" data-id="${Number(first.p[0])}" style="background:${safeColor(first.card.color)}"><img src="icons/${safeIcon(markerIcon(first.p))}.png" alt="">${single && first.p[8] ? '<i class="once">1</i>' : ''}${n}</div>`,
      });
      // 사진 있는 마커는 겹쳐도 맨 위. 안 그러면 호버가 옆 마커에 먹힘
      const mm = Lf.marker([c.y, c.x], { icon: ic, title: nameOf(first.card), zIndexOffset: ph.length ? 1000 : 0 });
      mm.on('click', (e: Leaflet.LeafletMouseEvent) => {
        const ev = e.originalEvent;
        if (!single) m.setView([c.y, c.x], Math.min(m.getZoom() + 2, MAX_ZOOM));
        else if (ev?.ctrlKey || ev?.metaKey) onToggle(first.p[0]);
        else onMenu(first.p, first.card);
      });
      if (single) {
        mm.on('contextmenu', (e: Leaflet.LeafletMouseEvent) => { e.originalEvent?.preventDefault(); onMenu(first.p, first.card); });
        if (ph.length) {
          const n = ph.length > 1 ? ` · 1/${ph.length}` : '';
          const tip = (text: string) => `<div class="ph-tip"><img src="${esc(photos!.base + ph[0].f)}" alt="">${text ? `<p>${esc(text)}</p>` : ''}<small>${esc(nameOf(first.card))}${n} · ${esc(photoHint)}${ph[0].s === 'p' ? `<span class="ph-badge">${esc(photoBadge)}</span>` : ''}</small></div>`;
          mm.bindTooltip(tip(ph[0].t),
            { direction: 'top', offset: [0, -sz / 2], opacity: 1, className: 'ph-tt' });
          if (ph[0].t) mm.once('tooltipopen', () => photoText().then((v) => { if (typeof v[ph[0].id] === 'string') mm.setTooltipContent(tip(v[ph[0].id])); }));
        }
      }
      // Tab 으로 고르고 Enter·Space = 클릭 (Leaflet 마커는 Enter 를 클릭으로 안 바꿔 줌)
      mm.on('keydown', (e: Leaflet.LeafletKeyboardEvent) => {
        if (e.originalEvent.key !== 'Enter' && e.originalEvent.key !== ' ') return;
        e.originalEvent.preventDefault();
        mm.fire('click', { originalEvent: e.originalEvent });
      });
      layer.current!.addLayer(mm);
      if (focused === String(first.p[0])) mm.getElement()?.focus({ preventScroll: true });
    }
  };

  // 지도 가운데 가까운 지점들의 지역 다수결 = 지금 보고 있는 지역 (앱 _updateArea)
  const updateArea = () => {
    const m = map.current, { data, cur, onArea } = p.current;
    if (!m || !data || !cur) return;
    const c = m.getCenter();
    if (areaAt.current && Math.hypot(c.lng - areaAt.current[0], c.lat - areaAt.current[1]) < 80) return;
    areaAt.current = [c.lng, c.lat];
    const near: [number, number | null][] = [];
    for (const pt of data.all) {
      if (!inMap(pt, cur)) continue;
      const d = (pt[2] - c.lng) ** 2 + (pt[3] - c.lat) ** 2;
      if (d > 600 * 600) continue;
      near.push([d, pt[1]]);
    }
    let area: number | null = null;
    if (near.length) {
      near.sort((a, b) => a[0] - b[0]);
      const votes = new Map<number | null, number>();
      for (const [, a] of near.slice(0, 15)) votes.set(a, (votes.get(a) || 0) + 1);
      area = [...votes].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    }
    if (area === areaNow.current) return;
    areaNow.current = area;
    onArea(area);
  };

  const rectBounds = ([x, y, w, h]: MapRect['rect']) => L.current!.latLngBounds([y, x], [y + h, x + w]);

  // 지도 고르기: 그 영역만 보이게 가리고 움직일 수 있는 범위·최소 줌도 그 영역으로
  const showMap = (cur: MapRect, fit: boolean) => {
    const m = map.current!;
    const b = rectBounds(cur.rect);
    const far = 1e6;
    mask.current!.setLatLngs([
      [[-far, -far], [-far, far], [far, far], [far, -far]],
      [b.getNorthWest(), b.getNorthEast(), b.getSouthEast(), b.getSouthWest()],
    ]);
    m.setMaxBounds(b.pad(0.25));
    m.setMinZoom(Math.min(m.getBoundsZoom(b), 0) - 1);
    if (fit) m.fitBounds(b);
    areaAt.current = null;
  };

  // 처음: 데이터 받은 뒤 한 번
  useEffect(() => {
    const { data, cur, store } = props;
    if (!data || !cur || map.current) return;
    let dead = false;
    import('leaflet').then((mod) => {
      if (dead) return;
      const Lf = (L.current = mod.default ?? (mod as unknown as typeof Leaflet));
      const { width: W, height: H, tile, levels } = data.layout;
      // 위도=y(아래로 증가), 경도=x. 줌 0 에서 1 = 캔버스 1px
      const crs = Lf.extend({}, Lf.CRS.Simple, { transformation: new Lf.Transformation(1, 0, 1, 0) });
      const bounds = Lf.latLngBounds([0, 0], [H, W]);
      const m = (map.current = Lf.map(el.current!, {
        // 최대 MAX_ZOOM(2): 원본 1px 를 화면 4px 까지 (흐려져도 자세히 보는 게 나음)
        crs, minZoom: -5, maxZoom: MAX_ZOOM, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90,
        maxBounds: bounds.pad(0.25), maxBoundsViscosity: 0.6, attributionControl: true, zoomControl: false,
      }));
      Lf.control.zoom({ position: 'bottomright' }).addTo(m);
      m.attributionControl.setPrefix('').addAttribution(`${esc(data.layout.attribution || 'Map © HoYoverse')} · <a href="/">Byeolji</a>`);
      // 밑그림 전용 층: 타일(200) 아래. 기본 오버레이 층(400)에 두면 선명한 타일을 덮어 버림
      m.createPane('base').style.zIndex = '150';
      // 스타레일은 지도 수백 장을 붙인 캔버스라 밑그림이 뭉개져 쓸모없는데 메모리만 138MB
      if (!data.layout.groups) Lf.imageOverlay('tiles/base.webp', bounds, { interactive: false, pane: 'base' }).addTo(m);
      // 바다뿐인 칸은 파일이 없음: 요청 안 하고 투명
      const have = Object.fromEntries(Object.entries(data.layout.have).map(([lv, list]) => [lv, new Set(list)]));
      const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
      const Tiles = Lf.TileLayer.extend({
        getTileUrl: (c: Leaflet.Coords) => (have[-c.z]?.has(`${c.x}_${c.y}`) ? `tiles/${-c.z}/${c.x}_${c.y}.webp` : EMPTY),
      }) as unknown as typeof Leaflet.TileLayer;
      new Tiles('', {
        tileSize: tile, minNativeZoom: -(levels - 1), maxNativeZoom: 0, minZoom: -5,
        // 지도 상한(MAX_ZOOM)보다 커야 함: Leaflet 이 줌을 반올림해서 타일을 고름
        maxZoom: MAX_ZOOM + 1, bounds, noWrap: true,
        keepBuffer: 3, errorTileUrl: EMPTY,
      }).addTo(m);
      // 고른 지도 밖 가림막: 타일(200) 위, 마커(600) 아래
      m.createPane('mask').style.zIndex = '250';
      // padding 2 = 화면 5배 크기로 그려 둠. 기본(0.1)이면 줌아웃 애니메이션 중 가림막이 같이 줄어 옆 지도가 잠깐 보임
      mask.current = Lf.polygon([], {
        renderer: Lf.svg({ pane: 'mask', padding: 2 }), stroke: false, fillColor: '#10171F', fillOpacity: 1, interactive: false,
      }).addTo(m);
      layer.current = Lf.layerGroup().addTo(m);
      const saved = store.get<[number, number, number] | null>('view', null);
      // 저장한 자리가 고른 지도 안이면 그대로
      const keep = !!saved && inMap([0, 0, saved[0], saved[1]] as any, cur);
      if (keep) m.setView([saved![1], saved![0]], saved![2]);
      showMap(cur, !keep);
      shown.current = cur.key + ':' + p.current.fitKey;
      m.on('click', (e: Leaflet.LeafletMouseEvent) => {
        if (p.current.picking) p.current.onPick(Math.round(e.latlng.lng), Math.round(e.latlng.lat));
      });
      // 확대도 끝나면 moveend 가 옴. zoomend 까지 들으면 두 번 그림
      m.on('moveend', () => {
        const c = m.getCenter();
        p.current.store.set('view', [Math.round(c.lng), Math.round(c.lat), m.getZoom()]);
        draw();
        updateArea();
      });
      cache.current.key = null;
      draw();
      updateArea();
      props.onReady({ invalidate: () => m.invalidateSize({ pan: false }), focus: (pt) => m.setView([pt[3], pt[2]], 0),
        fit: (r) => m.fitBounds(rectBounds(r)) });
    });
    return () => { dead = true; };
  }, [props.data, props.cur]);

  // 지도 바꿈
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const { cur, fitKey } = props;
    if (!map.current || !cur) return;
    const k = cur.key + ':' + fitKey;
    if (shown.current === k) return;
    shown.current = k;
    showMap(cur, true);
    updateArea();
  }, [props.cur, props.fitKey]);

  // 보일 지점·획득·크기·언어 바뀌면 다시 그림
  useEffect(() => { cache.current.key = null; draw(); }, [props.visible]);
  useEffect(() => { draw(); }, [props.progress, props.mk, props.nameOf, props.photos, props.selected]);

  return <main id="map" ref={el}></main>;
}

// 별지 웹 지도 (모든 게임 공용). 예전 maplib/map.js + maplib/account.js 를 React 로 옮김.
// 데이터는 별지 저장소 games/<게임>/pipeline/build_web_map.py 가 만든 <게임>/map/data, tiles, icons, themes.
// 게임별 차이는 data/layout.json 값으로만: themes, attribution, maps(캔버스에 붙인 지도 한 장씩)
// 좌표 = 앱 지도 캔버스 px. 줌 0 = 원본 1:1. 패널은 앱 패널(category_panel.dart)과 같은 구성
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Game, Notices } from '../../lib/api';
import { getNotices } from '../../lib/api';
import { SNAP_DELAY, getApproved, getPending, getPhotoText, type Approved, type NewPoint, type PhotoEntry } from '../../lib/photos';
import {
  GENSHIN_THEMES, PANEL_W, NO_SAVE, cardPoints, dropParams, inMap, loadData, mapUrl, withNew, makeStore, makeT, markerIcon, nameIn, pickLang,
  type Card, type Data, type District, type Dict, type MapRect, type Point,
} from './core';
import { doorOf, lootCount, makeRooms } from './rooms';
import MapView, { type Visible } from './MapView';
import Panel from './Panel';
import NewPointDialog from './NewPointDialog';
import PhotoDialog from './PhotoDialog';
import Tour, { REPORT_STEPS, STEPS, pickMarker, type Step } from './Tour';
import CodeDialog, { codeSitesOf } from './CodeDialog';
import ShotDialog, { sitesOf } from './ShotDialog';
import PhotoAsk, { photoToAsk } from './PhotoAsk';
import VoteDialog from './VoteDialog';
import { makeRecord } from './record';
import type { Shot } from '../../lib/shotImport';
import { useEscape } from './hooks';
import { useAccount } from './useAccount';

export type Settings = {
  cards: string[]; regionAuto: boolean; region: number | null; hideDone: boolean; hideOnce: boolean; folded: string[];
  layout: 'list' | 'card'; ui: number; txt: number; mk: number; theme: string;
  // 테마 배경 그림 진하기. 1 = 원래대로, 0 = 그림 없음
  bg: number; guideDone: boolean; dismissed: string[];
  // 즐겨찾기 카드 이름 (넣은 순서). favAt = 마지막으로 바꾼 시각(ms), favDirty = 아직 안 올림
  favorites: string[]; favAt: number; favDirty: boolean; mapKey: string | null; panelW: number | null;
};
const DEFAULTS: Settings = {
  cards: [], regionAuto: true, region: null, hideDone: false, hideOnce: false, folded: [], layout: 'list', ui: 1, txt: 1, mk: 1, theme: 'd', bg: 1,
  guideDone: false, dismissed: [], favorites: [], favAt: 0, favDirty: false, mapKey: null, panelW: null,
};

// 안내 봤음 표시. 게임 4개 공용이라 게임별 store 말고 따로
// 패널이 지도를 덮는 화면 (map.css 와 같은 조건). 폰을 눕히면 넓어도 낮음
const isNarrow = () => matchMedia('(max-width: 720px), (max-height: 500px)').matches;
// 지점들을 담는 네모. 멀리 튄 몇 개 때문에 너무 넓어지지 않게 양끝 2%는 뺌
const boxOf = (pts: Point[]): MapRect['rect'] => {
  const span = (i: 2 | 3) => {
    const v = pts.map((p) => p[i]).sort((a, b) => a - b), cut = Math.floor(v.length * .02);
    const lo = v[cut], hi = v[v.length - 1 - cut], pad = Math.max((hi - lo) * .08, 200);
    return [lo - pad, hi - lo + pad * 2];
  };
  const [x, w] = span(2), [y, h] = span(3);
  return [x, y, w, h];
};
const TOUR_KEY = 'byeolji.tourDone';

type Props = { game: Game; lang: string; str: Dict; unofficialKey: string; links: Links; children?: ReactNode };
// 안쪽 페이지 주소 (언어별)
type Links = { home: string; guide: string; import: string; game: string; download: string };

export default function MapApp({ game, lang: pageLang, str, unofficialKey, links, children }: Props) {
  const store = useMemo(() => makeStore(game), [game]);
  const record = useMemo(() => makeRecord(store), [store]);
  // 서버 렌더는 기본값, 브라우저에서 저장값으로 바꿈 (하이드레이션 어긋나지 않게)
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [lang, setLang] = useState(pageLang);
  const [progress, setProgressState] = useState<Set<number>>(() => new Set());
  const [raw, setData] = useState<Data | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // 빠진 곳 제보: 자리 고르는 중 / 고른 자리
  const [picking, setPicking] = useState(false);
  const [newAt, setNewAt] = useState<{ x: number; y: number } | null>(null);
  const [cur, setCur] = useState<MapRect | null>(null);
  const [fitKey, setFitKey] = useState(0);
  const [area, setArea] = useState<number | null>(null);
  const [notices, setNotices] = useState<Notices | null>(null);
  const [themes, setThemes] = useState(GENSHIN_THEMES);
  const [toastText, setToast] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const mapApi = useRef<{ invalidate: () => void; focus: (p: Point) => void; fit: (r: MapRect['rect']) => void } | null>(null);
  const [photos, setPhotos] = useState<Approved | null>(null);
  // '지도에서 보기'로 연 검증 전 새 지점. 이 화면에서만 지도에 얹음
  const [preview, setPreview] = useState<Record<string, NewPoint>>({});
  const [ask, setAsk] = useState<PhotoEntry | null>(null);
  const [photoOf, setPhotoOf] = useState<{ p: Point; card: Card } | null>(null);
  const [votesOpen, setVotesOpen] = useState(false);
  // 캡처로 가져오기: 캡처에 보인 지점과 획득으로 저장할 지점. null 이면 닫힘
  const [shot, setShot] = useState<{ from: string; seen: Set<number>; picks: Set<number> } | null>(null);

  // 안내 (Tour.tsx). null 이면 안 떠 있음
  const [tour, setTour] = useState<{ steps: Step[]; at: number } | null>(null);

  // strings.js 가 있으면 9개 언어 다 (설정에서 언어 바꿈), 없으면 서버 렌더용으로 받은 것
  const S = (typeof window !== 'undefined' && (window as any).BYEOLJI_STR) || str;
  const t = useMemo(() => makeT(S, lang), [S, lang]);
  const nameOf = useMemo(() => nameIn(lang), [lang]);

  const set = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => {
    store.set(k, v);
    setS((o) => ({ ...o, [k]: v }));
  }, [store]);
  // 직전 값 기준으로 바꿈 (같은 틱에 두 번 눌러도 안 잃게)
  const update = useCallback(<K extends keyof Settings>(k: K, fn: (v: Settings[K]) => Settings[K]) => {
    setS((o) => { const v = fn(o[k]); store.set(k, v); return { ...o, [k]: v }; });
  }, [store]);
  const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  // 획득 기록 (point id). 진짜 값은 저장소(record)고 여기 있는 건 화면용 사본
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const readProgress = useCallback(() => {
    progressRef.current = record.ids();
    setProgressState(progressRef.current);
  }, [record]);
  const readFavorites = useCallback(() => {
    setS((o) => ({ ...o, favorites: store.get('favorites', []), favAt: store.get('favAt', 0), favDirty: store.get('favDirty', false) }));
  }, [store]);

  const toastRef = useRef<(text: string, ms?: number) => void>(() => {});
  const tRef = useRef(t);
  tRef.current = t;
  const account = useAccount(game, t, {
    record,
    reload: () => { readProgress(); readFavorites(); },
    favorites: () => ({ cards: store.get('favorites', []), at: store.get('favAt', 0), dirty: store.get('favDirty', false) }),
    setFavorites: (cards, at) => { set('favorites', [...cards]); set('favAt', at); set('favDirty', false); },
    favoritesPushed: () => set('favDirty', false),
  });

  // 저장이 막혔으면(용량 참·쿠키 차단) 창 닫을 때 사라짐. 한 번만 알림
  useEffect(() => {
    const warn = () => toastRef.current(tRef.current('noSave'), 8000);
    addEventListener(NO_SAVE, warn, { once: true });
    return () => removeEventListener(NO_SAVE, warn);
  }, []);
  useEffect(() => { if (account.failed) toastRef.current(tRef.current('syncError'), 4000); }, [account.failed]);

  // 예전 /genshin/ -> 지도 301 이 브라우저에 남아 있으면 게임 소개로 못 감. 새로 받아 덮어씀
  useEffect(() => {
    fetch(links.game, { cache: 'force-cache', redirect: 'manual' })
      .then((r) => (r.type === 'opaqueredirect' ? fetch(links.game, { cache: 'reload', redirect: 'manual' }) : null))
      .catch(() => {});
  }, []);

  // 처음: 저장값·언어 읽고 데이터·공지 받음
  useEffect(() => {
    const loaded = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) (loaded as any)[k] = store.get(k, DEFAULTS[k]);
    const l = pickLang(game, pageLang);
    setLang(l);
    readProgress();
    // 저장된 패널 폭은 허용 범위로 자름
    if (loaded.panelW != null) loaded.panelW = Math.min(PANEL_W[1], Math.max(PANEL_W[0], loaded.panelW));
    loadData().then((d) => {
      let mapKey = loaded.mapKey;
      // ?card=<카드 이름> (마이페이지 '지도 열기'): 그 자원을 켜고, 첫 지점이 있는 지도를 통째로 보여 줌
      const want = new URLSearchParams(location.search).get('card');
      const wc = want && d.byName.get(want);
      if (wc) {
        if (!loaded.cards.includes(want)) loaded.cards = [...loaded.cards, want];
        store.set('cards', loaded.cards);
        // 고정 지역이면 그 자원이 안 보일 수 있어서 자동으로
        loaded.regionAuto = true;
        store.set('regionAuto', true);
        const p = wc.label_ids.flatMap((lb) => d.points[lb] || []).find((x) => wc.area_id == null || x[1] === wc.area_id);
        const m = p && d.maps.find((x) => inMap([0, 0, p[2], p[3]] as any, x));
        if (m) { mapKey = m.key; store.set('mapKey', m.key); }
        store.set('view', null);
      }
      if (d.layout.themes) {
        setThemes(d.layout.themes);
        if (!d.layout.themes.includes(loaded.theme)) loaded.theme = 'd';
      }
      loaded.mapKey = mapKey;
      // 데이터 받는 동안 바뀐 값(서버 즐겨찾기·설정)은 살리고 여기서 정한 것만 넣음
      const themesNow = d.layout.themes;
      setS((o) => ({ ...o, cards: wc ? loaded.cards : o.cards, regionAuto: wc ? true : o.regionAuto,
        theme: themesNow && !themesNow.includes(o.theme) ? 'd' : o.theme, mapKey }));
      setCur(d.maps.find((m) => m.key === mapKey) || d.maps.find((m) => m.key === d.layout.default_map) || d.maps[0]);
      setData(d);
      // 처음 온 사람: 패널부터 (좁은 화면)
      if (!loaded.cards.length && isNarrow()) setPanelOpen(true);
      // 앱의 가져오기 버튼과 /import/ 안내 페이지가 여는 주소
      if (new URLSearchParams(location.search).has('import') && (sitesOf(game).length || codeSitesOf(game).length)) { setPanelOpen(false); openImport(new URLSearchParams(location.search).get('import')!); }
      // 앱 사용법의 '웹 지도에서 추가하기' 버튼이 여는 주소
      if (new URLSearchParams(location.search).has('new')) { setPanelOpen(false); setPicking(true); }
      dropParams('card', 'import', 'new');
      getNotices().then(setNotices).catch((e) => console.warn('notices', e));
      getApproved(game).then(setPhotos);
    }).catch((e) => { console.warn(e); setLoadFailed(true); });
    setS(loaded);
  }, []);

  // 다른 탭이 바꾼 기록·즐겨찾기를 바로 보여 줌
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === store.prefix + 'progress') readProgress();
      else if (e.key === store.prefix + 'favorites' || e.key === store.prefix + 'favDirty') readFavorites();
    };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, [store, readProgress, readFavorites]);

  // 겉모양: html 언어·테마·배율 (예전 applyLook)
  useEffect(() => {
    const root = document.documentElement;
    root.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' } as Record<string, string>)[lang] || lang;
    root.dataset.theme = s.theme;
    root.style.setProperty('--ui', String(s.ui));
    root.style.setProperty('--txt', String(s.txt));
    root.style.setProperty('--mk', String(s.mk));
    if (s.panelW) root.style.setProperty('--panel-w', s.panelW + 'px');
    else root.style.removeProperty('--panel-w');
    mapApi.current?.invalidate();
  }, [lang, s.theme, s.ui, s.txt, s.mk, s.panelW]);

  // 패널 목록·개수의 지역 (자동이면 지금 보는 지역). 지도 마커는 고정 지역일 때만 거름
  // 스타레일(지도 묶음 있음): 지역 고르기 없음. 지금 지도 = 지역이라 그 지도 자원만
  const data = useMemo(() => (raw && photos ? withNew(raw, { ...photos.new, ...preview }) : raw), [raw, photos, preview]);
  const byMap = !!data?.layout.groups;
  // 실팰: 지상 지도에서만 도시 구역을 고름. 자동은 없고 안 고르면 전체
  const districts = byMap && cur?.key === data?.layout.default_map ? data?.cats.districts : undefined;
  const district = s.regionAuto ? undefined : districts?.find((x) => x.area_id === s.region);
  const panelRegion = byMap ? (district?.area_id ?? (cur ? +cur.key : null)) : s.regionAuto ? area : s.region;
  const markerRegion = byMap ? district?.area_id ?? null : s.regionAuto ? null : s.region;

  const visible = useMemo<Visible[]>(() => {
    if (!data || !cur) return [];
    const seen = new Set<number>();
    const out: Visible[] = [];
    const on = new Set(s.cards);
    for (const sec of data.cats.sections) {
      for (const card of sec.cards) {
        if (!on.has(card.name)) continue;
        for (const p of cardPoints(data, card, markerRegion)) {
          if (seen.has(p[0]) || !inMap(p, cur)) continue;
          seen.add(p[0]);
          if (s.hideDone && progress.has(p[0])) continue;
          if (s.hideOnce && p[8]) continue;
          out.push({ p, card, group: card.name + (p[4] ? '|u' : '') + '|' + markerIcon(p) });
        }
      }
    }
    return out;
  // 획득 숨기기일 때만 획득 기록에 따라 바뀜
  }, [data, cur, s.cards, markerRegion, s.hideOnce, s.hideDone, s.hideDone ? progress : null]);

  // 가져오기 확인 중에는 캡처에 보인 지점만, 저장될 모습으로
  const shotView = useMemo<Visible[] | null>(() => {
    if (!data || !cur || !shot?.seen.size) return null;
    const out: Visible[] = [], seen = new Set<number>();
    for (const sec of data.cats.sections) for (const card of sec.cards) for (const p of cardPoints(data, card, null)) {
      if (!shot.seen.has(p[0]) || seen.has(p[0]) || !inMap(p, cur)) continue;
      seen.add(p[0]);
      out.push({ p, card, group: card.name + (p[4] ? '|u' : '') + '|' + markerIcon(p) });
    }
    return out;
  }, [data, cur, shot?.seen]);
  const shotDone = useMemo(() => (shot ? new Set([...progress, ...shot.picks]) : progress), [progress, shot]);

  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = (text: string, ms = 1200) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  };
  toastRef.current = toast;

  const changeProgress = (add: number[], remove: number[]) => {
    record.change(add, remove);
    readProgress();
    account.localChanged();
  };
  // 가져오기 창. from = 사이트 key. 원신은 캡처로 읽는 곳과 코드로 읽는 곳이 다 있음
  const openImport = (from: string) => setShot({ from, seen: new Set(), picks: new Set() });
  const byCode = codeSitesOf(game).some((x) => x.key === shot?.from) || !sitesOf(game).length;
  const importSites = [...sitesOf(game), ...codeSitesOf(game)];
  // 캡처는 여러 장을 모으고, 코드는 읽을 때마다 새로
  const shotFound = (r: Pick<Shot, 'found' | 'seen'>) => {
    setShot((o) => o && {
      from: o.from,
      seen: new Set([...(byCode ? [] : o.seen), ...r.seen]),
      picks: new Set([...(byCode ? [] : o.picks), ...r.found.filter((id) => !progressRef.current.has(id))]),
    });
    // 찾은 곳을 보여 줌. 획득한 게 없으면 캡처 가운데쯤
    const id = r.found[0] ?? r.seen[r.seen.length >> 1];
    const pt = data?.all.find((x) => x[0] === id);
    const m = pt && data!.maps.find((x) => inMap(pt, x));
    if (!pt || !m) return;
    goPoint(pt, m);
  };
  // 캡처·코드 가져오기 창 공통
  const shotSave = () => {
    const add = [...(shot?.picks ?? [])].filter((id) => !progressRef.current.has(id));
    if (add.length) changeProgress(add, []);
    return add;
  };
  const shotToggle = (id: number) => {
    // 이미 기록에 있는 건 여기서 안 건드림
    if (progressRef.current.has(id)) { toast(t('collected')); return; }
    setShot((o) => { if (!o) return o; const picks = new Set(o.picks); if (!picks.delete(id)) picks.add(id); return { ...o, picks }; });
  };
  // 지역 id -> 이름 (정보 창)
  const regionOf = (area: number) => {
    const r = [...(data?.cats.districts ?? []), ...(data?.cats.regions ?? [])].find((x) => x.area_id === area);
    return r ? nameOf(r) : '';
  };

  const toggle = (id: number) => {
    const on = !progressRef.current.has(id);
    changeProgress(on ? [id] : [], on ? [] : [id]);
    toast(on ? t('collected') : t('uncollected'));
    // 정보 창에는 투표 버튼이 이미 있음
    if (on && !photoOf) setAsk(photoToAsk({ store, account }, photos?.points[id] ?? []));
  };

  // 지도를 바꾼 다음 볼 자리. MapView 가 지도를 다 맞춘 뒤(자식 effect 가 먼저 돎)에 옮김
  const focusNext = useRef<Point | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    mapApi.current?.focus(focusNext.current);
    focusNext.current = null;
  }, [cur, fitKey]);
  const goPoint = (pt: Point, m: MapRect | undefined) => {
    if (!m || m === cur) { setTimeout(() => mapApi.current?.focus(pt), 50); return; }
    focusNext.current = pt;
    showMap(m);
  };

  const showMap = (m: MapRect) => {
    store.set('mapKey', m.key);
    setS((o) => ({ ...o, mapKey: m.key }));
    setCur(m);
    setFitKey((k) => k + 1);
  };

  const setRegion = (v: string) => {
    const auto = v === 'auto';
    const region = auto || v === 'all' ? null : Number(v);
    set('regionAuto', auto);
    set('region', region);
    if (byMap) {
      const d = districts?.find((x) => x.area_id === region);
      if (d) mapApi.current?.fit(d.rect);
      else setFitKey((k) => k + 1);
      return;
    }
    // 다른 지도에 있는 지역을 고르면 그 지도로
    if (region != null && data) {
      const p = data.all.find((x) => x[1] === region);
      const m = p && data.maps.find((x) => inMap(p, x));
      if (!m) return;
      if (m !== cur) showMap(m);
      goTo(data.all.filter((x) => x[1] === region && inMap(x, m)));
    }
  };
  // 지점들이 다 보이게 옮김. 지도가 바뀌는 중일 수 있어 조금 뒤에
  const goTo = (pts: Point[]) => {
    if (pts.length) setTimeout(() => mapApi.current?.fit(boxOf(pts)), 50);
  };

  // 검색으로 찾은 다른 지역 자원을 켜면 그 지역으로 감. 안 그러면 켜도 아무것도 안 보임
  const toggleCard = (name: string) => {
    const on = !s.cards.includes(name);
    update('cards', (c) => flip(c, name));
    if (!on || !data || !cur || panelRegion == null) return;
    const card = data.byName.get(name)!;
    if (cardPoints(data, card, panelRegion).length) return;
    const all = cardPoints(data, card, null);
    const m = all.some((p) => inMap(p, cur)) ? cur : data.maps.find((x) => all.some((p) => inMap(p, x)));
    if (!m) return;
    if (byMap) set('region', null);
    else if (!s.regionAuto) { set('regionAuto', true); set('region', null); }
    if (m !== cur) showMap(m);
    goTo(all.filter((p) => inMap(p, m)));
  };

  // 로그인이 필요한 일: 계정 화면을 열고, 로그인하면 하던 일로 돌아감
  const [loginAsk, setLoginAsk] = useState(0);
  const afterLogin = useRef<(() => void) | null>(null);
  const askLogin = (then?: () => void) => {
    const photo = photoOf, at = newAt, votes = votesOpen;
    afterLogin.current = then ?? (() => { if (isNarrow()) setPanelOpen(false); setPhotoOf(photo); setNewAt(at); setVotesOpen(votes); });
    setPicking(false); setPhotoOf(null); setNewAt(null); setVotesOpen(false);
    setPanelOpen(true);
    setLoginAsk((n) => n + 1);
    toast(t('photoLogin'), 4000);
  };
  useEffect(() => {
    if (!account.user || !afterLogin.current) return;
    const f = afterLogin.current;
    afterLogin.current = null;
    f();
  }, [account.user]);
  const beginPick = () => { setShot(null); setPicking(true); setPanelOpen(false); setPhotoOf(null); setNewAt(null); };
  useEscape(() => setPicking(false), picking);
  // 고른 자리의 지역 = 가장 가까운 지점의 지역
  const areaAt = (x: number, y: number) => {
    let best: Point | null = null, min = Infinity;
    for (const p of data?.all ?? []) {
      const d = (p[2] - x) ** 2 + (p[3] - y) ** 2;
      if (p[1] != null && d < min && cur && inMap(p, cur)) { min = d; best = p; }
    }
    return best?.[1] ?? area ?? data?.cats.regions[0]?.area_id ?? 0;
  };

  // region = 그 줄이 세는 범위. 검색에 나온 다른 지역 자원은 전 지역(null)
  const bulk = (name: string, collected: boolean, region: number | null) => {
    const c = data!.byName.get(name)!;
    const pts = cardPoints(data!, c, region);
    const msg = t(collected ? 'confirmCollectAll' : 'confirmUncollectAll').replace('{name}', nameOf(c)).replace('{n}', String(pts.length));
    if (!confirm(msg)) return;
    // 이미 그 상태인 것은 바꾼 것으로 안 침
    const list = pts.map((p) => p[0]).filter((id) => progressRef.current.has(id) !== collected);
    changeProgress(collected ? list : [], collected ? [] : list);
  };

  const toggleFav = (name: string) => {
    // 다른 탭이 바꾼 것 위에 얹음
    set('favorites', flip(store.get<string[]>('favorites', []), name));
    set('favAt', Date.now());
    set('favDirty', true);
    account.favoritesChanged();
  };

  const changeLang = (l: string) => {
    try { localStorage.setItem('lang', l); } catch {}
    // 언어별 주소는 새로고침하면 주소 언어가 이김. 그 언어 주소로 옮김
    if (pageLang !== 'ko' && l !== pageLang) { location.href = mapUrl(game, l); return; }
    setLang(l);
  };

  const startTour = (steps: Step[]) => {
    setPicking(false); setNewAt(null); setShot(null); setVotesOpen(false); setPhotoOf(null);
    // 켠 자원이 없으면 빈 지도라 비출 마커가 없음. 이 지도의 첫 자원을 켜 둠
    if (!s.cards.length && data && cur) {
      const first = data.cats.sections.flatMap((x) => x.cards).find((c) => cardPoints(data, c, null).some((p) => inMap(p, cur)));
      if (first) set('cards', [first.name]);
    }
    setTour({ steps, at: 0 });
  };
  // 첫 방문은 7단계 전부, 쓰던 사람은 제보 쪽 3단계만. 어느 게임에서든 한 번만
  const tourTried = useRef(false);
  useEffect(() => {
    if (!data || !cur || tourTried.current) return;
    tourTried.current = true;
    const q = new URLSearchParams(location.search);
    // 볼 것이 정해진 주소로 왔으면 다음에
    if (q.has('import') || q.has('card') || q.has('new') || q.has('point')) return;
    try { if (localStorage.getItem(TOUR_KEY)) return; } catch { return; }
    startTour(s.guideDone || s.cards.length || progress.size ? REPORT_STEPS : STEPS);
  }, [data, cur]);
  // 단계마다 비출 것이 보이게. 좁은 화면은 패널이 지도를 덮어서 열고 닫음
  const tourStep = tour?.steps[tour.at];
  const hasMarkers = visible.length > 0;
  useEffect(() => {
    if (!tourStep) return;
    setPanelOpen(tourStep !== 'marker' && tourStep !== 'photo');
    if (tourStep !== 'photo') { setPhotoOf(null); return; }
    const id = Number(pickMarker()?.dataset.id);
    const v = visible.find((x) => x.p[0] === id) ?? visible[0];
    if (v) setPhotoOf({ p: v.p, card: v.card });
  }, [tourStep, hasMarkers]);
  const closeTour = useCallback((upload: boolean) => {
    try { localStorage.setItem(TOUR_KEY, '1'); } catch {}
    setTour(null); setPhotoOf(null); setPanelOpen(false);
    if (upload) toast(t('tourUploadHint'), 5000);
  }, [t]);

  const app = {
    game, lang, t, nameOf, s, set, data, cur, progress, area, panelRegion, districts, notices, themes, unofficialKey,
    homeHref: links.home, guideHref: links.guide, importHref: links.import, gameHref: links.game, downloadHref: links.download,
    setRegion, showMap, bulk, addCollected: (ids: number[]) => changeProgress(ids, []), toggleFav, changeLang,
    update, flip,
    toggleCard, askLogin, loginAsk,
    clearCards: () => set('cards', []),
    panelOpen, setPanelOpen, account, invalidate: () => mapApi.current?.invalidate(),
    store, openVotes: () => setVotesOpen(true),
    toggleRecord: (id: number) => { const on = !progressRef.current.has(id); changeProgress(on ? [id] : [], on ? [] : [id]); },
    startTour: () => startTour(STEPS), touring: !!tour,
    startPick: () => (account.user ? beginPick() : askLogin(beginPick)),
  };

  // 검증 창 '지도에서 보기': 그 지점 지도로 옮기고 확대
  const showPoint = (id: number, spot?: NewPoint) => {
    const pt = (spot && raw ? withNew(raw, { [id]: spot }) : data)?.all.find((x) => x[0] === id);
    if (!pt || !data) return;
    if (spot) setPreview((o) => ({ ...o, [id]: spot }));
    const m = data.maps.find((x) => inMap(pt, x));
    // 그 자원이 꺼져 있으면 마커가 안 보임
    const card = data.cats.sections.flatMap((x) => x.cards).find((c) => c.label_ids.includes(pt[5]) && (c.area_id == null || c.area_id === pt[1]));
    if (card && !s.cards.includes(card.name)) update('cards', (c) => (c.includes(card.name) ? c : [...c, card.name]));
    if (!byMap && !s.regionAuto && s.region != null && s.region !== pt[1]) set('regionAuto', true);
    if (byMap && s.region != null && s.region !== pt[7]) set('region', null);
    setVotesOpen(false);
    // 좁은 화면은 패널이 지도를 다 덮음
    if (isNarrow()) setPanelOpen(false);
    goPoint(pt, m);
  };

  // ?point=<지점 id> (마이페이지 건의사항): 새로 제보된 지점도 있어서 제보 목록까지 받은 뒤 한 번만
  const pointTried = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  useEffect(() => {
    if (!data || !cur || !photos || !mapReady || pointTried.current) return;
    pointTried.current = true;
    const id = Number(new URLSearchParams(location.search).get('point'));
    if (!id) return;
    dropParams('point');
    if (data.all.some((x) => x[0] === id)) showPoint(id);
    // 검증 전 새 지점은 검증 목록에만 있음
    else getPending(game).then((r) => { const e = r.items.find((x) => x.p === id && x.w); if (e) showPoint(id, e.w); });
  }, [data, cur, photos, mapReady]);

  // 특수 지도(방·꿈세계 등) 입구와 묶음
  const rooms = useMemo(() => makeRooms(data?.layout.rooms, data?.points ?? {}), [data]);
  const inside = (id: number) => {
    const g = rooms.byDoor.get(id);
    const n = g && lootCount(rooms, g.maps, shotDone);
    return n?.total ? n : null;
  };
  const enterRoom = (id: number) => {
    const m = data?.maps.find((x) => x.key === String(rooms.byDoor.get(id)?.doors[id]));
    setPhotoOf(null);
    if (m) showMap(m);
  };
  const room = cur ? rooms.byMap.get(+cur.key) : undefined;
  const door = room && data ? doorOf(room, +cur!.key, data.all) : undefined;
  const roomAt = room ? room.maps.indexOf(+cur!.key) : -1;
  const roomMap = (step: number) => data?.maps.find((m) => m.key === String(room?.maps[roomAt + step]));
  const roomStep = (step: number) => { const m = roomMap(step); if (m) showMap(m); };
  const leaveRoom = () => {
    const m = door && data?.maps.find((x) => inMap(door, x));
    if (m) goPoint(door!, m);
  };
  const roomLoot = room ? lootCount(rooms, room.maps, shotDone) : null;

  // 스타레일: 같은 지역의 다른 층 (트리 순서 = 위층부터)
  const floors = cur?.area && data ? data.maps.filter((m) => m.area === cur.area) : [];
  return (
    <div id="app" className={picking ? 'picking' : undefined}>
      <Panel app={app}>{children}</Panel>
      <MapView
        data={data} cur={cur} fitKey={fitKey} visible={shotView ?? visible} progress={shotDone} mk={s.mk} nameOf={nameOf} store={store}
        onToggle={shotView ? shotToggle : toggle} onArea={setArea} onReady={(a) => { mapApi.current = a; setMapReady(true); }}
        picking={picking} onPick={(x, y) => { if (!cur || !inMap([0, 0, x, y], cur)) return; setPicking(false); if (account.user) setNewAt({ x, y }); else askLogin(() => { if (isNarrow()) setPanelOpen(false); setNewAt({ x, y }); }); }}
        photos={photos} photoHint={t('photoHoverHint')} photoBadge={t('photoBadgePending')} photoText={() => getPhotoText(game, lang)} onMenu={(pt, card) => (shotView ? shotToggle(pt[0]) : setPhotoOf({ p: pt, card }))} selected={photoOf ? photoOf.p[0] : null} inside={inside}
      />
      {photoOf && <PhotoDialog app={app} point={photoOf.p[0]} title={nameOf(photoOf.card)} once={!!photoOf.p[8]} photos={photos?.points[photoOf.p[0]] || []}
        region={regionOf(photoOf.p[7] ?? photoOf.p[1]!)} icon={markerIcon(photoOf.p)} done={progress.has(photoOf.p[0])} onToggle={() => toggle(photoOf.p[0])}
        base={photos?.base || ''} onClose={() => setPhotoOf(null)}
        room={rooms.byDoor.has(photoOf.p[0]) ? { ...(inside(photoOf.p[0]) ?? { done: 0, total: 0 }), enter: () => enterRoom(photoOf.p[0]) } : undefined}
        onChanged={() => setTimeout(() => getApproved(game, true).then(setPhotos), SNAP_DELAY)} />}
      {newAt && <NewPointDialog app={app} at={newAt} area={byMap ? +(cur?.key ?? 0) : areaAt(newAt.x, newAt.y)}
        place={byMap ? (cur ? nameOf(cur) : '') : regionOf(areaAt(newAt.x, newAt.y))}
        onClose={() => setNewAt(null)}
        onSent={() => { setNewAt(null); toast(t('photoSentNew'), 4000); setTimeout(() => getApproved(game, true).then(setPhotos), SNAP_DELAY); }} />}
      {shot && !photoOf && (byCode
        ? <CodeDialog key={shot.from} app={app} from={shot.from} sites={importSites} onSite={openImport} picks={shot.picks} onFound={shotFound} onSave={shotSave} onUndo={(ids) => changeProgress([], ids)} onClose={() => setShot(null)} />
        : <ShotDialog key={shot.from} app={app} from={shot.from} sites={importSites} onSite={openImport} picks={shot.picks} onFound={shotFound} onSave={shotSave} onUndo={(ids) => changeProgress([], ids)} onClose={() => setShot(null)} />)}
      {votesOpen && <VoteDialog app={app} onClose={() => setVotesOpen(false)} onShow={showPoint} />}
      {ask && photos && <PhotoAsk key={ask.id} app={app} e={ask} base={photos.base} onClose={() => setAsk(null)}
        onVoted={(m) => { setAsk(null); toast(m, 2500); setTimeout(() => getApproved(game, true).then(setPhotos), SNAP_DELAY); }} />}
      {picking && <div id="pick-bar" role="status"><span>{t('newPointPick')}</span><button type="button" onClick={() => setPicking(false)}>{t('cancel')}</button></div>}
      {tour && <Tour t={t} steps={tour.steps} at={tour.at} go={(at) => setTour({ ...tour, at })} onClose={closeTour} />}
      {room && roomLoot && !picking && (door || room.maps.length > 1) && (
        <div id="room-bar">
          {door && <button type="button" onClick={leaveRoom}>{t('roomLeave')}</button>}
          {roomLoot.total > 0 && <span>{t('roomLoot')} <b>{roomLoot.done}/{roomLoot.total}</b></span>}
          {room.maps.length > 1 && <>
            <button type="button" aria-label={t('roomPrev')} disabled={!roomMap(-1)} onClick={() => roomStep(-1)}>‹</button>
            <span>{roomAt + 1}/{room.maps.length}</span>
            <button type="button" aria-label={t('roomNext')} disabled={!roomMap(1)} onClick={() => roomStep(1)}>›</button>
          </>}
        </div>
      )}
      {floors.length > 1 && (
        <div id="floor-bar" role="group" aria-label={t('floor')}>
          {floors.map((m) => {
            // 방은 이름이 번호뿐이라 남은 상자 수를 붙임
            const n = rooms.byMap.has(+m.key) ? lootCount(rooms, [+m.key], shotDone) : null;
            return (
            <button key={m.key} type="button" className={m === cur ? 'on' : ''} aria-pressed={m === cur} onClick={() => showMap(m)}>
              {nameOf({ name: m.floor_names?.ko || '', names: m.floor_names })}
              {n && n.total > n.done ? <span className="left">{n.total - n.done}</span> : null}
            </button>
            );
          })}
        </div>
      )}
      {loadFailed && <div id="load-failed" role="alert"><p>{t('mapLoadError')}</p>
        <button className="primary" type="button" onClick={() => location.reload()}>{t('retry')}</button></div>}
      <button id="open-panel" className="fab only-narrow" type="button" aria-label="Byeolji" onClick={() => setPanelOpen(true)}><img src="/icon.png" alt="" /></button>
      <div id="toast" role="status" hidden={toastText == null}>{toastText}</div>
    </div>
  );
}

// Panel 이 받는 것
export type App = {
  game: Game; lang: string; t: (k: string) => string; nameOf: (o: { name: string; names?: Record<string, string> }) => string;
  s: Settings; set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  update: <K extends keyof Settings>(k: K, fn: (v: Settings[K]) => Settings[K]) => void; flip: (list: string[], x: string) => string[]; data: Data | null; cur: MapRect | null;
  progress: Set<number>; area: number | null; panelRegion: number | null; districts?: District[]; notices: Notices | null; themes: string[]; unofficialKey: string;
  homeHref: string; guideHref: string; importHref: string; gameHref: string; downloadHref: string;
  setRegion: (v: string) => void; showMap: (m: MapRect) => void; bulk: (name: string, collected: boolean, region: number | null) => void;
  addCollected: (ids: number[]) => void; toggleFav: (name: string) => void; changeLang: (l: string) => void; toggleCard: (name: string) => void; clearCards: () => void;
  panelOpen: boolean; setPanelOpen: (v: boolean) => void; account: ReturnType<typeof useAccount>;
  invalidate: () => void;
  toggleRecord: (id: number) => void; startTour: () => void; touring: boolean;
  startPick: () => void; askLogin: (then?: () => void) => void; loginAsk: number;
  store: ReturnType<typeof makeStore>; openVotes: () => void;
};

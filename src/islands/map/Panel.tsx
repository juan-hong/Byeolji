// 지도 왼쪽 패널. 마크업·클래스는 예전 HTML 그대로 (map.css 가 꾸밈)
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PRIVACY_URL } from '../../lib/api';
import AccountBox from './AccountBox';
import Achievements from './Achievements';
import type { App } from './MapApp';
import Backup from './Backup';
import { FAV_SEC, LANG_NAMES, MARKER_SCALES, PANEL_W, SCALES, cardPoints, langsOf, type Card, type MapRect, type Section } from './core';

export const Ic = ({ id }: { id: string }) => <svg><use href={`#i-${id}`} /></svg>;

type View = 'main' | 'ach' | 'settings' | 'account';

// 로그인해야 쓸 수 있는 자리의 안내와 버튼
export function LoginHint({ app }: { app: App }) {
  return <><p className="hint">{app.t('photoLogin')}</p><button className="primary" type="button" onClick={() => app.askLogin()}>{app.t('signIn')}</button></>;
}

export default function Panel({ app, children }: { app: App; children?: ReactNode }) {
  const { t, s, data } = app;
  const [view, setView] = useState<View>('main');
  const [query, setQuery] = useState('');
  const [regionOpen, setRegionOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);

  // 바깥 누르면 메뉴 닫음
  useEffect(() => {
    const close = (e: MouseEvent) => {
      const el = e.target as Element;
      if (!el.closest('.region-wrap')) setRegionOpen(false);
      if (!el.closest('.map-pick')) setPickOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  // 안내가 목록·버튼을 비추니 목록 화면으로
  useEffect(() => { if (app.touring) { setView('main'); setQuery(''); } }, [app.touring]);

  // 로그인이 필요한 버튼을 눌렀을 때 계정 화면으로
  useEffect(() => { if (app.loginAsk) setView('account'); }, [app.loginAsk]);

  const go = (v: View) => setView((cur) => (cur === v && v !== 'main' ? 'main' : v));
  const back = <button className="back" type="button" onClick={() => setView('main')}><Ic id="back" /><span>{t('back')}</span></button>;
  const look = s.theme === 'd' ? undefined : `url("${typeof location !== 'undefined' ? new URL(`themes/${s.theme}.webp`, location.href).href : ''}")`;

  return (
    <aside
      id="panel" aria-label="Byeolji" ref={panel}
      className={[app.panelOpen && 'open', s.txt > 1 && 'big', s.theme !== 'd' && 'has-backdrop'].filter(Boolean).join(' ') || undefined}
      style={{
        // 기본 테마는 바탕 그림 없음 (앱과 같음). 절대 주소로: CSS 변수의 상대 주소는 map.css 위치 기준으로 풀림
        ['--bg-img' as any]: look ?? 'none',
        // 그림 진하기 (layout.json theme_opacity = game.json app.theme_backdrop_opacity, 앱과 같음)
        // 거기에 설정의 배경 투명도를 곱함
        ['--bg-op' as any]: (data?.layout.theme_opacity ?? 0.4) * s.bg,
      }}
    >
      <div className="backdrop" aria-hidden="true"></div>
      <header className="ph">
        <a className="brand" href={app.homeHref}>Byeolji</a>
        <a id="btn-guide" className="ib" href={app.guideHref} title={t('guide')} aria-label={t('guide')}><Ic id="help" /></a>
        <a id="btn-home" className="ib" href={app.homeHref} title={t('home')} aria-label={t('home')}><Ic id="home" /></a>
        <button id="btn-settings" className={'ib' + (view === 'settings' ? ' on' : '')} type="button" title={t('settings')} onClick={() => go('settings')}><Ic id="gear" /></button>
        <button id="btn-account" className={'ib' + (view === 'account' ? ' on' : '')} type="button" title={t('account')} onClick={() => go('account')}><Ic id="user" /><i className="dot" hidden={!app.account.user}></i></button>
        <button id="close-panel" className="ib only-narrow" type="button" title={t('closePanel')} onClick={() => app.setPanelOpen(false)}><Ic id="min" /></button>
      </header>

      {!!data?.layout.achievements && (view === 'main' || view === 'ach') && <div className="tabs">
        {(['main', 'ach'] as const).map((v) => <button key={v} type="button" className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => setView(v)}>{t(v === 'main' ? 'tabMap' : 'tabAch')}</button>)}
      </div>}

      {/* 목록 */}
      <div id="view-main" className="view" hidden={view !== 'main'}>
        <div className="tools">
          <label className="search"><Ic id="search" /><input id="search" type="search" autoComplete="off" placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <MapPick app={app} open={pickOpen} setOpen={setPickOpen} />
          {(!data?.layout.groups || app.districts) && <div className="region-wrap">
            <RegionBar app={app} onClick={(e) => { e.stopPropagation(); setRegionOpen((o) => !o); }} />
            <div id="region-menu" className="menu" hidden={!regionOpen}>
              {data && <RegionMenu app={app} pick={(v) => { setRegionOpen(false); app.setRegion(v); }} />}
            </div>
          </div>}
          <div className="contrib">
            <button id="btn-new" type="button" onClick={app.startPick}><Ic id="pin" /><span>{t('newPoint')}</span></button>
            <button id="btn-photos" type="button" onClick={app.openVotes}><Ic id="cam" /><span>{t('photoVerify')}</span></button>
          </div>
          <div className="sel-bar"><span id="sel-count">{t('showing').replace('{n}', String(s.cards.length))}</span><button id="clear" className="link" type="button" onClick={app.clearCards}>{t('clearAll')}</button></div>
          <div className="divider"><i></i></div>
        </div>
        <div className="scroll">
          <TopCards app={app} />
          <div id="sections">{data && <Sections app={app} query={query} />}</div>
          <AdSlot name="map" />
          {/* 지도 소개 (검색·광고 심사용 본문, src/i18n/page_text.json) */}
          <section id="map-about" className="map-about" aria-label={t('mapAbout')} hidden={!!query}>
            {children}
            <p><a href={app.gameHref}>{t('gameGuide')}</a></p>
          </section>
        </div>
      </div>

      {view === 'ach' && <div className="view"><Achievements app={app} /></div>}

      {/* 설정 */}
      <div id="view-settings" className="view" hidden={view !== 'settings'}>
        <div className="scroll pad">
          {back}
          <h2>{t('settings')}</h2>
          <Settings app={app} />
        </div>
      </div>

      <div id="view-account" className="view" hidden={view !== 'account'}>
        <div className="scroll pad">
          {back}
          <h2>{t('account')}</h2>
          <div id="account-box"><AccountBox app={app} /></div>
          <a id="open-import" className="outline" style={{ marginTop: 28, textDecoration: "none" }} href={app.importHref + '#' + app.game}>{t('moveRecord')}</a>
        </div>
      </div>
      <Grip app={app} panel={panel} />
    </aside>
  );
}

function MapPick({ app, open, setOpen }: { app: App; open: boolean; setOpen: (f: (o: boolean) => boolean) => void }) {
  const { data, cur, t, nameOf, lang } = app;
  const maps = data?.maps ?? [];
  const [q, setQ] = useState('');
  const [planet, setPlanet] = useState(cur?.group);
  // 메뉴 열 때마다 지금 지도의 행성부터
  useEffect(() => { if (open) { setPlanet(cur?.group); setQ(''); } }, [open, cur?.group]);
  const nm = (o?: Record<string, string>) => o?.[lang] || o?.ko || '';
  const pick = (m: MapRect) => { setOpen(() => false); app.showMap(m); };
  const btn = (m: MapRect, label: ReactNode, on: boolean) => (
    <button key={m.key} type="button" data-map={m.key} className={on ? 'on' : ''} onClick={() => pick(m)}>
      <span className="ck"><Ic id="check" /></span>{label}
    </button>
  );
  const grouped = maps.some((m) => m.group);
  let menu: ReactNode;
  if (!grouped) {
    menu = maps.map((m) => btn(m, nameOf(m), m === cur));
  } else {
    const groups = data?.layout.groups ?? [];
    const query = q.trim().toLowerCase();
    // 지역 = 같은 area 첫 층. 지금 보는 지역이면 지금 층 그대로
    const areas: MapRect[] = [];
    const seen = new Set<string>();
    for (const m of maps) {
      if (m.group !== planet || seen.has(m.area!)) continue;
      seen.add(m.area!);
      areas.push(m.area === cur?.area ? cur! : m);
    }
    menu = <>
      <div className="planets">
        {groups.map((g) => (
          <button key={g.key} type="button" className={g.key === planet ? 'on' : ''} onClick={() => { setPlanet(g.key); setQ(''); }}>
            <span>{nm(g.names)}</span>
          </button>
        ))}
      </div>
      <input className="map-q" type="search" value={q} placeholder={t('searchMap')} aria-label={t('searchMap')} onChange={(e) => setQ(e.target.value)} />
      {query
        ? maps.filter((m) => nameOf(m).toLowerCase().includes(query) || nm(m.group_names).toLowerCase().includes(query))
          .slice(0, 80).map((m) => btn(m, <span className="two">{nameOf(m)}<small>{nm(m.group_names)}</small></span>, m === cur))
        : areas.map((m) => btn(m, nm(m.area_names), m.area === cur?.area))}
    </>;
  }
  const label = cur ? (grouped ? `${nm(cur.group_names)} · ${nm(cur.area_names)}` : nameOf(cur)) : '';
  return (
    <div className={'map-pick' + (grouped ? ' grouped' : '')} id="map-pick" hidden={maps.length < 2} onClick={(e) => {
      if ((e.target as Element).closest('.map-pick-btn')) setOpen((o) => !o);
    }}>
      {cur && maps.length >= 2 && <>
        <button type="button" className="map-pick-btn" title={t('pickMap')}><span className="val">{label}</span><span className="chev"><Ic id="down" /></span></button>
        <div className="menu" hidden={!open}>{menu}</div>
      </>}
    </div>
  );
}

function regionName(app: App, area: number | null) {
  if (area == null || !app.data) return app.t('allRegions');
  const r = (app.districts ?? app.data.cats.regions).find((x) => x.area_id === area);
  return r ? app.nameOf(r) : app.t('allRegions');
}

function RegionBar({ app, onClick }: { app: App; onClick: (e: React.MouseEvent) => void }) {
  const { s, t } = app;
  // 구역 고르기(실팰)에는 자동이 없음
  const auto = s.regionAuto && !app.districts;
  // 자동인데 근처에 지점이 없으면(전체를 보거나 바다) 전체 목록
  return (
    <button id="region-btn" className="region-bar" type="button" onClick={onClick}>
      {app.data && <>
        <span className="ico"><Ic id={auto ? 'loc' : 'pin'} /></span>
        <span className="lb">{auto ? t('here') : t('region')}</span><span className="val">{regionName(app, auto ? app.area : s.regionAuto ? null : s.region)}</span>
        <span className="mode">{auto ? t('autoRegion') : t('fixedRegion')}</span><span className="chev"><Ic id="down" /></span>
      </>}
    </button>
  );
}

function RegionMenu({ app, pick }: { app: App; pick: (v: string) => void }) {
  const { s, t } = app;
  const byDistrict = !!app.districts;
  const auto = s.regionAuto && !byDistrict;
  const item = (v: string, label: string, on: boolean) => (
    <button key={v} type="button" data-region={v} className={on ? 'on' : ''} onClick={() => pick(v)}><span className="ck"><Ic id="check" /></span>{label}</button>
  );
  return <>
    {!byDistrict && <>{item('auto', t('autoRegion'), auto)}<hr /></>}
    {item('all', t('allRegions'), !auto && (s.regionAuto || s.region == null))}
    {(app.districts ?? app.data!.cats.regions).map((r) => item(String(r.area_id), app.nameOf(r), !auto && s.region === r.area_id))}
  </>;
}

// 공지
function TopCards({ app }: { app: App }) {
  const { s, t, lang } = app;
  const pick = (m?: Record<string, string>) => (m && (m[lang] || m.en || m.ko)) || '';
  return (
    <div id="top-cards">
      {(app.notices?.notices || []).filter((n) => !(n.min_version || n.max_version || n.apps_only || s.dismissed.includes(n.id))).map((n) => (
        // 버전을 정해 둔 공지(앱 전용)와 웹에서 볼 필요 없는 공지는 뺌
        <div className="box" key={n.id}><h3><Ic id="mega" />{pick(n.title)}</h3><p>{pick(n.body)}</p>
          <button type="button" className="ib x" title={t('dismiss')} onClick={() => app.update('dismissed', (d) => [...d, n.id])}><Ic id="close" /></button></div>
      ))}
    </div>
  );
}

function Sections({ app, query }: { app: App; query: string }) {
  const { s, t, set, data, nameOf, lang } = app;
  const q = query.trim().toLowerCase();
  const region = app.panelRegion;
  const inRegion = (c: Card) => region == null || !c.count_by_area || !!(c.count_by_area[region] ?? c.count_by_district?.[region]);
  // 다른 지역 자원이면 가장 많은 곳 이름 (+그 밖의 곳 수)
  const elsewhere = (c: Card) => {
    const at = Object.entries(c.count_by_area ?? {}).sort((a, b) => b[1] - a[1]).map(([id]) => +id);
    const o = data!.cats.regions?.find((r) => r.area_id === at[0]) ?? data!.maps.find((m) => +m.key === at[0]);
    return o ? nameOf(o) + (at.length > 1 ? ` +${at.length - 1}` : '') : '';
  };
  const item = (c: Card, tile?: boolean) => (inRegion(c)
    ? <Item key={c.name} app={app} c={c} region={region} tile={tile} />
    : <Item key={c.name} app={app} c={c} region={null} tile={tile} place={elsewhere(c)} />);
  const out: ReactNode[] = [];
  // 즐겨찾기 모음을 맨 위에 (카드는 원래 섹션에도 그대로)
  const favSec: Section = { name: FAV_SEC, names: { [lang]: t('favorites') }, cards: s.favorites.map((n) => data!.byName.get(n)).filter(Boolean) as Card[] };
  for (const sec of favSec.cards.length ? [favSec, ...data!.cats.sections] : data!.cats.sections) {
    const cards = sec.cards.filter((c) => {
      // 찾을 때는 지역을 안 가림
      if (!q) return inRegion(c);
      return nameOf(c).toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    });
    if (!cards.length) continue;
    const on = cards.filter((c) => s.cards.includes(c.name)).length;
    const closed = s.folded.includes(sec.name) && !q;
    out.push(
      <section key={sec.name} className={'sec' + (closed ? ' closed' : '') + (sec === favSec ? ' favs' : '')} data-sec={sec.name}>
        <div className="sec-h" role="button" tabIndex={0} aria-expanded={!closed} onClick={() => app.update('folded', (f) => app.flip(f, sec.name))}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.update('folded', (f) => app.flip(f, sec.name)); } }}>
          <span className="nm">{nameOf(sec)}</span><span className={'ct' + (on ? ' on' : '')}>{on ? on + ' / ' : ''}{cards.length}</span><span className="chev"><Ic id="down" /></span>
        </div>
        <div className="body">
          {s.layout === 'card'
            ? <div className="grid">{cards.map((c) => item(c, true))}</div>
            : cards.map((c) => item(c))}
        </div>
      </section>,
    );
  }
  if (!out.length) {
    out.push(q
      ? <div className="empty" key="e"><b>{t('noMatch').replace('{q}', query.trim())}</b>{t('noMatchHint')}</div>
      : <div className="empty" key="e"><b>{t('noCardsInRegion')}</b><button type="button" className="link" onClick={() => app.setRegion('all')}>{t('showAllRegions')}</button></div>);
  }
  return <>{out}</>;
}

// 목록 한 줄(아이콘 · 이름 · 개수 · 스위치, 아래 획득 막대) 또는 카드(3열)
function Item({ app, c, region, tile, place }: { app: App; c: Card; region: number | null; tile?: boolean; place?: string }) {
  const { s, t, nameOf, progress } = app;
  const on = s.cards.includes(c.name);
  const pts = cardPoints(app.data!, c, region);
  const done = pts.filter((p) => progress.has(p[0])).length, total = pts.length;
  const favOn = s.favorites.includes(c.name);
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn(); };
  const badge = <span className="badge" style={{ background: c.color }}><img src={`icons/${c.icon}.png`} alt="" loading="lazy" /></span>;
  const favText = t(favOn ? 'favoriteRemove' : 'favoriteAdd');
  const fav = <button type="button" className={'fav' + (favOn ? ' on' : '')} title={favText} aria-label={favText} onClick={stop(() => app.toggleFav(c.name))}><Ic id={favOn ? 'star' : 'star-o'} /></button>;
  const acts = <span className="acts">
    <button type="button" title={t('collectAll')} aria-label={t('collectAll')} onClick={stop(() => app.bulk(c.name, true, region))}><Ic id="all" /></button>
    <button type="button" title={t('uncollectAll')} aria-label={t('uncollectAll')} onClick={stop(() => app.bulk(c.name, false, region))}><Ic id="none" /></button>
  </span>;
  const where = place ? <small className="at">{place}</small> : null;
  const common = {
    role: 'button', tabIndex: 0, 'aria-pressed': on, 'data-card': c.name,
    onClick: () => app.toggleCard(c.name),
    // 줄·카드는 div 라서 엔터·스페이스도 누름으로
    onKeyDown: (e: React.KeyboardEvent) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.toggleCard(c.name); } },
  };
  if (tile) {
    const sub = done > 0 ? t('progress').replace('{done}', String(done)).replace('{total}', String(total)) : t('spots').replace('{n}', String(total));
    return <div {...common} className={'tile' + (on ? ' on' : '')}>{badge}
      <span className="ck"><Ic id="check" /></span>{fav}<span className="nm">{nameOf(c)}{where}</span><span className="ct">{sub}</span>{acts}</div>;
  }
  return <div {...common} className={'row' + (on ? ' on' : '')}>{badge}
    <span className="nm">{nameOf(c)}{where}</span>{acts}<span className="ct">{done}/{total}</span>{fav}
    <input type="checkbox" className="sw" tabIndex={-1} checked={on} readOnly aria-hidden="true" />
    <span className="bar" style={{ width: `${total ? (done / total) * 100 : 0}%` }}></span></div>;
}

function Settings({ app }: { app: App }) {
  const { s, t, set, lang, game } = app;
  const chip = (key: string, on: boolean, label: string, fn: () => void) => <button key={key} type="button" className={'chip' + (on ? ' on' : '')} onClick={fn}>{label}</button>;
  const n = app.notices;
  const kofi = n?.donate_url, kakao = lang === 'ko' ? n?.kakaopay_url : null;
  return <>
    <h4>{t('language')}</h4><div className="chips" id="set-lang">{langsOf(game).map((l) => chip(l, l === lang, LANG_NAMES[l], () => app.changeLang(l)))}</div>
    <h4>{t('layout')}</h4><div className="chips" id="set-layout">
      {chip('list', s.layout === 'list', t('layoutList'), () => set('layout', 'list'))}{chip('card', s.layout === 'card', t('layoutCard'), () => set('layout', 'card'))}</div>
    <h4>{t('uiScale')}</h4><div className="chips" id="set-ui">{SCALES.map(([v, k]) => chip('u' + v, v === s.ui, t(k), () => set('ui', v)))}</div>
    <h4>{t('textScale')}</h4><div className="chips" id="set-text">{SCALES.map(([v, k]) => chip('t' + v, v === s.txt, t(k), () => set('txt', v)))}</div>
    <h4>{t('markerScale')}</h4><div className="chips" id="set-marker">{MARKER_SCALES.map(([v, k]) => chip('m' + v, v === s.mk, t(k), () => set('mk', v)))}</div>
    <h4>{t('backup')}</h4><Backup app={app} />
    <h4>{t('theme')}</h4><div className="themes" id="set-theme">
      {/* 테마 버튼은 그 테마 색으로 (data-theme 이 그 버튼의 변수를 바꿈) */}
      {app.themes.map((id) => <button key={id} type="button" className={'theme' + (id === s.theme ? ' on' : '')} data-theme={id} style={{ background: 'var(--panel)', color: 'var(--text)' }} onClick={() => set('theme', id)}><i style={{ background: 'var(--accent)' }}></i>{t('theme_' + id)}</button>)}
    </div>
    {/* 기본 테마는 배경 그림이 없어서 조절할 것도 없음 */}
    {s.theme !== 'd' && <label className="row-range"><span>{t('backdropOpacity')}</span><input id="set-bg" type="range" min={0} max={100} step={5} value={Math.round(s.bg * 100)} onChange={(e) => set('bg', Number(e.target.value) / 100)} /><b>{Math.round(s.bg * 100)}%</b></label>}
    <h4>{t('mapOptions')}</h4>
    <label className="row-switch"><span>{t('hideCollected')}</span><input id="hide-done" type="checkbox" className="sw" checked={s.hideDone} onChange={(e) => set('hideDone', e.target.checked)} /></label>
    {app.data?.hasOnce && <label className="row-switch"><span>{t('hideOnce')}</span><input id="hide-once" type="checkbox" className="sw" checked={s.hideOnce} onChange={(e) => set('hideOnce', e.target.checked)} /></label>}
    <h4>{t('about')}</h4>
    <p className="note">{t(app.unofficialKey)}</p>
    <p className="links"><button className="link" type="button" id="show-guide" onClick={app.startTour}>{t('showGuide')}</button> · <a id="privacy" href={PRIVACY_URL} target="_blank" rel="noopener">{t('privacy')}</a> · <a href={app.downloadHref}>{t('getApp')}</a></p>
    <div id="donate">{(kofi || kakao) && <>
      <p>{t('donateHint')}</p>
      {kakao && <a href={kakao} target="_blank" rel="noopener">{t('donateKakao')}</a>}
      {kofi && <a href={kofi} target="_blank" rel="noopener">{t('donateKofi')}</a>}
    </>}</div>
  </>;
}

// 광고 자리. ads.js 가 먼저 돌아도 이 자리는 안 건드리고(data-ad-late), 붙은 뒤 여기서 채움
function AdSlot({ name }: { name: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const ads = (window as any).ByeoljiAds;
    if (el.current && ads && !ads.fill(el.current)) setGone(true);
  }, []);
  return gone ? null : <div className="ad-slot" data-ad={name} data-ad-late="" ref={el} suppressHydrationWarning></div>;
}

// 패널 오른쪽 끝을 끌어 폭 조절 (넓은 화면만). 폭은 패널 크기 배율 적용 전 px 로 저장, 두 번 누르면 기본 폭
function Grip({ app, panel }: { app: App; panel: React.RefObject<HTMLElement | null> }) {
  const { s, set } = app;
  return <div className="grip" role="separator" aria-orientation="vertical"
    onPointerDown={(e) => {
      e.preventDefault();
      const grip = e.currentTarget;
      grip.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      const ui = Number(s.ui) || 1;
      const w0 = panel.current!.getBoundingClientRect().width / ui;
      let w: number | null = null;
      const move = (ev: PointerEvent) => {
        w = Math.round(Math.min(PANEL_W[1], Math.max(PANEL_W[0], w0 + (ev.clientX - x0) / ui)));
        document.documentElement.style.setProperty('--panel-w', w + 'px');
        app.invalidate();
      };
      const up = () => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('pointercancel', up);
        if (w) set('panelW', w);
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('pointercancel', up);
    }}
    onDoubleClick={() => set('panelW', null)}
  ></div>;
}

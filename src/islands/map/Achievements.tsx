// 업적 탭 (layout.json achievements 있는 게임만). 체크는 마커와 같은 획득 기록에 들어감
// 목록은 build_achievements.py 가 만든 data/ach/<언어>.json. 탭을 처음 열 때 받음
import { useEffect, useMemo, useState } from 'react';
import type { App } from './MapApp';
import { Ic } from './Panel';

// [기록 id, 이름, 설명, 숨김]
type Item = [number, string, string, 0 | 1];
type Cat = { name: string; groups: { id: number; name: string; items: Item[] }[] };

export default function Achievements({ app }: { app: App }) {
  const { t, lang, progress, store } = app;
  const [list, setList] = useState<Cat[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [cat, setCat] = useState(0);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number[]>(() => store.get('achOpen', []));
  const [hideDone, setHideDone] = useState<boolean>(() => store.get('achHideDone', false));

  useEffect(() => {
    let dead = false;
    setFailed(false);
    fetch(`data/ach/${lang}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => { if (!dead) setList(d); })
      .catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; };
  }, [lang, tries]);

  const count = (items: Item[]) => items.reduce((n, a) => n + +progress.has(a[0]), 0);
  const all = useMemo(() => (list ?? []).flatMap((c) => c.groups.flatMap((g) => g.items)), [list]);
  if (failed) return <div className="empty"><b>{t('mapLoadError')}</b><button className="link" type="button" onClick={() => setTries(tries + 1)}>{t('retry')}</button></div>;
  if (!list) return null;

  const q = query.trim().toLowerCase();
  const done = count(all);
  // 찾을 때는 분류 상관없이 전부에서
  const groups = (q ? list.flatMap((c) => c.groups) : list[cat].groups)
    .map((g) => ({ ...g, shown: g.items.filter((a) => !(hideDone && progress.has(a[0])) && (!q || a[1].toLowerCase().includes(q) || a[2].toLowerCase().includes(q))) }))
    .filter((g) => g.shown.length);
  const fold = (id: number) => setOpen((o) => { const v = app.flip(o.map(String), String(id)).map(Number); store.set('achOpen', v); return v; });
  return <>
    <div className="tools">
      <label className="search"><Ic id="search" /><input type="search" autoComplete="off" placeholder={t('achSearch')} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <div className="ach-sum"><b>{done} / {all.length}</b><i><span style={{ width: `${(done / all.length) * 100}%` }}></span></i></div>
      <div className="chips">{list.map((c, i) => (
        <button key={c.name} type="button" className={'chip' + (i === cat && !q ? ' on' : '')} onClick={() => { setCat(i); setQuery(''); }}>{c.name}</button>))}</div>
      <label className="row-switch"><span>{t('achHideDone')}</span><input type="checkbox" className="sw" checked={hideDone} onChange={(e) => { setHideDone(e.target.checked); store.set('achHideDone', e.target.checked); }} /></label>
    </div>
    <div className="scroll">
      {groups.map((g) => {
        const on = !!q || open.includes(g.id);
        const n = count(g.items);
        return (
          <section key={g.id} className={'sec' + (on ? '' : ' closed')}>
            <button type="button" className="sec-h" aria-expanded={on} onClick={() => { if (!q) fold(g.id); }}>
              <span className="nm">{g.name}</span><span className={'ct' + (n ? ' on' : '')}>{n} / {g.items.length}</span><span className="chev"><Ic id="down" /></span>
            </button>
            {on && <div className="body">{g.shown.map(([id, name, desc, hidden]) => (
              <label key={id} className={'ach' + (progress.has(id) ? ' done' : '')}>
                <input type="checkbox" checked={progress.has(id)} onChange={() => app.toggleRecord(id)} />
                <span><b>{name}{!!hidden && <em>{t('achHidden')}</em>}</b><small>{desc}</small></span>
              </label>))}</div>}
          </section>);
      })}
      {!groups.length && <div className="empty"><b>{t('achNone')}</b></div>}
    </div>
  </>;
}

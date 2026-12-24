// 처음 온 사람용 안내: 실제 버튼을 하나씩 비추고 설명. 화면 준비(패널 열기 등)는 MapApp 이 함
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type Step = 'map' | 'list' | 'marker' | 'photo' | 'new' | 'vote' | 'sync';
export const STEPS: Step[] = ['map', 'list', 'marker', 'photo', 'new', 'vote', 'sync'];
// 쓰던 사람한테는 제보 쪽만
export const REPORT_STEPS: Step[] = ['photo', 'new', 'vote'];
// 문구 번호 (tour<n>). 순서와 상관없음
const NO: Record<Step, number> = { list: 1, marker: 2, photo: 3, new: 4, vote: 5, map: 6, sync: 7 };
const PAD = 6, GAP = 12;

/** 패널에 안 가린 마커 중 지도 가운데와 가장 가까운 것 */
export function pickMarker(): HTMLElement | null {
  const box = document.querySelector('.leaflet-container')?.getBoundingClientRect();
  if (!box) return null;
  const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  let best: HTMLElement | null = null, bd = Infinity;
  for (const el of document.querySelectorAll<HTMLElement>('.leaflet-container .mk')) {
    const r = el.getBoundingClientRect();
    if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) continue;
    const d = Math.hypot(r.left - cx, r.top - cy);
    if (d < bd) { bd = d; best = el; }
  }
  return best;
}
const FIND: Record<Step, () => Element | null> = {
  // 지도가 하나뿐인 게임이면 지역 고르기
  map: () => document.querySelector('#map-pick:not([hidden]) .map-pick-btn') ?? document.querySelector('.region-wrap'),
  list: () => document.querySelector('#sections [data-card]'),
  marker: pickMarker,
  photo: () => document.querySelector('.mk-panel'),
  new: () => document.querySelector('#btn-new'),
  vote: () => document.querySelector('#btn-photos'),
  sync: () => document.querySelector('#btn-account'),
};

type Rect = { x: number; y: number; w: number; h: number };
type Props = { t: (k: string) => string; steps: Step[]; at: number; go: (i: number) => void; onClose: (upload: boolean) => void };

export default function Tour({ t, steps, at, go, onClose }: Props) {
  const step = steps[at], last = at === steps.length - 1;
  const card = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Rect | null>(null);
  const [size, setSize] = useState({ w: 320, h: 200, vw: 0, vh: 0 });

  // 패널이 밀려 나오고 마커가 늦게 그려져서 떠 있는 동안 계속 자리를 다시 잼
  useLayoutEffect(() => {
    if (step === 'list') FIND.list()?.scrollIntoView({ block: 'center' });
    let old = '';
    const measure = () => {
      const r = FIND[step]()?.getBoundingClientRect();
      const s = r && r.width ? { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 } : null;
      const c = card.current!;
      const z = { w: c.offsetWidth, h: c.offsetHeight, vw: innerWidth, vh: innerHeight };
      const key = JSON.stringify([s, z]);
      if (key === old) return;
      old = key;
      setSpot(s); setSize(z);
    };
    measure();
    const timer = setInterval(measure, 100);
    return () => clearInterval(timer);
  }, [step]);
  useEffect(() => { card.current?.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(false); }
      if (e.key !== 'Tab') return;
      // 안내가 떠 있는 동안 초점은 이 창 안에서만
      const b = [...card.current!.querySelectorAll<HTMLElement>('button')];
      const i = b.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [onClose]);

  // 설명 창 자리: 오른쪽 -> 왼쪽 -> 아래 -> 위. 비출 것이 없으면 가운데
  const { w, h, vw, vh } = size;
  const clamp = (v: number, max: number) => Math.max(8, Math.min(v, max - 8));
  let left = (vw - w) / 2, top = (vh - h) / 2;
  if (spot) {
    const right = spot.x + spot.w + GAP;
    if (right + w <= vw - 8) { left = right; top = spot.y; }
    else if (spot.x - GAP - w >= 8) { left = spot.x - GAP - w; top = spot.y; }
    else { left = spot.x; top = spot.y + spot.h + GAP + h <= vh - 8 ? spot.y + spot.h + GAP : spot.y - GAP - h; }
  }
  const n = NO[step];
  return (
    <div className={'tour' + (spot ? '' : ' dim')}>
      {spot && <div className="tour-spot" style={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h }}></div>}
      <div className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-d" ref={card}
        style={{ left: clamp(left, vw - w), top: clamp(top, vh - h) }}>
        <header><small>{at + 1} / {steps.length}</small>
          <button className="link" type="button" onClick={() => onClose(false)}>{t('tourSkip')}</button></header>
        <h3 id="tour-t">{t(`tour${n}T`)}</h3>
        <p id="tour-d">{t(`tour${n}`).replace('{badge}', t('photoBadgePending'))}</p>
        <div className="tour-btns">
          {last
            ? <button className="outline" type="button" onClick={() => onClose(false)}>{t('tourMap')}</button>
            : at > 0 && <button className="outline" type="button" onClick={() => go(at - 1)}>{t('tourPrev')}</button>}
          <button className="primary" type="button" onClick={() => (last ? onClose(true) : go(at + 1))}>{t(last ? 'tourUpload' : 'tourNext')}</button>
        </div>
      </div>
    </div>
  );
}

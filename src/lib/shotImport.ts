// 다른 지도 사이트 캡처 -> 획득한 지점 찾기. 브라우저 안에서만 돌고 사진은 어디에도 안 보냄.
// 순서: 동그란 마커 찾기 -> 마커 배치를 별지 지점에 맞춤(배율·이동) -> 획득 표시가 붙은 지점만 고름.
// 사이트마다 다른 값은 SITES 에만 있음. 새 사이트는 여기에 한 줄 추가

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Spot = { id: number; area: number | null; x: number; y: number };

export type Site = {
  key: string;
  game: string;
  // 화면에 보일 사이트 이름
  name: string;
  names?: Record<string, string>;
  // 가져올 자원 (별지 라벨 id)
  labels: number[];
  // 화면 배율 100% 에서 마커 반지름 (px)
  radius: number;
  // 획득 표시: 마커 중심에서 표시 중심까지 (반지름 배수), 표시 지름 (반지름 배수, 최소·최대), 색 범위 (색상 도, 채도·밝기 0~1)
  badge: { at: [number, number][]; size: [number, number]; hue: [number, number]; sat: number; val: [number, number];
    // 표시 안의 흰 체크 선 (표시 중심에서, 반지름 배수)
    tick: [number, number][] };
};

export const SITES: Record<string, Site> = {
  // 원신맵스: 획득하면 마커가 흐려지고 초록 체크가 오른쪽 아래에 붙음. 지하 지점은 그 자리에 화살표가 있어 오른쪽 위
  gamedot: {
    key: 'gamedot', game: 'genshin', name: '원신맵스', names: { en: 'Genshin Maps (gamedot)' },
    // 상자만
    labels: [17, 44, 45, 46, 269],
    radius: 21,
    badge: { at: [[0.76, 0.76], [0.76, -0.76]], size: [0.42, 1.05], hue: [136, 178], sat: 0.33, val: [0.35, 0.75],
      tick: [[-0.2, -0.04], [-0.087, 0.08], [0.143, -0.15]] },
  },
};

export type Shot = {
  // 지도 px -> 캡처 px: x * scale + dx
  scale: number; dx: number; dy: number;
  area: number | null;
  matched: number;
  found: number[];
  // 캡처에 보이는 지점 전부 (획득 포함)
  seen: number[];
  // 지도를 너무 멀리 두고 찍어서 마커가 겹침. 놓친 게 많을 수 있음
  tight: boolean;
};

type Circle = { x: number; y: number; score: number };

// 캡처 배율 후보 (고해상도 화면·브라우저 확대·메신저가 줄인 사진)
const ZOOMS = [1, 1.25, 1.55, 1.95, 2.4, 3, 0.8, 0.64];
// 원은 센 것부터 이만큼. 작은 사진은 넓이만큼 줄임 (안 그러면 지도 무늬가 원으로 잔뜩 섞임)
const MAX_CIRCLES = 90;
const FULL_AREA = 1920 * 1080;
// 이보다 적게 맞으면 우연일 수 있음
const MIN_MATCH = 10;
// 우연히 맞을 개수보다 얼마나 많은지 (표준편차 배수). 이보다 낮거나 2등과 비슷하면 못 맞춘 것
const MIN_SURE = 9;
const MAX_RIVAL = 0.7;
const BIN = 10;
// 체크 모양이 이만큼은 닮아야 획득 표시 (-1~1). 청록색 마커 조각이 색만으로는 걸림
const MIN_TICK = 0.5;

/** 줄여서 마커 반지름을 100% 크기로 맞춤 (칸 평균) */
export function shrink(src: Pixels, k: number): Pixels {
  if (Math.abs(k - 1) < 1e-3) return src;
  const w = Math.max(1, Math.round(src.width / k)), h = Math.max(1, Math.round(src.height / k));
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.min(src.height - 1, Math.floor(y * k)), y1 = Math.min(src.height, Math.max(y0 + 1, Math.floor((y + 1) * k)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.min(src.width - 1, Math.floor(x * k)), x1 = Math.min(src.width, Math.max(x0 + 1, Math.floor((x + 1) * k)));
      let r = 0, g = 0, b = 0;
      for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = (v * src.width + u) * 4; r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; }
      const n = (y1 - y0) * (x1 - x0), o = (y * w + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}

/** 원 찾기: 밝기 경계마다 기울기 방향으로 반지름만큼 떨어진 곳에 투표 */
export function circles(im: Pixels, radius: number): Circle[] {
  const { data, width: w, height: h } = im;
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
  const acc = new Float32Array(w * h);
  const r0 = Math.round(radius * 0.83), r1 = Math.round(radius * 1.17);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
      const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
      const m = Math.hypot(gx, gy);
      if (m < 110) continue;
      const ux = gx / m, uy = gy / m;
      for (let r = r0; r <= r1; r++) {
        for (const s of [1, -1]) {
          const cx = Math.round(x + s * ux * r), cy = Math.round(y + s * uy * r);
          if (cx >= 0 && cy >= 0 && cx < w && cy < h) acc[cy * w + cx]++;
        }
      }
    }
  }
  // 5x5 합: 중심이 한두 칸 흩어지는 것
  const sum = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      let t = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) t += acc[(y + v) * w + x + u];
      sum[y * w + x] = t;
    }
  }
  const floor = radius * 5.5, near = Math.round(radius * 0.45);
  const all: Circle[] = [];
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const t = sum[y * w + x];
      if (t < floor || t < sum[y * w + x - 1] || t < sum[y * w + x + 1] || t < sum[(y - 1) * w + x] || t < sum[(y + 1) * w + x]) continue;
      all.push({ x, y, score: t });
    }
  }
  all.sort((a, b) => b.score - a.score);
  const max = Math.round(Math.min(MAX_CIRCLES, 12 + (MAX_CIRCLES * w * h) / FULL_AREA));
  const out: Circle[] = [];
  for (const c of all) {
    if (out.length >= max) break;
    if (out.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > near)) out.push(c);
  }
  return out;
}

type Fit = { scale: number; dx: number; dy: number; n: number };

/** 배율마다 '원 위치 - 지점 위치' 를 칸에 투표. 진짜 배율이면 한 칸에 몰림. 회전은 없음 */
function vote(cs: Circle[], pts: Spot[]): Fit[] {
  const size = 1 << 18, cnt = new Uint16Array(size), stamp = new Int32Array(size).fill(-1), last = new Int32Array(size);
  const out: Fit[] = [];
  let round = 0;
  for (let s = 0.12; s < 4.5; s *= 1.012, round++) {
    let bn = 0, bx = 0, by = 0;
    for (let i = 0; i < cs.length; i++) {
      for (const p of pts) {
        const kx = Math.floor((cs[i].x - p.x * s) / BIN), ky = Math.floor((cs[i].y - p.y * s) / BIN);
        const k = ((kx * 73856093) ^ (ky * 19349663)) & (size - 1);
        if (stamp[k] !== round) { stamp[k] = round; cnt[k] = 0; last[k] = -1; }
        // 원 하나는 한 칸에 한 번만
        if (last[k] === i) continue;
        last[k] = i;
        if (++cnt[k] > bn) { bn = cnt[k]; bx = kx; by = ky; }
      }
    }
    out.push({ scale: s, dx: (bx + 0.5) * BIN, dy: (by + 0.5) * BIN, n: bn });
  }
  return out.sort((a, b) => b.n - a.n).slice(0, 8);
}

/** 맞은 짝으로 배율·이동을 다시 계산하며 좁혀 감 */
function refine(f: Fit, cs: Circle[], pts: Spot[]): Fit {
  let { scale, dx, dy } = f, n = 0;
  for (const lim of [15, 9, 6, 5, 5]) {
    const pair: [Spot, Circle][] = [];
    const used = new Set<number>();
    for (const c of cs) {
      let bd = lim, best: Spot | null = null;
      for (const p of pts) {
        const d = Math.hypot(p.x * scale + dx - c.x, p.y * scale + dy - c.y);
        if (d < bd && !used.has(p.id)) { bd = d; best = p; }
      }
      if (best) { used.add(best.id); pair.push([best, c]); }
    }
    n = pair.length;
    if (n < 4) return { scale, dx, dy, n: 0 };
    let ax = 0, ay = 0, bx = 0, by = 0;
    for (const [p, c] of pair) { ax += p.x; ay += p.y; bx += c.x; by += c.y; }
    ax /= n; ay /= n; bx /= n; by /= n;
    let up = 0, dn = 0;
    for (const [p, c] of pair) { up += (p.x - ax) * (c.x - bx) + (p.y - ay) * (c.y - by); dn += (p.x - ax) ** 2 + (p.y - ay) ** 2; }
    // 한 점에 몰린 짝이면 배율을 알 수 없음
    if (dn < 1 || up <= 0) return { scale, dx, dy, n: 0 };
    scale = up / dn; dx = bx - ax * scale; dy = by - ay * scale;
  }
  return { scale, dx, dy, n };
}

/** 우연이 아닌 정도. 지점이 빽빽하게 줄어든 배율은 아무 데나 대도 많이 맞아서 그만큼 뺌 */
function sure(f: Fit, cs: Circle[], pts: Spot[]): number {
  let x0 = Infinity, x1 = 0, y0 = Infinity, y1 = 0;
  for (const c of cs) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }
  let inside = 0;
  for (const p of pts) { const x = p.x * f.scale + f.dx, y = p.y * f.scale + f.dy; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) inside++; }
  const luck = Math.min(cs.length, (cs.length * inside * Math.PI * 36) / Math.max(1, (x1 - x0) * (y1 - y0)));
  return (f.n - luck) / Math.sqrt(luck + 1);
}

/** i 번째 px 이 획득 표시 색인지 */
function green({ data }: Pixels, b: Site['badge'], i: number): boolean {
  const R = data[i * 4], G = data[i * 4 + 1], B = data[i * 4 + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
  if (!d || d / mx < b.sat || mx / 255 < b.val[0] || mx / 255 > b.val[1]) return false;
  const hue = mx === R ? 60 * (((G - B) / d + 6) % 6) : mx === G ? 60 * ((B - R) / d + 2) : 60 * ((R - G) / d + 4);
  return hue >= b.hue[0] && hue <= b.hue[1];
}

/** 획득 표시 색 덩어리의 중심 */
export function badges(im: Pixels, site: Site): { x: number; y: number }[] {
  const { width: w, height: h } = im, b = site.badge, r = site.radius;
  const on = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) if (green(im, b, i)) on[i] = 1;
  const seen = new Uint8Array(w * h), out: { x: number; y: number }[] = [];
  const lo = b.size[0] * r, hi = b.size[1] * r;
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || seen[i]) continue;
    const todo = [i];
    seen[i] = 1;
    let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0;
    while (todo.length) {
      const k = todo.pop()!, x = k % w, y = (k - x) / w;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      // 체크 무늬에 끊긴 것도 한 덩어리로 (두 칸 떨어진 것까지)
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
        const X = x + u, Y = y + v;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (on[j] && !seen[j]) { seen[j] = 1; todo.push(j); }
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (bw >= lo && bh >= lo && bw <= hi && bh <= hi && n > bw * bh * 0.3) out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
  }
  return out;
}

/** 획득 표시 안의 흰 체크와 닮은 정도 (-1~1) */
export function tick(im: Pixels, site: Site, cx: number, cy: number): number {
  const b = site.badge, r = site.radius, line = b.tick, R = Math.round(r * 0.3);
  const at: [number, number, number][] = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (Math.hypot(x, y) > R) continue;
    let d = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1].map((v) => v * r), [bx, by] = line[i].map((v) => v * r);
      const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      d = Math.min(d, Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)));
    }
    at.push([x, y, Math.max(0, 1 - d / 2)]);
  }
  const n = at.length, mt = at.reduce((s, a) => s + a[2], 0) / n, st = Math.sqrt(at.reduce((s, a) => s + (a[2] - mt) ** 2, 0));
  // 바탕도 초록이어야 함
  let on = 0;
  for (const [x, y] of at) if (green(im, b, (Math.round(cy) + y) * im.width + Math.round(cx) + x)) on++;
  if (on < n * 0.3) return -1;
  let best = -1;
  for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) {
    const X = Math.round(cx) + u, Y = Math.round(cy) + v;
    if (X < R || Y < R || X + R >= im.width || Y + R >= im.height) continue;
    let s = 0, q = 0, m = 0;
    for (const [x, y, t] of at) {
      const i = ((Y + y) * im.width + X + x) * 4, w = Math.min(im.data[i], im.data[i + 1], im.data[i + 2]);
      s += w; q += w * w; m += w * t;
    }
    const sd = Math.sqrt(q - (s * s) / n);
    if (sd > 1) best = Math.max(best, (m - s * mt) / (sd * st));
  }
  return best;
}

const rest = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** 캡처 한 장. 위치를 확실히 못 맞추면 null */
export async function readShot(src: Pixels, spots: Spot[], site: Site): Promise<Shot | null> {
  const areas = new Map<number | null, Spot[]>();
  for (const p of spots) (areas.get(p.area) ?? areas.set(p.area, []).get(p.area)!).push(p);
  type Try = { fit: Fit; area: number | null; z: number };
  let best: (Try & { k: number }) | null = null;
  // 작은 사진은 줄인 것일 때가 많아서 작은 배율을 먼저 봄
  for (const k of src.width < 1400 ? [1, 0.64, ...ZOOMS.filter((z) => z !== 1 && z !== 0.64)] : ZOOMS) {
    const im = shrink(src, k);
    if (im.width < 200 || im.height < 200) continue;
    const cs = circles(im, site.radius);
    await rest();
    if (cs.length < MIN_MATCH) continue;
    const top = cs.slice(0, 45);
    const tries: Try[] = [];
    for (const [area, pts] of areas) {
      for (const f of vote(top, pts)) {
        if (f.n < 4) continue;
        const fit = refine(f, cs, pts);
        if (fit.n) tries.push({ fit, area, z: sure(fit, cs, pts) });
      }
      // 화면이 안 멈추게
      await rest();
    }
    tries.sort((a, b) => b.z - a.z);
    const one = tries[0];
    if (!one || one.fit.n < MIN_MATCH || one.z < MIN_SURE) continue;
    const same = (f: Fit) => Math.abs(f.scale / one.fit.scale - 1) < 0.02 && Math.hypot(f.dx - one.fit.dx, f.dy - one.fit.dy) < 60 * Math.max(1, one.fit.scale);
    const rival = tries.find((f) => f.area !== one.area || !same(f.fit));
    if (rival && rival.z > one.z * MAX_RIVAL) continue;
    if (!best || one.z > best.z) best = { ...one, k };
    // 충분히 확실하면 나머지 배율은 안 봄
    if (best.fit.n >= 20) break;
  }
  if (!best) return null;
  // 자리는 알았으니 캡처 배율만 촘촘히 다시: 마커 크기가 딱 맞아야 획득 표시도 제자리에서 찾음
  const pts = areas.get(best.area)!;
  let fine: { fit: Fit; k: number; im: Pixels; score: number } | null = null;
  for (const m of [1, 0.8, 0.86, 0.93, 1.07, 1.15, 1.24]) {
    const k = best.k * m, im = shrink(src, k), cs = circles(im, site.radius);
    const fit = refine({ scale: best.fit.scale / m, dx: best.fit.dx / m, dy: best.fit.dy / m, n: 0 }, cs, pts);
    if (!fit.n) continue;
    // 맞은 원들의 투표 합: 크기가 딱 맞을수록 큼
    let score = 0;
    for (const c of cs) if (pts.some((p) => Math.hypot(p.x * fit.scale + fit.dx - c.x, p.y * fit.scale + fit.dy - c.y) < 5)) score += c.score;
    if (!fine || score > fine.score) fine = { fit, k, im, score };
    await rest();
  }
  if (!fine) return null;
  const { fit, im, k } = fine, { area } = best, r = site.radius;
  const at = (p: Spot) => [p.x * fit.scale + fit.dx, p.y * fit.scale + fit.dy];
  const seen = pts.filter((p) => { const [x, y] = at(p); return x > 0 && y > 0 && x < im.width && y < im.height; });
  // 표시와 지점을 가까운 짝부터 하나씩만 맺음
  const marks = badges(im, site).filter((m) => tick(im, site, m.x, m.y) >= MIN_TICK), pairs: [number, number, number][] = [];
  marks.forEach((m, j) => {
    for (const p of seen) {
      const [x, y] = at(p);
      for (const [ox, oy] of site.badge.at) {
        const d = Math.hypot(x + ox * r - m.x, y + oy * r - m.y);
        if (d < r * 0.42) pairs.push([d, p.id, j]);
      }
    }
  });
  pairs.sort((a, b) => a[0] - b[0]);
  const ids = new Set<number>(), used = new Set<number>();
  let unsure = 0;
  const near = seen.map((p) => { const [x, y] = at(p); return Math.min(...seen.map((q) => (q === p ? Infinity : Math.hypot(at(q)[0] - x, at(q)[1] - y)))); }).sort((a, b) => a - b);
  for (const [d, id, j] of pairs) {
    if (used.has(j) || ids.has(id)) continue;
    used.add(j);
    // 비슷하게 가까운 다른 지점이 있으면 어느 쪽인지 모름
    if (pairs.some((o) => o[2] === j && o[1] !== id && !ids.has(o[1]) && o[0] - d < r * 0.12)) unsure++; else ids.add(id);
  }
  return { scale: fit.scale * k, dx: fit.dx * k, dy: fit.dy * k, area, matched: fit.n, found: [...ids], seen: seen.map((p) => p.id), tight: unsure > 2 || near[near.length >> 1] < r };
}

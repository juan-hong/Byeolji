// 캡처에서 획득 지점 찾기. 가짜 지점·가짜 캡처로 위치 맞춤과 획득 표시를 봄
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITES, readShot, type Pixels, type Spot } from '../src/lib/shotImport.ts';

// 매번 같은 난수
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

function draw(spots: Spot[], done: Set<number>, scale: number, dx: number, dy: number, plain = new Set<number>()): Pixels {
  const w = 1200, h = 800, data = new Uint8ClampedArray(w * h * 4).fill(150);
  const disc = (cx: number, cy: number, r: number, c: number[]) => {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
        if (Math.hypot(x - cx, y - cy) <= r) data.set(c, (y * w + x) * 4);
      }
    }
  };
  for (const p of spots) {
    const x = p.x * scale + dx, y = p.y * scale + dy;
    disc(x, y, 21, [30, 35, 50]);
    if (done.has(p.id) || plain.has(p.id)) disc(x + 16, y + 16, 7, [60, 150, 110]);
    // 흰 체크 선
    if (done.has(p.id)) for (const [ax, ay, bx, by] of [[-4, -1, -2, 2], [-2, 2, 3, -3]]) for (let k = 0; k <= 1; k += 0.1) disc(x + 16 + ax + (bx - ax) * k, y + 16 + ay + (by - ay) * k, 1, [240, 250, 245]);
  }
  return { data, width: w, height: h };
}

const rand = rng(7);
const spots: Spot[] = Array.from({ length: 240 }, (_, i) => ({ id: i + 1, area: i % 2, x: Math.round(rand() * 3000), y: Math.round(rand() * 2000) }));

test('위치를 맞추고 획득 표시한 지점만 찾음', async () => {
  const mine = spots.filter((p) => p.area === 1);
  const at = (p: Spot) => [p.x * 0.9 - 700, p.y * 0.9 - 400];
  const inside = mine.filter((p) => { const [x, y] = at(p); return x > 40 && y > 40 && x < 1160 && y < 760; });
  // 서로 안 겹치는 것만
  const alone = inside.filter((p) => mine.every((q) => q === p || Math.hypot(...(at(p).map((v, i) => v - at(q)[i]) as [number, number])) > 60));
  const done = new Set(alone.slice(0, 5).map((p) => p.id));
  assert.equal(done.size, 5);
  // 체크 선 없는 초록 동그라미는 획득이 아님
  const plain = new Set(alone.slice(5, 8).map((p) => p.id));
  const r = await readShot(draw(mine, done, 0.9, -700, -400, plain), spots, SITES.gamedot);
  assert.ok(r);
  assert.equal(r.area, 1);
  assert.ok(Math.abs(r.scale - 0.9) < 0.01);
  assert.deepEqual([...r.found].sort((a, b) => a - b), [...done].sort((a, b) => a - b));
});

test('다른 그림이면 못 찾음으로 끝냄', async () => {
  const other = Array.from({ length: 60 }, (_, i) => ({ id: 1000 + i, area: 9, x: Math.round(rand() * 1200), y: Math.round(rand() * 800) }));
  assert.equal(await readShot(draw(other, new Set(), 1, 0, 0), spots, SITES.gamedot), null);
});

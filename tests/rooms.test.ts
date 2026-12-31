import test from 'node:test';
import assert from 'node:assert/strict';
import { doorOf, lootCount, makeRooms } from '../src/islands/map/rooms.ts';

const pt = (id: number, map: number): any => [id, map, 0, 0, 0, 9, undefined];
// 입구 1 은 빈 방 20 을 열고, 상자는 옆방 21 에 있음. 묶음 30 은 입구를 모름
const table = { loot: [9], groups: [{ maps: [20, 21], doors: { 1: 20, 2: 21 } }, { maps: [30], doors: {} }] };
const points: any = { 9: [pt(100, 21), pt(101, 21), pt(102, 30), pt(103, 10)], 8: [pt(1, 10), pt(2, 11), pt(104, 21)] };
const rooms = makeRooms(table, points);

test('입구 개수는 이어진 방 전체로 셈', () => {
  const g = rooms.byDoor.get(1)!;
  assert.deepEqual(lootCount(rooms, g.maps, new Set([100, 103])), { done: 1, total: 2 });
  assert.deepEqual(lootCount(rooms, [20], new Set()), { done: 0, total: 0 });
  assert.equal(rooms.byDoor.get(100), undefined);
});

test('나가기는 지금 방으로 바로 오는 입구로', () => {
  const g = rooms.byMap.get(21)!;
  assert.equal(doorOf(g, 21, points[8])?.[0], 2);
  assert.equal(doorOf(g, 20, points[8])?.[0], 1);
  assert.equal(doorOf(rooms.byMap.get(30)!, 30, points[8]), undefined);
});

test('방이 없는 게임', () => {
  assert.equal(makeRooms(undefined, points).byDoor.size, 0);
});

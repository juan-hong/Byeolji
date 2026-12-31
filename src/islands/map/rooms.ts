// 특수 지도(스타레일 방·꿈세계 등): 입구 마커 -> 이어진 지도 묶음. 표는 layout.json rooms (build_web_map.py room_groups)
import type { Data, Point } from './core';

export type RoomGroup = { maps: number[]; doors: Record<string, number> };
export type RoomTable = { loot: number[]; groups: RoomGroup[] };
export type Rooms = {
  // 입구 지점 -> 묶음
  byDoor: Map<number, RoomGroup>;
  // 지도 -> 그 지도가 든 묶음
  byMap: Map<number, RoomGroup>;
  // 지도 -> 안에 있는 전리품 지점
  loot: Map<number, number[]>;
};

export function makeRooms(table: RoomTable | undefined, points: Data['points']): Rooms {
  const out: Rooms = { byDoor: new Map(), byMap: new Map(), loot: new Map() };
  for (const g of table?.groups ?? []) {
    for (const m of g.maps) { out.byMap.set(m, g); out.loot.set(m, []); }
    for (const id of Object.keys(g.doors)) out.byDoor.set(+id, g);
  }
  for (const label of table?.loot ?? []) for (const p of points[label] ?? []) out.loot.get(p[1]!)?.push(p[0]);
  return out;
}

/** 지도들 안 전리품 (획득, 전체) */
export function lootCount(rooms: Rooms, maps: number[], progress: Set<number>) {
  let done = 0, total = 0;
  for (const m of maps) for (const id of rooms.loot.get(m) ?? []) { total++; if (progress.has(id)) done++; }
  return { done, total };
}

/** 나가기로 돌아갈 입구. 지금 지도로 바로 오는 입구가 먼저. 입구를 모르는 묶음이면 없음 */
export function doorOf(g: RoomGroup, map: number, all: Point[]): Point | undefined {
  const ids = Object.keys(g.doors);
  const id = ids.find((x) => g.doors[x] === map) ?? ids[0];
  return id === undefined ? undefined : all.find((p) => p[0] === +id);
}

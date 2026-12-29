// 사진 제보: 목록은 R2 스냅샷(dl.byeolji.app/photos/<게임>/*.json), 올리기·투표는 계정 서버
import type { User } from 'firebase/auth';
import { call, type Game } from './api';

const DL = 'https://dl.byeolji.app/photos/';

// 붙여넣기에 든 첫 그림. 글이면 undefined
export const pastedImage = (e: ClipboardEvent) =>
  [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));

export const PHOTO_TEXT_MAX = 200;
const MAX_BYTES = 800_000;
const MAX_SIDE = 1280;

// s: a 검증됨 / p 검증 중, u·n: 좋아요·싫어요 수, b: 올린 사람 닉네임 (예전 스냅샷엔 없음)
export type PhotoEntry = { id: string; f: string; t: string; s?: 'a' | 'p'; u?: number; n?: number; b?: string };
// w: 아직 검증 전이라 지도에 없는 새 지점
export type PendingEntry = PhotoEntry & { p: number; w?: NewPoint };
// new: 검증된 빠진 곳 제보로 생긴 지점 (지점 id -> 분류·지역·좌표). map = 좌표 기준 지도 (core.ts withNew)
export type NewPoint = { label: number; area: number; x: number; y: number; map?: string };
export type Approved = { base: string; points: Record<string, PhotoEntry[]>; new?: Record<string, NewPoint> };
export type Pending = { base: string; items: PendingEntry[] };

// fresh: 내가 올리거나 투표한 직후. 브라우저 캐시 건너뜀
const snap = async <T,>(game: Game, name: string, empty: T, fresh = false): Promise<T> => {
  try {
    const res = await fetch(DL + `${game}/${name}.json` + (fresh ? `?t=${Date.now()}` : ''), fresh ? { cache: 'no-store' } : undefined);
    return res.ok ? await res.json() : empty;
  } catch { return empty; }
};
export const getApproved = (game: Game, fresh = false) => snap<Approved>(game, 'approved', { base: DL + game + '/', points: {} }, fresh);
export const getPending = (game: Game, fresh = false) => snap<Pending>(game, 'pending', { base: DL + game + '/', items: [] }, fresh);
// 제보 글 번역 (별지 저장소 tools/photo_text.py 가 올림). 제보 id -> 번역. 한 번 받으면 페이지 닫을 때까지 씀
const texts = new Map<string, Promise<Record<string, string>>>();
export const getPhotoText = (game: Game, lang: string) => {
  const k = `${game}/text/${lang}`;
  let p = texts.get(k);
  if (!p) {
    const none = { items: {} };
    texts.set(k, p = snap<{ items: Record<string, string> }>(game, `text/${lang}`, none).then((v) => {
      // 못 받았으면 1분 뒤엔 다시 받아 봄
      if (v === none) setTimeout(() => texts.delete(k), 60_000);
      return v.items || {};
    }));
  }
  return p;
};
// 서버가 스냅샷 다시 만드는 데 몇 초 걸림. 그 뒤에 새로 받기
export const SNAP_DELAY = 3000;
export const photoUrl = (base: string, e: { f: string }) => base + e.f;

// 화면 아래 양쪽 모서리 = UID 자리 (원신 오른쪽 아래, 다른 게임은 왼쪽 아래일 수 있어서 둘 다)
const UID_W = 0.24, UID_H = 0.045;

/** 고른 그림을 긴 변 1280 으로 줄이고 UID 자리 가린 뒤 WebP(안 되면 JPEG). 미리보기용 주소도 같이 */
export async function preparePhoto(file: File, maskUid = true): Promise<{ blob: Blob; type: string; url: string }> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const w = Math.round(img.width * k), h = Math.round(img.height * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, w, h);
  img.close();
  if (maskUid) {
    g.fillStyle = '#10171F';
    const mw = Math.round(w * UID_W), mh = Math.round(h * UID_H);
    g.fillRect(w - mw, h - mh, mw, mh);
    g.fillRect(0, h - mh, mw, mh);
  }
  for (const [type, qs] of [['image/webp', [0.82, 0.7, 0.55]], ['image/jpeg', [0.85, 0.7, 0.55]]] as const) {
    for (const q of qs) {
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, q));
      // 브라우저가 형식 못 만들면 png 로 줌 -> 다음 형식
      if (!blob || blob.type !== type) break;
      if (blob.size <= MAX_BYTES) return { blob, type, url: URL.createObjectURL(blob) };
    }
  }
  throw new Error('too-big');
}

type Upload = { id: string; upload_url: string; headers: Record<string, string> };

export async function submitPhoto(u: User, game: Game, point: number, text: string, blob: Blob, type: string, nw?: NewPoint) {
  const up: Upload = await call(u, 'POST', '/v1/photos', { game, point, text: [...text].slice(0, PHOTO_TEXT_MAX).join(''), size: blob.size, type, ...(nw ? { new: nw } : {}) });
  const res = await fetch(up.upload_url, { method: 'PUT', headers: up.headers, body: blob });
  if (!res.ok) throw new Error('upload ' + res.status);
  return call(u, 'POST', `/v1/photos/${up.id}/done`);
}

export const votePhoto = (u: User, id: string, vote: 1 | -1) => call(u, 'PUT', `/v1/photos/${id}/vote`, { vote });
export const reportPhoto = (u: User, id: string) => call(u, 'POST', `/v1/photos/${id}/report`);

// 내가 올린 사진. label = 새 지점 제보의 분류 (지점 데이터에 없어서 이름 찾는 데 씀)
export type MyPhoto = { id: string; game: string; point: number; label: number | null; text: string; status: string; url: string; up: number; down: number; created_at: string };
export const myPhotos = (u: User): Promise<MyPhoto[]> => call(u, 'GET', '/v1/photos/mine');
export const deletePhoto = (u: User, id: string) => call(u, 'DELETE', `/v1/photos/${id}`);

export type AdminPhoto = { id: string; game: string; point: number; text: string; status: string; url: string; up: number; down: number; reports: number; created_at: string; label?: number | null };
export const adminPhotos = (u: User, status: string): Promise<AdminPhoto[]> => call(u, 'GET', `/v1/admin/photos?status=${status}`);
export const adminPhoto = (u: User, id: string, action: 'approve' | 'reject' | 'delete') => call(u, 'POST', `/v1/admin/photos/${id}`, { action });

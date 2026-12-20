// 사진 제보: 목록은 R2 스냅샷(dl.byeolji.app/photos/<게임>/*.json), 올리기·투표는 계정 서버
import type { User } from 'firebase/auth';
import { call, type Game } from './api';

const DL = 'https://dl.byeolji.app/photos/';
export const PHOTO_TEXT_MAX = 200;
const MAX_BYTES = 800_000;
const MAX_SIDE = 1280;

export type PhotoEntry = { id: string; f: string; t: string };
export type PendingEntry = PhotoEntry & { p: number };
export type Approved = { base: string; points: Record<string, PhotoEntry[]> };
export type Pending = { base: string; items: PendingEntry[] };

const snap = async <T,>(game: Game, name: string, empty: T): Promise<T> => {
  try {
    const res = await fetch(DL + `${game}/${name}.json`);
    return res.ok ? await res.json() : empty;
  } catch { return empty; }
};
export const getApproved = (game: Game) => snap<Approved>(game, 'approved', { base: DL + game + '/', points: {} });
// 투표 화면은 최신이 중요해서 캐시 무시 (그래도 CDN 2분 캐시는 탐)
export const getPending = (game: Game) => snap<Pending>(game, 'pending', { base: DL + game + '/', items: [] });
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

export async function submitPhoto(u: User, game: Game, point: number, text: string, blob: Blob, type: string) {
  const up: Upload = await call(u, 'POST', '/v1/photos', { game, point, text: text.slice(0, PHOTO_TEXT_MAX), size: blob.size, type });
  const res = await fetch(up.upload_url, { method: 'PUT', headers: up.headers, body: blob });
  if (!res.ok) throw new Error('upload ' + res.status);
  return call(u, 'POST', `/v1/photos/${up.id}/done`);
}

export const votePhoto = (u: User, id: string, vote: 1 | -1) => call(u, 'PUT', `/v1/photos/${id}/vote`, { vote });
export const reportPhoto = (u: User, id: string) => call(u, 'POST', `/v1/photos/${id}/report`);

export type AdminPhoto = { id: string; game: string; point: number; text: string; status: string; url: string; up: number; down: number; reports: number; created_at: string };
export const adminPhotos = (u: User, status: string): Promise<AdminPhoto[]> => call(u, 'GET', `/v1/admin/photos?status=${status}`);
export const adminPhoto = (u: User, id: string, action: 'approve' | 'reject' | 'delete') => call(u, 'POST', `/v1/admin/photos/${id}`, { action });

// 계정 서버 호출 한곳. fetch 는 여기서만
import type { User } from 'firebase/auth';

export const API = 'https://genshin-overlay-api-483165482465.us-central1.run.app';
export const PRIVACY_URL = API + '/privacy';

export type Game = 'genshin' | 'wuwa' | 'hsr' | 'silver';

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(msg: string, status: number, data: any) {
    super(msg);
    this.status = status;
    this.data = data;
  }
}

// 로그인한 사용자 토큰 붙여서 부름. 204 면 null
export async function call(user: User, method: string, path: string, body?: unknown) {
  const token = await user.getIdToken();
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new ApiError(`${method} ${path} ${res.status}`, res.status, await res.json().catch(() => null));
  return res.status === 204 ? null : res.json().catch(() => null);
}

// 공지. version 안 보냄: 앱 실행 횟수에 안 세고 업데이트 안내도 없음. 서버 5분 캐시
export type Notice = { id: string; title: Record<string, string>; body: Record<string, string>; min_version?: string; max_version?: string; apps_only?: boolean };
export type Notices = { notices?: Notice[]; donate_url?: string; kakaopay_url?: string };
export const getNotices = async (): Promise<Notices> => (await fetch(API + '/v1/notices')).json();

export type Progress = { collected?: number[]; updated_at?: string | null };
export const getProgress = (u: User, game: Game): Promise<Progress> => call(u, 'GET', `/v1/progress?game=${game}`);
export const putProgress = (u: User, game: Game, collected: number[], base?: string | null) =>
  call(u, 'PUT', `/v1/progress?game=${game}`, base !== undefined ? { collected, base } : { collected });

export type Favorites = { cards?: string[]; updated_at?: string | null };
export const getFavorites = (u: User, game: Game): Promise<Favorites> => call(u, 'GET', `/v1/favorites?game=${game}`);
export const putFavorites = (u: User, game: Game, cards: string[]) => call(u, 'PUT', `/v1/favorites?game=${game}`, { cards });

// 관리자 여부 (서버 ADMIN_EMAILS)
export const getMe = (u: User): Promise<{ is_admin?: boolean; nickname?: string | null }> => call(u, 'GET', '/v1/me');
// 계정 삭제: 서버 기록·제보와 로그인 계정까지. 못 되돌림
export const deleteMe = (u: User) => call(u, 'DELETE', '/v1/me');
export const setNickname = (u: User, nickname: string): Promise<{ nickname: string | null }> => call(u, 'PUT', '/v1/me/nickname', { nickname });

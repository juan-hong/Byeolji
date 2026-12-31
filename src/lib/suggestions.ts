// 건의함: 보내기·내 목록·답글, 관리자 목록·상태·코멘트. 계정 서버 /v1/suggestions
import type { User } from 'firebase/auth';
import { call, type Game } from './api';

export const SG_TEXT_MAX = 1000;
export const KINDS = ['bug', 'feature', 'other'] as const;
export const PLATFORMS = ['pc', 'android', 'web'] as const;
export const STATUSES = ['new', 'seen', 'doing', 'done'] as const;
export type SgStatus = (typeof STATUSES)[number];

export type Suggestion = {
  id: string; kind: (typeof KINDS)[number]; game: Game | null; platform: (typeof PLATFORMS)[number] | null; text: string;
  status: SgStatus; comments: { text: string; at: string; mine?: boolean }[]; can_reply?: boolean; created_at: string; updated_at: string; by?: string;
};
export type NewSuggestion = Pick<Suggestion, 'kind' | 'game' | 'platform' | 'text'>;

export const sendSuggestion = (u: User, body: NewSuggestion): Promise<Suggestion> => call(u, 'POST', '/v1/suggestions', body);
export const mySuggestions = (u: User): Promise<Suggestion[]> => call(u, 'GET', '/v1/suggestions');
export const replySuggestion = (u: User, id: string, text: string): Promise<Suggestion> => call(u, 'POST', `/v1/suggestions/${id}/replies`, { text });
export const deleteSuggestion = (u: User, id: string) => call(u, 'DELETE', `/v1/suggestions/${id}`);

export const adminSuggestions = (u: User, status: SgStatus): Promise<Suggestion[]> => call(u, 'GET', `/v1/admin/suggestions?status=${status}`);
export const adminUpdate = (u: User, x: Suggestion, body: { status?: SgStatus; comment?: string }): Promise<Suggestion> => call(u, 'POST', `/v1/admin/suggestions/${x.id}?shown=${x.comments.length}`, body);
export const adminDelete = (u: User, id: string) => call(u, 'DELETE', `/v1/admin/suggestions/${id}`);

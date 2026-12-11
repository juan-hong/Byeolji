// /home.js: 메인 게임 카드 문장
import tpl from '../scripts/home.js?raw';
import { dictOf, jsWith } from '../lib/i18n';

export const GET = () => jsWith(tpl, dictOf('home'));

// /i18n.js: 사이트 문장 + 적용 코드
import tpl from '../scripts/i18n.js?raw';
import { dictOf, jsWith } from '../lib/i18n';

export const GET = () => jsWith(tpl, dictOf('site'));

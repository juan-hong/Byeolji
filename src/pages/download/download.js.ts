// /download/download.js: 다운로드 페이지 문장·릴리스 버튼
import tpl from '../../scripts/download.js?raw';
import { dictOf, jsWith } from '../../lib/i18n';

export const GET = () => jsWith(tpl, dictOf('download'));

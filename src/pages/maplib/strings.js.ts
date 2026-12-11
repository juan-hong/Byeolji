// /maplib/strings.js: 지도 패널 문장
import tpl from '../../scripts/strings.js?raw';
import { dictOf, jsWith } from '../../lib/i18n';

export const GET = () => jsWith(tpl, dictOf('map'));

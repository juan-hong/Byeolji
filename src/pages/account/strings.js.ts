// /account/strings.js: 마이페이지 문장
import tpl from '../../scripts/account_strings.js?raw';
import { dictOf, jsWith } from '../../lib/i18n';

export const GET = () => jsWith(tpl, dictOf('account'));

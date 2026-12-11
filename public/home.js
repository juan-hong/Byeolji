(() => {
  const S = {
    en: { download: 'Download', windows: 'Windows', android: 'Android', genshin: 'Genshin Impact', genshinDesc: 'Resource map · PC overlay · Android',
      soon: 'Coming soon', wuwa: 'Wuthering Waves', hsr: 'Honkai: Star Rail', beta: 'Beta', wuwaDesc: 'Resource map · PC overlay', },
    ja: { download: 'ダウンロード', windows: 'Windows', android: 'Android', genshin: '原神', genshinDesc: '資源マップ · PCオーバーレイ · Android',
      soon: '準備中', wuwa: '鳴潮', hsr: '崩壊：スターレイル', beta: 'ベータ', wuwaDesc: '資源マップ · PCオーバーレイ', },
    zh: { download: '下载', windows: 'Windows', android: 'Android', genshin: '原神', genshinDesc: '资源地图 · PC 悬浮窗 · 安卓',
      soon: '即将推出', wuwa: '鸣潮', hsr: '崩坏：星穹铁道', beta: '测试版', wuwaDesc: '资源地图 · PC 悬浮窗', },
    'zh-tw': { download: '下載', windows: 'Windows', android: 'Android', genshin: '原神', genshinDesc: '資源地圖 · PC 懸浮窗 · Android',
      soon: '即將推出', wuwa: '鳴潮', hsr: '崩壞：星穹鐵道', beta: '測試版', wuwaDesc: '資源地圖 · PC 懸浮窗', },
    pt: { download: 'Baixar', windows: 'Windows', android: 'Android', genshin: 'Genshin Impact', genshinDesc: 'Mapa de recursos · Overlay para PC · Android',
      soon: 'Em breve', wuwa: 'Wuthering Waves', hsr: 'Honkai: Star Rail', beta: 'Beta', wuwaDesc: 'Mapa de recursos · Overlay para PC', },
    ru: { download: 'Скачать', windows: 'Windows', android: 'Android', genshin: 'Genshin Impact', genshinDesc: 'Карта ресурсов · оверлей для ПК · Android',
      soon: 'Скоро', wuwa: 'Wuthering Waves', hsr: 'Honkai: Star Rail', beta: 'Бета', wuwaDesc: 'Карта ресурсов · оверлей для ПК', },
    id: { download: 'Unduh', windows: 'Windows', android: 'Android', genshin: 'Genshin Impact', genshinDesc: 'Peta sumber daya · overlay PC · Android',
      soon: 'Segera hadir', wuwa: 'Wuthering Waves', hsr: 'Honkai: Star Rail', beta: 'Beta', wuwaDesc: 'Peta sumber daya · overlay PC', },
    es: { download: 'Descargar', windows: 'Windows', android: 'Android', genshin: 'Genshin Impact', genshinDesc: 'Mapa de recursos · overlay de PC · Android',
      soon: 'Próximamente', wuwa: 'Wuthering Waves', hsr: 'Honkai: Star Rail', beta: 'Beta', wuwaDesc: 'Mapa de recursos · overlay de PC', },
  };
  const LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es'];
  const ko = {};
  document.querySelectorAll('[data-t]').forEach((el) => { ko[el.dataset.t] = el.textContent; });
  const pick = () => {
    // 언어별 주소(/en/ 등)는 그 언어로 고정 (i18n.js 와 같음)
    const page = document.querySelector('meta[name="byeolji-lang"]')?.content;
    if (LANGS.includes(page)) return page;
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
    for (const l of navigator.languages || ['en']) { const lc = String(l).toLowerCase(); const b = /^zh-(tw|hk|mo|hant)/.test(lc) ? 'zh-tw' : lc.split('-')[0]; if (LANGS.includes(b)) return b; }
    return 'en';
  };
  const apply = (lang) => {
    document.documentElement.lang = ({ zh: 'zh-CN', 'zh-tw': 'zh-TW', pt: 'pt-BR' })[lang] || lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = (S[lang] || ko)[el.dataset.t] ?? ko[el.dataset.t]; });
    document.getElementById('lang').value = lang;
  };
  document.getElementById('lang').addEventListener('change', (e) => {
    try { localStorage.setItem('lang', e.target.value); } catch {}
    apply(e.target.value);
  });
  apply(pick());
})();

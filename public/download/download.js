(() => {
  const S = {
    en: { download: 'Download', title: 'Download', winBtn: 'Download for Windows', soon: 'Coming soon', andBtn: 'Download APK',
      min: 'Minimum', rec: 'Recommended', winMin: 'Windows 10 64-bit (2004 or later) · 8 GB RAM', winRec: 'Windows 11 64-bit · 16 GB RAM',
      andMin: 'Android 11 · 8 GB RAM', andRec: 'Android 13 or later · 12 GB RAM',
      specNote: 'Based on devices that run Genshin Impact and Wuthering Waves smoothly. Free, and a fan project not affiliated with HoYoverse or Kuro Games.',
      guide: 'Installation guide', andGuide: 'Installing on Android',
      a1t: 'Download the APK', a1d: 'Get the APK file with the button above. It comes from GitHub, not the Play Store.',
      a2t: 'Allow "unknown apps"', a2d: 'When you open the file, Android blocks the install. Tap "Settings", allow this source, then come back and install.',
      a3t: 'Play Protect warning', a3d: 'If it says the app is not verified, tap "More details" → "Install anyway". The wording differs a little by device.',
      a4t: 'Allow permissions', a4d: 'Open Byeolji and allow "Display over other apps" and notifications. Notifications tell you if Byeolji gets closed, for example when memory runs low.',
      a5t: 'Turn on live tracking', a5d: 'Tap "Live tracking" at the top right and choose "Share one app → Genshin Impact" in the share dialog. The screen is used only on your device and never sent anywhere.',
      winTab: 'Windows install guide', andTab: 'Android install guide', sDone: 'Download complete', sOpen: 'Open', sUnknown: 'Install unknown apps', sAllow: 'Allow from this source', sPP: 'Play Protect', sPPmsg: 'This app is not verified', sMore: 'More details', sAnyway: '→ Install anyway', sOverlay: 'Display over other apps', sNotif: 'Notifications', sShareQ: 'Start sharing with Byeolji?', sOneApp: 'Share one app', sGenshin: '→ Genshin Impact', sNext: 'Next' },
    ja: { download: 'ダウンロード', title: 'ダウンロード', winBtn: 'Windows版をダウンロード', soon: '準備中', andBtn: 'APKをダウンロード',
      min: '最低動作環境', rec: '推奨動作環境', winMin: 'Windows 10 64ビット（2004以降）· RAM 8GB', winRec: 'Windows 11 64ビット · RAM 16GB',
      andMin: 'Android 11 · RAM 8GB', andRec: 'Android 13以降 · RAM 12GB',
      specNote: '原神・鳴潮が快適に動く端末が基準です。無料で、HoYoverse・Kuro Gamesとは無関係のファンプロジェクトです。',
      guide: 'インストールガイド', andGuide: 'Androidへのインストール',
      a1t: 'APKをダウンロード', a1d: '上のボタンからAPKファイルを入手します。Playストアではなく、GitHubから配布しています。',
      a2t: '「提供元不明のアプリ」を許可', a2d: 'ファイルを開くとインストールがブロックされます。「設定」でこの提供元を許可してから戻ってインストールしてください。',
      a3t: 'Play プロテクトの警告', a3d: '「確認されていないアプリ」と出たら「詳細」→「このままインストール」をタップします。表示は端末によって少し違います。',
      a4t: '権限を許可', a4d: 'Byeoljiを開き、「他のアプリの上に重ねて表示」と通知を許可します。通知は、メモリ不足などでByeoljiが終了したときのお知らせに使います。',
      a5t: 'リアルタイム追跡をオン', a5d: '右上の「リアルタイム追跡」をタップし、共有画面で「1つのアプリを共有 → 原神」を選びます。画面は端末の中だけで使い、外には送りません。',
      winTab: 'Windows インストールガイド', andTab: 'Android インストールガイド', sDone: 'ダウンロード完了', sOpen: '開く', sUnknown: '不明なアプリのインストール', sAllow: 'この提供元を許可', sPP: 'Play プロテクト', sPPmsg: '確認されていないアプリです', sMore: '詳細', sAnyway: '→ このままインストール', sOverlay: '他のアプリの上に重ねて表示', sNotif: '通知', sShareQ: 'Byeolji で共有を開始しますか?', sOneApp: '1つのアプリを共有', sGenshin: '→ 原神', sNext: '次へ' },
    zh: { download: '下载', title: '下载', winBtn: '下载 Windows 版', soon: '即将推出', andBtn: '下载 APK',
      min: '最低配置', rec: '推荐配置', winMin: 'Windows 10 64 位（2004 及以上）· 8GB 内存', winRec: 'Windows 11 64 位 · 16GB 内存',
      andMin: 'Android 11 · 8GB 内存', andRec: 'Android 13 及以上 · 12GB 内存',
      specNote: '以能流畅运行原神、鸣潮的设备为准。免费，与 HoYoverse、库洛游戏无关的粉丝项目。',
      guide: '安装指南', andGuide: '在安卓上安装',
      a1t: '下载 APK', a1d: '用上方按钮获取 APK 文件。文件来自 GitHub，而不是应用商店。',
      a2t: '允许"未知来源应用"', a2d: '打开文件时安卓会阻止安装。点"设置"允许此来源，然后返回安装。',
      a3t: 'Play 保护机制警告', a3d: '提示"未经验证的应用"时，点"详细信息"→"仍然安装"。不同设备的文字略有不同。',
      a4t: '允许权限', a4d: '打开 Byeolji，允许"显示在其他应用上层"和通知。通知用于在内存不足等原因导致 Byeolji 被关闭时提醒你。',
      a5t: '开启实时追踪', a5d: '点右上角的"实时追踪"，在共享窗口中选择"共享单个应用 → 原神"。画面只在设备内使用，不会发送出去。',
      winTab: 'Windows 安装指南', andTab: '安卓安装指南', sDone: '下载完成', sOpen: '打开', sUnknown: '安装未知应用', sAllow: '允许此来源', sPP: 'Play 保护机制', sPPmsg: '这是未经验证的应用', sMore: '详细信息', sAnyway: '→ 仍然安装', sOverlay: '显示在其他应用上层', sNotif: '通知', sShareQ: '要通过 Byeolji 开始共享吗?', sOneApp: '共享单个应用', sGenshin: '→ 原神', sNext: '下一步' },
    'zh-tw': { download: '下載', title: '下載', winBtn: '下載 Windows 版', soon: '即將推出', andBtn: '下載 APK',
      min: '最低配備', rec: '建議配備', winMin: 'Windows 10 64 位元（2004 以上）· 8GB 記憶體', winRec: 'Windows 11 64 位元 · 16GB 記憶體',
      andMin: 'Android 11 · 8GB 記憶體', andRec: 'Android 13 以上 · 12GB 記憶體',
      specNote: '以能流暢執行原神、鳴潮的裝置為準。免費，與 HoYoverse、庫洛遊戲無關的粉絲專案。',
      guide: '安裝指南', andGuide: '在 Android 上安裝',
      a1t: '下載 APK', a1d: '用上方按鈕取得 APK 檔案。檔案來自 GitHub，而不是 Play 商店。',
      a2t: '允許「不明的應用程式」', a2d: '開啟檔案時 Android 會阻止安裝。點「設定」允許此來源，然後返回安裝。',
      a3t: 'Play 安全防護警告', a3d: '提示「未經驗證的應用程式」時，點「更多詳細資料」→「仍要安裝」。不同裝置的文字略有不同。',
      a4t: '允許權限', a4d: '開啟 Byeolji，允許「顯示在其他應用程式上層」和通知。通知用於在記憶體不足等原因導致 Byeolji 被關閉時提醒你。',
      a5t: '開啟即時追蹤', a5d: '點右上角的「即時追蹤」，在分享視窗中選擇「分享單一應用程式 → 原神」。畫面只在裝置內使用，不會傳送出去。',
      winTab: 'Windows 安裝指南', andTab: 'Android 安裝指南', sDone: '下載完成', sOpen: '開啟', sUnknown: '安裝不明的應用程式', sAllow: '允許這個來源的應用程式', sPP: 'Play 安全防護', sPPmsg: '這是未經驗證的應用程式', sMore: '更多詳細資料', sAnyway: '→ 仍要安裝', sOverlay: '顯示在其他應用程式上層', sNotif: '通知', sShareQ: '要透過 Byeolji 開始分享嗎？', sOneApp: '分享單一應用程式', sGenshin: '→ 原神', sNext: '下一步' },
    pt: { download: 'Baixar', title: 'Baixar', winBtn: 'Baixar para Windows', soon: 'Em breve', andBtn: 'Baixar APK',
      min: 'Mínimo', rec: 'Recomendado', winMin: 'Windows 10 64 bits (2004 ou mais novo) · 8 GB de RAM', winRec: 'Windows 11 64 bits · 16 GB de RAM',
      andMin: 'Android 11 · 8 GB de RAM', andRec: 'Android 13 ou mais novo · 12 GB de RAM',
      specNote: 'Com base em aparelhos que rodam Genshin Impact e Wuthering Waves sem travar. Grátis; projeto de fã sem vínculo com a HoYoverse nem com a Kuro Games.',
      guide: 'Guia de instalação', andGuide: 'Instalar no Android',
      a1t: 'Baixe o APK', a1d: 'Baixe o arquivo APK pelo botão acima. Ele vem do GitHub, não da Play Store.',
      a2t: 'Permita "apps desconhecidos"', a2d: 'Ao abrir o arquivo, o Android bloqueia a instalação. Toque em "Configurações", permita esta fonte e volte para instalar.',
      a3t: 'Aviso do Play Protect', a3d: 'Se aparecer que o app não foi verificado, toque em "Mais detalhes" → "Instalar mesmo assim". O texto muda um pouco conforme o aparelho.',
      a4t: 'Conceda as permissões', a4d: 'Abra o Byeolji e permita "Sobrepor a outros apps" e as notificações. As notificações avisam se o Byeolji for fechado, por exemplo por falta de memória.',
      a5t: 'Ligue o rastreamento ao vivo', a5d: 'Toque em "Rastreamento ao vivo" no canto superior direito e escolha "Compartilhar um app → Genshin Impact". A tela é usada só no seu aparelho e nunca é enviada.',
      winTab: 'Guia para Windows', andTab: 'Guia para Android', sDone: 'Download concluído', sOpen: 'Abrir', sUnknown: 'Instalar apps desconhecidos', sAllow: 'Permitir desta fonte', sPP: 'Play Protect', sPPmsg: 'Este app não foi verificado', sMore: 'Mais detalhes', sAnyway: '→ Instalar mesmo assim', sOverlay: 'Sobrepor a outros apps', sNotif: 'Notificações', sShareQ: 'Começar a compartilhar com o Byeolji?', sOneApp: 'Compartilhar um app', sGenshin: '→ Genshin Impact', sNext: 'Próximo' },
    ru: { download: 'Скачать', title: 'Скачать', winBtn: 'Скачать для Windows', soon: 'Скоро', andBtn: 'Скачать APK',
      min: 'Минимум', rec: 'Рекомендуется', winMin: 'Windows 10 64-бит (2004 или новее) · 8 ГБ ОЗУ', winRec: 'Windows 11 64-бит · 16 ГБ ОЗУ',
      andMin: 'Android 11 · 8 ГБ ОЗУ', andRec: 'Android 13 или новее · 12 ГБ ОЗУ',
      specNote: 'Для устройств, на которых Genshin Impact и Wuthering Waves работают плавно. Бесплатно; фанатский проект, не связанный с HoYoverse и Kuro Games.',
      guide: 'Как установить', andGuide: 'Установка на Android',
      a1t: 'Скачайте APK', a1d: 'Скачайте APK-файл кнопкой выше. Он размещён на GitHub, а не в Play Маркете.',
      a2t: 'Разрешите «неизвестные приложения»', a2d: 'При открытии файла Android заблокирует установку. Нажмите «Настройки», разрешите этот источник, вернитесь и установите.',
      a3t: 'Предупреждение Play Защиты', a3d: 'Если появится «Приложение не проверено», нажмите «Подробнее» → «Всё равно установить». Текст немного отличается на разных устройствах.',
      a4t: 'Разрешения', a4d: 'Откройте Byeolji и разрешите «Поверх других приложений» и уведомления. Уведомления сообщат, если Byeolji закроется, например из-за нехватки памяти.',
      a5t: 'Включите отслеживание', a5d: 'Нажмите «Отслеживание» вверху справа и в окне показа экрана выберите «Показать одно приложение → Genshin Impact». Экран используется только на устройстве и никуда не отправляется.',
      winTab: 'Установка на Windows', andTab: 'Установка на Android', sDone: 'Скачивание завершено', sOpen: 'Открыть', sUnknown: 'Установка неизвестных приложений', sAllow: 'Разрешить из этого источника', sPP: 'Play Защита', sPPmsg: 'Приложение не проверено', sMore: 'Подробнее', sAnyway: '→ Всё равно установить', sOverlay: 'Поверх других приложений', sNotif: 'Уведомления', sShareQ: 'Начать показ экрана в Byeolji?', sOneApp: 'Показать одно приложение', sGenshin: '→ Genshin Impact', sNext: 'Далее' },
    id: { download: 'Unduh', title: 'Unduh', winBtn: 'Unduh untuk Windows', soon: 'Segera hadir', andBtn: 'Unduh APK',
      min: 'Minimum', rec: 'Disarankan', winMin: 'Windows 10 64-bit (2004 atau lebih baru) · RAM 8 GB', winRec: 'Windows 11 64-bit · RAM 16 GB',
      andMin: 'Android 11 · RAM 8 GB', andRec: 'Android 13 atau lebih baru · RAM 12 GB',
      specNote: 'Berdasarkan perangkat yang lancar menjalankan Genshin Impact dan Wuthering Waves. Gratis, proyek penggemar yang tidak berafiliasi dengan HoYoverse maupun Kuro Games.',
      guide: 'Panduan instalasi', andGuide: 'Instal di Android',
      a1t: 'Unduh APK', a1d: 'Unduh file APK dengan tombol di atas. File ini dari GitHub, bukan Play Store.',
      a2t: 'Izinkan "aplikasi tidak dikenal"', a2d: 'Saat membuka file, Android memblokir instalasi. Ketuk "Setelan", izinkan sumber ini, lalu kembali dan instal.',
      a3t: 'Peringatan Play Protect', a3d: 'Kalau muncul "aplikasi belum diverifikasi", ketuk "Detail lainnya" → "Tetap instal". Tulisannya sedikit beda di tiap perangkat.',
      a4t: 'Izinkan akses', a4d: 'Buka Byeolji lalu izinkan "Tampilkan di atas aplikasi lain" dan notifikasi. Notifikasi dipakai untuk memberi tahu kalau Byeolji tertutup, misalnya karena memori penuh.',
      a5t: 'Nyalakan pelacakan langsung', a5d: 'Ketuk "Pelacakan langsung" di kanan atas, lalu pilih "Bagikan satu aplikasi → Genshin Impact" di jendela berbagi. Layar hanya dipakai di perangkat dan tidak dikirim ke mana pun.',
      winTab: 'Panduan instal Windows', andTab: 'Panduan instal Android', sDone: 'Unduhan selesai', sOpen: 'Buka', sUnknown: 'Instal aplikasi tidak dikenal', sAllow: 'Izinkan dari sumber ini', sPP: 'Play Protect', sPPmsg: 'Aplikasi belum diverifikasi', sMore: 'Detail lainnya', sAnyway: '→ Tetap instal', sOverlay: 'Tampilkan di atas aplikasi lain', sNotif: 'Notifikasi', sShareQ: 'Mulai berbagi dengan Byeolji?', sOneApp: 'Bagikan satu aplikasi', sGenshin: '→ Genshin Impact', sNext: 'Berikutnya' },
    es: { download: 'Descargar', title: 'Descargar', winBtn: 'Descargar para Windows', soon: 'Próximamente', andBtn: 'Descargar APK',
      min: 'Mínimo', rec: 'Recomendado', winMin: 'Windows 10 de 64 bits (2004 o posterior) · 8 GB de RAM', winRec: 'Windows 11 de 64 bits · 16 GB de RAM',
      andMin: 'Android 11 · 8 GB de RAM', andRec: 'Android 13 o posterior · 12 GB de RAM',
      specNote: 'Según dispositivos que ejecutan Genshin Impact y Wuthering Waves con fluidez. Gratis; proyecto de fans sin relación con HoYoverse ni Kuro Games.',
      guide: 'Guía de instalación', andGuide: 'Instalar en Android',
      a1t: 'Descarga el APK', a1d: 'Descarga el archivo APK con el botón de arriba. Viene de GitHub, no de Play Store.',
      a2t: 'Permite "apps desconocidas"', a2d: 'Al abrir el archivo, Android bloquea la instalación. Toca "Ajustes", permite este origen y vuelve para instalar.',
      a3t: 'Aviso de Play Protect', a3d: 'Si dice que la app no está verificada, toca "Más detalles" → "Instalar de todas formas". El texto cambia un poco según el dispositivo.',
      a4t: 'Permite los permisos', a4d: 'Abre Byeolji y permite "Mostrar sobre otras apps" y las notificaciones. Las notificaciones te avisan si Byeolji se cierra, por ejemplo por falta de memoria.',
      a5t: 'Activa el seguimiento en vivo', a5d: 'Toca "Seguimiento en vivo" arriba a la derecha y elige "Compartir una app → Genshin Impact". La pantalla solo se usa en tu dispositivo y nunca se envía.',
      winTab: 'Guía para Windows', andTab: 'Guía para Android', sDone: 'Descarga completa', sOpen: 'Abrir', sUnknown: 'Instalar apps desconocidas', sAllow: 'Permitir de este origen', sPP: 'Play Protect', sPPmsg: 'Esta app no está verificada', sMore: 'Más detalles', sAnyway: '→ Instalar de todas formas', sOverlay: 'Mostrar sobre otras apps', sNotif: 'Notificaciones', sShareQ: '¿Empezar a compartir con Byeolji?', sOneApp: 'Compartir una app', sGenshin: '→ Genshin Impact', sNext: 'Siguiente' },
  };
  const ko = {};
  document.querySelectorAll('[data-t]').forEach((el) => { ko[el.dataset.t] = el.textContent; });
  ko.andBtn = 'Android용 내려받기 (APK)';
  const tabs = { win: ['tab-win', 'install'], and: ['tab-and', 'and-guide'] };
  function showGuide(which) {
    for (const [k, [tab, panel]] of Object.entries(tabs)) {
      document.getElementById(tab).setAttribute('aria-selected', String(k === which));
      document.getElementById(panel).hidden = k !== which;
    }
  }
  document.getElementById('tab-win').addEventListener('click', () => showGuide('win'));
  document.getElementById('tab-and').addEventListener('click', () => showGuide('and'));
  if (location.hash === '#android' || /Android/i.test(navigator.userAgent)) showGuide('and');
  const tr = (k) => (S[window.byeoljiLang] || {})[k] ?? ko[k];
  let apk = false;
  const apply = () => {
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
    document.getElementById('and-label').textContent = tr(apk ? 'andBtn' : 'soon');
  };
  apply();
  document.addEventListener('langchange', apply);

  // 최신 릴리스에서 설치 파일(exe)·APK 찾아 버튼 연결. APK 가 아직 없으면 준비 중 그대로
  fetch('https://api.github.com/repos/juan-hong/Byeolji/releases/latest')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const v = String(rel.tag_name || '').replace(/^v/i, '');
      const mb = (a) => Math.round(a.size / 1048576);
      const exe = (rel.assets || []).find((a) => /\.exe$/i.test(a.name));
      if (exe) {
        document.getElementById('win-dl').href = exe.browser_download_url;
        document.getElementById('win-ver').textContent = `v${v} · ${mb(exe)}MB`;
      }
      const a = (rel.assets || []).find((x) => /\.apk$/i.test(x.name));
      if (a) {
        apk = true;
        const btn = document.getElementById('and-dl');
        btn.href = a.browser_download_url;
        btn.classList.remove('off');
        btn.removeAttribute('aria-disabled');
        document.getElementById('and-ver').textContent = `v${v} · ${mb(a)}MB`;
        apply();
      }
    })
    .catch(() => {});
})();

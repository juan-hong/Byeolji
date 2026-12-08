"""언어별 주소(/en/, /ja/ ...) 페이지 만들기. 검색엔진이 언어마다 따로 보게 함.

원본(한국어, 루트)을 고친 뒤 다시 실행: python tools/lang_pages.py
- 복사본마다 html lang, 제목, 설명, 대표 주소(canonical), og, hreflang 을 그 언어로
- <meta name="byeolji-lang"> 로 페이지 언어를 알려 줌 (i18n.js, map.js 가 먼저 봄)
- 안쪽 링크(/, /download/, /genshin/map/, /wuwa/map/, /account/)는 같은 언어 주소로
- 원본에도 hreflang 을 넣음. sitemap.xml 도 다시 씀
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://byeolji.app'
LANGS = ['ko', 'en', 'ja', 'zh', 'zh-tw', 'pt', 'ru', 'id', 'es']
HTML_LANG = {'zh': 'zh-CN', 'zh-tw': 'zh-TW', 'pt': 'pt-BR'}
HREFLANG = {'zh': 'zh-Hans', 'zh-tw': 'zh-Hant'}
# 게임별 언어 (앱 games/<게임>/game.json languages 와 같게). 명조는 게임에 ru·id 번역이 없어서 그 주소를 안 만듦
# 빠진 언어로 들어오면 _redirects 가 영어 주소로 보냄
PAGE_LANGS = {'/wuwa/map/': [l for l in LANGS if l not in ('ru', 'id')]}

def langs_of(page):
    return PAGE_LANGS.get(page, LANGS)
PAGES = ['/', '/download/', '/guide/', '/about/', '/genshin/map/', '/wuwa/map/', '/account/']

# 페이지별 제목·설명 (ko 는 원본 그대로)
META = {
 '/': {
  'en': ('Byeolji · Game helper overlay', 'Byeolji: an all-in-one game helper overlay that puts resource maps on top of your game, plus interactive web maps. Your progress stays in sync across web, PC and Android with one account.'),
  'ja': ('Byeolji · ゲーム補助オーバーレイ', 'Byeolji: ゲームの上に資源マップを重ねる総合ゲーム補助オーバーレイと Web マップ。Web・PC・Android どこでも同じアカウントで記録が続きます。'),
  'zh': ('Byeolji · 游戏辅助叠加工具', 'Byeolji: 把资源地图叠加在游戏上的综合游戏辅助叠加工具和网页地图。网页、电脑、安卓都能用同一账号同步记录。'),
  'zh-tw': ('Byeolji · 遊戲輔助疊加工具', 'Byeolji：把資源地圖疊加在遊戲上的綜合遊戲輔助工具和網頁地圖。網頁、電腦、Android 都能用同一個帳號同步紀錄。'),
  'pt': ('Byeolji · Overlay de ajuda para jogos', 'Byeolji: um overlay de ajuda para jogos completo que coloca mapas de recursos sobre o seu jogo, além de mapas web. Seu progresso fica sincronizado entre web, PC e Android com uma conta.'),
  'ru': ('Byeolji · игровой помощник-оверлей', 'Byeolji: универсальный игровой помощник-оверлей с картами ресурсов поверх игры и веб-карты. Прогресс синхронизируется между вебом, ПК и Android одним аккаунтом.'),
  'id': ('Byeolji · Overlay bantuan game', 'Byeolji: overlay bantuan game serbaguna yang menampilkan peta sumber daya di atas game, plus peta web. Progres tersinkron di web, PC, dan Android dengan satu akun.'),
  'es': ('Byeolji · Overlay de ayuda para juegos', 'Byeolji: un overlay de ayuda para juegos todo en uno que pone mapas de recursos sobre tu juego, más mapas web. Tu progreso se sincroniza entre web, PC y Android con una cuenta.'),
 },
 '/guide/': {
  'en': ('Byeolji · How to use', 'How to use Byeolji: the Genshin Impact and Wuthering Waves PC overlay (Windows) and the Android app. Open the map, pick resources, mark spots collected, hotkeys, floating and live tracking modes, account sync.'),
  'ja': ('Byeolji · 使い方', 'Byeolji の使い方: 原神・鳴潮PCオーバーレイ(Windows)とAndroidアプリ。地図を開く、素材を選ぶ、入手済みにする、ショートカット、フローティング・リアルタイム追跡、アカウント同期。'),
  'zh': ('Byeolji · 使用方法', 'Byeolji 使用方法：原神、鸣潮电脑叠加工具(Windows)和安卓应用。打开地图、选择资源、标记已获得、快捷键、悬浮窗与实时追踪、账号同步。'),
  'zh-tw': ('Byeolji · 使用方法', 'Byeolji 使用方法：原神、鳴潮電腦疊加工具（Windows）和 Android 應用程式。開啟地圖、選擇資源、標記已取得、快捷鍵、懸浮窗與即時追蹤、帳號同步。'),
  'pt': ('Byeolji · Como usar', 'Como usar o Byeolji: o overlay de Genshin Impact e Wuthering Waves para PC (Windows) e o app para Android. Abrir o mapa, escolher recursos, marcar o que coletou, atalhos, modos flutuante e ao vivo, sincronização.'),
  'ru': ('Byeolji · Как пользоваться', 'Как пользоваться Byeolji: оверлей Genshin Impact и Wuthering Waves для ПК (Windows) и приложение для Android. Карта, выбор ресурсов, отметки, горячие клавиши, плавающее окно и отслеживание, синхронизация.'),
  'id': ('Byeolji · Cara pakai', 'Cara pakai Byeolji: overlay Genshin Impact dan Wuthering Waves untuk PC (Windows) dan aplikasi Android. Buka peta, pilih sumber daya, tandai yang diambil, pintasan, mode mengambang dan pelacakan langsung, sinkron akun.'),
  'es': ('Byeolji · Cómo se usa', 'Cómo usar Byeolji: el overlay de Genshin Impact y Wuthering Waves para PC (Windows) y la app de Android. Abrir el mapa, elegir recursos, marcar lo recogido, atajos, modos flotante y en vivo, sincronización.'),
 },
 '/download/': {
  'en': ('Byeolji · Download', 'Download Byeolji: the Genshin Impact and Wuthering Waves map overlay for Windows and the Genshin Android app (beta), with requirements and install guides.'),
  'ja': ('Byeolji · ダウンロード', 'Byeolji のダウンロード: Windows 用の原神・鳴潮マップオーバーレイと原神 Android アプリ(ベータ)、推奨スペックとインストールガイド。'),
  'zh': ('Byeolji · 下载', '下载 Byeolji: Windows 版原神、鸣潮地图叠加工具和原神安卓应用(测试版)，以及配置要求和安装指南。'),
  'zh-tw': ('Byeolji · 下載', '下載 Byeolji：Windows 版原神、鳴潮地圖疊加工具和原神 Android 應用程式（測試版），以及配備需求和安裝指南。'),
  'pt': ('Byeolji · Baixar', 'Baixe o Byeolji: o overlay de mapa de Genshin Impact e Wuthering Waves para Windows e o app de Genshin para Android (beta), com requisitos e guias de instalação.'),
  'ru': ('Byeolji · Скачать', 'Скачать Byeolji: оверлей карты Genshin Impact и Wuthering Waves для Windows и приложение Genshin для Android (бета), требования и инструкции по установке.'),
  'id': ('Byeolji · Unduh', 'Unduh Byeolji: overlay peta Genshin Impact dan Wuthering Waves untuk Windows dan aplikasi Android Genshin (beta), dengan spesifikasi dan panduan instalasi.'),
  'es': ('Byeolji · Descargar', 'Descarga Byeolji: la superposición del mapa de Genshin Impact y Wuthering Waves para Windows y la app de Genshin para Android (beta), con requisitos y guías de instalación.'),
 },
 '/genshin/map/': {
  'en': ('Byeolji Map · Genshin Impact interactive map', 'Genshin Impact resource map. Find chests, oculi, local specialties and more, and check off what you collect in sync with the Byeolji PC and Android apps.'),
  'ja': ('Byeolji マップ · 原神インタラクティブマップ', '原神の資源マップ。宝箱・神瞳・特産品などの場所を確認し、獲得したところをチェックすると Byeolji の PC・Android アプリと同期されます。'),
  'zh': ('Byeolji 地图 · 原神互动地图', '原神资源地图。查看宝箱、神瞳、特产等位置，标记已获取的地点，与 Byeolji 电脑版和安卓版同步。'),
  'zh-tw': ('Byeolji 地圖 · 原神互動地圖', '原神資源地圖。查看寶箱、神瞳、區域特產等位置，標記已收集的地點，與 Byeolji 電腦版和 Android 版同步。'),
  'pt': ('Mapa Byeolji · Mapa interativo de Genshin Impact', 'Mapa de recursos de Genshin Impact. Encontre baús, Anemoculus, Geoculus, especialidades da área e mais, e marque o que coletou em sincronia com os apps do Byeolji para PC e Android.'),
  'ru': ('Карта Byeolji · интерактивная карта Genshin Impact', 'Карта ресурсов Genshin Impact: сундуки, окулусы, местные диковинки и многое другое. Отмечайте собранное — синхронизация с приложениями Byeolji для ПК и Android.'),
  'id': ('Peta Byeolji · Peta interaktif Genshin Impact', 'Peta sumber daya Genshin Impact. Lihat lokasi peti, oculus, spesialisasi lokal, dan lainnya, lalu tandai yang sudah dikumpulkan, tersinkron dengan aplikasi PC dan Android Byeolji.'),
  'es': ('Mapa Byeolji · Mapa interactivo de Genshin Impact', 'Mapa de recursos de Genshin Impact. Encuentra cofres, óculos, especialidades locales y más, y marca lo que recojas sincronizado con las apps de Byeolji para PC y Android.'),
 },
 '/wuwa/map/': {
  'en': ('Byeolji Map · Wuthering Waves interactive map (beta)', 'Wuthering Waves resource map (beta). Find supply chests, tidal heritages, sonance caskets, collectibles and more, and check off what you collect in sync with the Byeolji PC app.'),
  'ja': ('Byeolji マップ · 鳴潮インタラクティブマップ(ベータ)', '鳴潮の資源マップ(ベータ)。宝箱・潮汐の贈物・音匣・採集物などの場所を確認し、獲得したところをチェックすると Byeolji の PC アプリと同期されます。'),
  'zh': ('Byeolji 地图 · 鸣潮互动地图(测试版)', '鸣潮资源地图(测试版)。查看宝箱、潮汐之遗、声匣、采集物等位置，标记已获取的地点，与 Byeolji 电脑版同步。'),
  'zh-tw': ('Byeolji 地圖 · 鳴潮互動地圖（測試版）', '鳴潮資源地圖（測試版）。查看寶箱、潮汐之遺、聲匣、採集物等位置，標記已收集的地點，與 Byeolji 電腦版同步。'),
  'pt': ('Mapa Byeolji · Mapa interativo de Wuthering Waves (beta)', 'Mapa de recursos de Wuthering Waves (beta). Encontre baús, Patrimônios das Marés, Cubos Ressonantes, coletáveis e mais, e marque o que coletou em sincronia com o app do Byeolji para PC.'),
  'ru': ('Карта Byeolji · интерактивная карта Wuthering Waves (бета)', 'Карта ресурсов Wuthering Waves (бета): сундуки, наследия прилива, звуковые шкатулки, сбор и многое другое. Отмечайте собранное — синхронизация с приложением Byeolji для ПК.'),
  'id': ('Peta Byeolji · Peta interaktif Wuthering Waves (beta)', 'Peta sumber daya Wuthering Waves (beta). Lihat lokasi peti, tidal heritage, sonance casket, bahan kumpulan, dan lainnya, lalu tandai yang sudah dikumpulkan, tersinkron dengan aplikasi PC Byeolji.'),
  'es': ('Mapa Byeolji · Mapa interactivo de Wuthering Waves (beta)', 'Mapa de recursos de Wuthering Waves (beta). Encuentra cofres, legados de marea, cajas sonoras, recolectables y más, y marca lo que recojas sincronizado con la app de Byeolji para PC.'),
 },
 '/about/': {
  'en': ('Byeolji · About & FAQ', 'About Byeolji and FAQ: resource maps for Genshin Impact and Wuthering Waves, the Windows and Android overlay apps, cost, account safety, progress sync and contact.'),
  'ja': ('Byeolji · 紹介・よくある質問', 'Byeolji の紹介とよくある質問：原神・鳴潮の素材マップ、Windows・Android オーバーレイアプリ、料金、アカウントの安全、記録の同期、お問い合わせ。'),
  'zh': ('Byeolji · 介绍与常见问题', 'Byeolji 介绍与常见问题：原神、鸣潮资源地图，Windows 与安卓悬浮窗应用，费用、账号安全、记录同步和联系方式。'),
  'zh-tw': ('Byeolji · 介紹與常見問題', 'Byeolji 介紹與常見問題：原神、鳴潮資源地圖，Windows 與 Android 懸浮窗應用程式，費用、帳號安全、紀錄同步和聯絡方式。'),
  'pt': ('Byeolji · Sobre e perguntas frequentes', 'Sobre o Byeolji e perguntas frequentes: mapas de recursos de Genshin Impact e Wuthering Waves, apps de sobreposição para Windows e Android, custo, segurança da conta, sincronização e contato.'),
  'ru': ('Byeolji · О проекте и FAQ', 'О Byeolji и частые вопросы: карты ресурсов Genshin Impact и Wuthering Waves, оверлей для Windows и Android, стоимость, безопасность аккаунта, синхронизация и контакты.'),
  'id': ('Byeolji · Tentang & FAQ', 'Tentang Byeolji dan FAQ: peta sumber daya Genshin Impact dan Wuthering Waves, aplikasi overlay Windows dan Android, biaya, keamanan akun, sinkronisasi progres, dan kontak.'),
  'es': ('Byeolji · Acerca de y preguntas frecuentes', 'Acerca de Byeolji y preguntas frecuentes: mapas de recursos de Genshin Impact y Wuthering Waves, apps superpuestas para Windows y Android, coste, seguridad de la cuenta, sincronización y contacto.'),
 },
 '/account/': {
  'en': ('Byeolji · My page', 'Byeolji my page: sign in to see your collection progress for Genshin Impact and Wuthering Waves by region and category, achievements and favorites. Your records follow you across web, PC and Android.'),
  'ja': ('Byeolji · マイページ', 'Byeolji マイページ: ログインして原神・鳴潮の獲得の進行状況を地域別・分類別に、実績とお気に入りまでひと目で確認。Web・PC・Android の記録がつながります。'),
  'zh': ('Byeolji · 个人主页', 'Byeolji 个人主页：登录后可一眼查看原神、鸣潮按地区和分类的获取进度、成就和收藏。网页、电脑、安卓的记录互通。'),
  'zh-tw': ('Byeolji · 個人頁面', 'Byeolji 個人頁面：登入後可一眼查看原神、鳴潮依地區和分類的收集進度、成就和收藏。網頁、電腦、Android 的紀錄互通。'),
  'pt': ('Byeolji · Minha página', 'Minha página do Byeolji: entre na conta para ver seu progresso de Genshin Impact e Wuthering Waves por região e categoria, conquistas e favoritos. Seus registros te acompanham na web, no PC e no Android.'),
  'ru': ('Byeolji · Мой профиль', 'Профиль Byeolji: войдите, чтобы видеть прогресс сбора в Genshin Impact и Wuthering Waves по регионам и категориям, достижения и избранное. Записи синхронизируются между вебом, ПК и Android.'),
  'id': ('Byeolji · Halaman saya', 'Halaman saya Byeolji: masuk untuk melihat progres pengumpulan Genshin Impact dan Wuthering Waves per wilayah dan kategori, pencapaian, dan favorit. Catatan tersambung di web, PC, dan Android.'),
  'es': ('Byeolji · Mi página', 'Mi página de Byeolji: inicia sesión para ver tu progreso de Genshin Impact y Wuthering Waves por región y categoría, logros y favoritos. Tus registros te siguen en web, PC y Android.'),
 },
}

def url(lang, page):
    return SITE + ('' if lang == 'ko' else '/' + lang) + page

def alternates(page):
    out = [f'<link rel="alternate" hreflang="{HREFLANG.get(l, l)}" href="{url(l, page)}">' for l in langs_of(page)]
    out.append(f'<link rel="alternate" hreflang="x-default" href="{url("ko", page)}">')
    return '\n'.join(out)

def src_path(page):
    return os.path.join(ROOT, page.strip('/').replace('/', os.sep), 'index.html') if page != '/' else os.path.join(ROOT, 'index.html')

MARK_A = '<!-- lang-pages:alternates -->'
MARK_B = '<!-- /lang-pages:alternates -->'

def with_alternates(s, page):
    s = re.sub(re.escape(MARK_A) + r'.*?' + re.escape(MARK_B) + r'\n?', '', s, flags=re.S)
    block = f'{MARK_A}\n{alternates(page)}\n{MARK_B}\n'
    return re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + block, s, count=1)

from page_text import TEXT
PT_A, PT_B = '<!-- page-text -->', '<!-- /page-text -->'

def with_text(s, page, lang):
    """<!-- page-text --> 자리에 그 언어 본문 (tools/page_text.py)"""
    if PT_A not in s:
        return s
    body = TEXT[page][lang].strip('\n')
    return re.sub(re.escape(PT_A) + r'.*?' + re.escape(PT_B), lambda m: PT_A + '\n' + body + '\n' + PT_B, s, count=1, flags=re.S)

def set_attr(s, pattern, value):
    s2, n = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), s, count=1)
    return s2

for page in PAGES:
    path = src_path(page)
    src = open(path, encoding='utf-8').read()
    assert '<link rel="canonical"' in src, page
    # 원본: hreflang 만
    src = with_alternates(src, page)
    src = with_text(src, page, 'ko')
    open(path, 'w', encoding='utf-8', newline='').write(src)
    for lang in langs_of(page)[1:]:
        title, desc = META[page][lang]
        s = with_text(src, page, lang)
        s = re.sub(r'<html lang="ko"', f'<html lang="{HTML_LANG.get(lang, lang)}"', s, count=1)
        s = re.sub(r'<title>[^<]*</title>', f'<title>{title}</title>', s, count=1)
        s = set_attr(s, r'(<meta name="description" content=")[^"]*(")', desc)
        s = set_attr(s, r'(<meta property="og:title" content=")[^"]*(")', title)
        s = set_attr(s, r'(<meta property="og:description" content=")[^"]*(")', desc)
        s = set_attr(s, r'(<meta property="og:url" content=")[^"]*(")', url(lang, page))
        s = set_attr(s, r'(<link rel="canonical" href=")[^"]*(")', url(lang, page))
        # 페이지 언어 알림 (charset 바로 뒤)
        s = s.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<meta name="byeolji-lang" content="{lang}">', 1)
        # 안쪽 페이지 링크는 같은 언어로
        for p in PAGES:
            to = lang if lang in langs_of(p) else 'en'
            s = s.replace(f'href="{p}"', f'href="/{to}{p}"')
        # (base 는 링크 바꾼 뒤에 넣어야 언어 주소로 안 바뀜)
        if page != '/':
            s = s.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<base href="{page}">', 1)
        out = os.path.join(ROOT, lang, page.strip('/').replace('/', os.sep), 'index.html') if page != '/' else os.path.join(ROOT, lang, 'index.html')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        head = f'<!-- 자동 생성 (tools/lang_pages.py). 직접 고치지 말고 원본을 고친 뒤 다시 실행 -->\n'
        open(out, 'w', encoding='utf-8', newline='').write(s.replace('<!doctype html>\n', '<!doctype html>\n' + head, 1))

# sitemap. 마이페이지는 로그인 화면뿐이라 뺌 (noindex, 광고 없음)
NO_INDEX = {'/account/'}
items = []
for page in PAGES:
    if page in NO_INDEX:
        continue
    links = '\n'.join(f'    <xhtml:link rel="alternate" hreflang="{HREFLANG.get(l, l)}" href="{url(l, page)}"/>' for l in langs_of(page))
    links += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url("ko", page)}"/>'
    for l in langs_of(page):
        items.append(f'  <url>\n    <loc>{url(l, page)}</loc>\n{links}\n  </url>')
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n').write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + '\n'.join(items) + '\n</urlset>\n')
print('ok', sum(len(langs_of(p)) - 1 for p in PAGES), 'pages')

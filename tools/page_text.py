"""페이지 본문 (언어별 정적 HTML). tools/lang_pages.py 가 <!-- page-text --> 자리에 넣음.

지도 페이지는 지도 아래 설명, /about/ 은 소개·자주 묻는 질문. 검색·광고 심사용으로 HTML 에 바로 들어가야 해서 JS 번역이 아님.
명조 지도는 ru·id 없음 (PAGE_LANGS).
"""

TEXT = {'/genshin/map/': {}, '/wuwa/map/': {}, '/about/': {}}

TEXT['/genshin/map/']['ko'] = '''
<h2>원신 인터랙티브 지도</h2>
<p>별지 원신 지도는 테이바트 전역의 자원과 보물상자, 신의 눈동자, 몬스터 위치를 한 화면에서 찾아볼 수 있는 무료 웹 지도입니다. 지금 <b>14개 지역</b>, <b>769가지 분류</b>, <b>10만 5천여 곳</b>의 위치가 들어 있습니다. 설치 없이 브라우저에서 바로 쓸 수 있고, PC와 휴대폰 어디서든 열립니다.</p>
<h3>지원 지역</h3>
<p>몬드, 리월, 이나즈마, 수메르, 폰타인, 나타, 노드크라이, 스네즈나야와 함께 연하궁, 층암거연, 신성한 산, 지난날, 공간의 신전, 서리달 같은 지하·특수 지역도 지원합니다. 패널 위쪽 지역 메뉴에서 고르면 그 지역 지도만 보입니다.</p>
<h3>찾을 수 있는 것</h3>
<ul>
<li>지역 요소: 일곱 신상, 순간이동 포인트 등</li>
<li>모험 콘텐츠: 보물상자, 신의 눈동자, 비경, 도전 등</li>
<li>특산물·광물·목재·식자재·물고기 등 캐릭터 육성 재료</li>
<li>일반·정예 몬스터의 출현 위치</li>
<li>퍼즐 보물상자, 견문, 동물, 퀘스트 관련 지점</li>
</ul>
<h3>사용법</h3>
<ol>
<li>왼쪽 패널에서 보고 싶은 자원 카드를 눌러 켭니다. 여러 개를 같이 켤 수 있습니다.</li>
<li>지도에서 마커를 누르면 획득으로 표시됩니다. 다시 누르면 취소됩니다.</li>
<li>숫자가 붙은 마커는 여러 지점이 모인 것입니다. 누르면 그 자리로 확대됩니다.</li>
<li>카드의 별을 누르면 즐겨찾기에 모여서 자주 찾는 자원을 빨리 켤 수 있습니다.</li>
<li>설정에서 언어, 패널 크기, 글자 크기, 마커 크기, 테마를 바꿀 수 있습니다. "획득한 곳 숨기기"를 켜면 남은 곳만 보입니다.</li>
</ol>
<h3>기록 동기화</h3>
<p>로그인하면 획득 기록과 즐겨찾기가 계정에 저장되어 웹 지도, Windows 오버레이 앱, 안드로이드 앱이 같은 기록을 씁니다. 로그인하지 않아도 이 브라우저에 기록이 남습니다.</p>
<h3>게임 위에 바로 띄우기</h3>
<p>웹 지도와 게임 화면을 오가기 번거롭다면 별지 앱을 써 보세요. PC 앱은 게임 큰 지도 위에 마커를 겹쳐 보여 주고, 안드로이드 앱은 게임 위에 작은 지도 창을 띄우거나 실시간으로 위치를 따라갑니다. <a href="/download/">다운로드 페이지</a>에서 무료로 받을 수 있습니다.</p>
<p class="note">별지는 HoYoverse와 무관한 팬 프로젝트입니다. 게임 이름과 지도 그림의 권리는 HoYoverse에 있습니다. 더 궁금한 점은 <a href="/about/">소개·자주 묻는 질문</a>을 봐 주세요.</p>
'''

TEXT['/wuwa/map/']['ko'] = '''
<h2>명조: 워더링 웨이브 인터랙티브 지도</h2>
<p>별지 명조 지도는 솔라리스-3 곳곳의 보급 상자, 소리 유산, 돌파 재료, 몬스터 위치를 한 화면에서 찾는 무료 웹 지도입니다. 지금 <b>15개 지역</b>, <b>178가지 분류</b>, <b>2만 7백여 곳</b>이 들어 있습니다. 설치 없이 브라우저에서 바로 쓸 수 있습니다.</p>
<h3>지원 지역</h3>
<p>황룡, 리나시타, 몽주, 라하이 로이와 함께 테티스 지하, 리졸리 군도, 베오 해역, 아비놀륨, 일곱 언덕, 깊은 바다 실험장, 상귀스 사냥 평원, 로야 빙원, 어둠의 평원, 몽추천라, 금고 아래층 같은 세부 지역도 지원합니다.</p>
<h3>찾을 수 있는 것</h3>
<ul>
<li>탐색: 중추 비콘, 등급별 보급 상자, 소리 유산, 퍼즐 등</li>
<li>돌파 재료와 광석, 식물, 동물·식자재</li>
<li>몬스터와 전투 지점</li>
</ul>
<h3>사용법</h3>
<ol>
<li>왼쪽 패널에서 보고 싶은 자원 카드를 눌러 켭니다.</li>
<li>지도에서 마커를 누르면 획득으로 표시되고, 다시 누르면 취소됩니다.</li>
<li>카드의 별을 누르면 즐겨찾기에 모입니다.</li>
<li>설정에서 언어, 마커 크기, 테마를 바꾸고 "획득한 곳 숨기기"로 남은 곳만 볼 수 있습니다.</li>
</ol>
<h3>새 지역도 빠르게</h3>
<p>게임 데이터를 바탕으로 지점을 만들기 때문에 새 지역이 나오면 지도도 같이 갱신됩니다. 같은 자리에 등급만 다른 상자가 겹치면 가장 높은 등급 하나만 보여 줍니다.</p>
<h3>기록 동기화와 앱</h3>
<p>로그인하면 획득 기록과 즐겨찾기가 계정에 저장되어 웹 지도, Windows 오버레이 앱, 안드로이드 앱이 같은 기록을 씁니다. 별지 앱을 쓰면 게임 큰 지도 위에 마커를 겹쳐 보거나, 안드로이드에서 게임 위에 작은 지도 창을 띄울 수 있습니다. <a href="/download/">다운로드 페이지</a>에서 무료로 받을 수 있습니다.</p>
<p class="note">별지는 Kuro Games와 무관한 팬 프로젝트입니다. 지도 그림 © Kuro Games. 더 궁금한 점은 <a href="/about/">소개·자주 묻는 질문</a>을 봐 주세요.</p>
'''

TEXT['/about/']['ko'] = '''
<h1 class="page-title">별지 소개</h1>
<p>별지(Byeolji)는 게임 속 자원 위치를 지도로 보여 주는 무료 게임 보조 도구입니다. 지금은 원신과 명조: 워더링 웨이브를 지원합니다. 웹 지도, Windows 오버레이 앱, 안드로이드 앱(베타) 세 가지로 쓸 수 있고, 한 계정으로 기록이 이어집니다. 개인이 만들고 운영하는 팬 프로젝트입니다.</p>
<ul>
<li><a href="/genshin/map/">원신 웹 지도</a>: 14개 지역, 10만 5천여 곳</li>
<li><a href="/wuwa/map/">명조 웹 지도</a>: 15개 지역, 2만 7백여 곳</li>
<li><a href="/download/">Windows·안드로이드 앱 다운로드</a>와 <a href="/guide/">사용법</a></li>
</ul>
<h2>자주 묻는 질문</h2>
<h3>무료인가요?</h3>
<p>네, 모든 기능이 무료입니다. 사이트에 광고가 붙고, 원하시는 분은 후원할 수 있습니다.</p>
<h3>계정이 정지될 위험은 없나요?</h3>
<p>별지는 게임 파일이나 메모리를 건드리지 않고 화면만 보고 위치를 찾습니다. 게임 위에 그림을 겹쳐 보여 줄 뿐 게임 조작을 대신하지 않습니다.</p>
<h3>어떤 기기에서 되나요?</h3>
<p>Windows 10/11 64비트, Android 11 이상입니다. 웹 지도는 최신 브라우저면 모두 됩니다.</p>
<h3>화면 공유 권한은 왜 필요한가요?</h3>
<p>안드로이드 실시간 추적이 게임 큰 지도를 알아보는 데만 씁니다. 화면은 기기 안에서만 처리하고 어디에도 보내지 않습니다.</p>
<h3>기록은 어디에 저장되나요?</h3>
<p>로그인하지 않으면 그 기기에만, 로그인하면 계정 서버에 저장되어 다른 기기와 이어집니다. 계정을 지우면 기록도 같이 지워집니다.</p>
<h3>지도에 없는 위치가 있어요.</h3>
<p>게임 업데이트 직후에는 빠진 곳이 있을 수 있습니다. 데이터는 계속 갱신됩니다.</p>
<h3>다른 게임도 지원하나요?</h3>
<p>앞으로 늘려 갈 예정입니다.</p>
<h2>문의</h2>
<p>버그 제보, 제안, 그 밖의 문의는 <a href="mailto:support@byeolji.app">support@byeolji.app</a>으로 보내 주세요.</p>
<p class="note">별지는 HoYoverse, Kuro Games와 관계없는 개인 팬 프로젝트이며, 원신·명조와 게임 데이터·이미지의 권리는 각각 HoYoverse, Kuro Games에 있습니다.</p>
'''

G = TEXT['/genshin/map/']
G['en'] = '''
<h2>Genshin Impact interactive map</h2>
<p>The Byeolji Genshin Impact map is a free web map that shows resources, chests, Oculi and enemy spawns across Teyvat on one screen. It currently covers <b>14 regions</b>, <b>769 categories</b> and <b>over 105,000 locations</b>. It runs in your browser with nothing to install, on PC and phone alike.</p>
<h3>Regions</h3>
<p>Mondstadt, Liyue, Inazuma, Sumeru, Fontaine, Natlan, Nod-Krai and Snezhnaya, plus underground and special areas such as Enkanomiya, The Chasm: Underground Mines, Ancient Sacred Mountain, Sea of Bygone Eras, Temple of Space and Frost Moon. Pick one from the region menu at the top of the panel to show only that map.</p>
<h3>What you can find</h3>
<ul>
<li>Region features: Statues of The Seven, Teleport Waypoints and more</li>
<li>Exploration: chests, Oculi (Anemoculus, Geoculus, Electroculus and more), Domains, challenges</li>
<li>Local specialties, ores, wood, ingredients and fish for leveling characters</li>
<li>Common and elite enemy spawns</li>
<li>Puzzle chests, viewpoints, animals and quest locations</li>
</ul>
<h3>How to use</h3>
<ol>
<li>Tap resource cards in the left panel to show them. You can turn on several at once.</li>
<li>Tap a marker on the map to mark it collected. Tap again to undo.</li>
<li>A marker with a number groups several spots. Tap it to zoom in.</li>
<li>Tap the star on a card to pin it to Favorites for quick access.</li>
<li>In Settings you can change language, panel size, text size, marker size and theme. Turn on "Hide found spots" to see only what is left.</li>
</ol>
<h3>Progress sync</h3>
<p>Sign in and your collected spots and favorites are saved to your account, shared by the web map, the Windows overlay app and the Android app. Without signing in, progress stays in this browser.</p>
<h3>Show it on top of the game</h3>
<p>Tired of switching between the web map and the game? Try the Byeolji app. On PC it draws markers over the in-game map; on Android it opens a small floating map or follows your position live. Get it free on the <a href="/download/">download page</a>.</p>
<p class="note">Byeolji is a fan project not affiliated with HoYoverse. Game names and map art belong to HoYoverse. More questions? See <a href="/about/">About &amp; FAQ</a>.</p>
'''
G['ja'] = '''
<h2>原神 インタラクティブマップ</h2>
<p>Byeolji の原神マップは、テイワット全域の素材・宝箱・神瞳・敵の位置を一つの画面で探せる無料のウェブマップです。現在 <b>14 地域</b>、<b>769 分類</b>、<b>10万5千か所以上</b>を収録しています。インストール不要でブラウザからすぐ使え、PC でもスマホでも開けます。</p>
<h3>対応地域</h3>
<p>モンド、璃月、稲妻、スメール、フォンテーヌ、ナタ、ナド・クライ、スネージナヤに加え、淵下宮、層岩巨淵・地下鉱区、古の聖山、往日の海、空の神殿、霜月などの地下・特殊エリアにも対応しています。パネル上部の地域メニューで選ぶと、その地域の地図だけを表示します。</p>
<h3>探せるもの</h3>
<ul>
<li>地域要素：七天神像、ワープポイントなど</li>
<li>冒険コンテンツ：宝箱、神瞳（風神の瞳・岩神の瞳など）、秘境、チャレンジ</li>
<li>特産品・鉱石・木材・食材・魚などキャラクター育成素材</li>
<li>通常・精鋭の敵の出現位置</li>
<li>ギミック宝箱、見聞、動物、任務関連の地点</li>
</ul>
<h3>使い方</h3>
<ol>
<li>左のパネルで見たい素材のカードを押して表示します。複数同時に表示できます。</li>
<li>地図のマーカーを押すと獲得済みになります。もう一度押すと取り消します。</li>
<li>数字付きのマーカーは複数の地点をまとめたものです。押すとその場所へ拡大します。</li>
<li>カードの星を押すとお気に入りにまとまり、よく使う素材をすぐ表示できます。</li>
<li>設定で言語、パネルの大きさ、文字の大きさ、マーカーの大きさ、テーマを変更できます。「入手済みを非表示」をオンにすると残りの地点だけを表示します。</li>
</ol>
<h3>記録の同期</h3>
<p>ログインすると獲得記録とお気に入りがアカウントに保存され、ウェブマップ、Windows オーバーレイアプリ、Android アプリで同じ記録を使えます。ログインしなくても、このブラウザに記録が残ります。</p>
<h3>ゲームの上にそのまま表示</h3>
<p>ウェブマップとゲームを行き来するのが面倒なら Byeolji アプリをお試しください。PC 版はゲームの大きな地図の上にマーカーを重ねて表示し、Android 版はゲームの上に小さな地図ウィンドウを出したり、位置をリアルタイムで追ったりできます。<a href="/download/">ダウンロードページ</a>から無料で入手できます。</p>
<p class="note">Byeolji は HoYoverse とは無関係のファンプロジェクトです。ゲーム名と地図画像の権利は HoYoverse に帰属します。詳しくは<a href="/about/">紹介・よくある質問</a>をご覧ください。</p>
'''
G['zh'] = '''
<h2>原神 互动地图</h2>
<p>Byeolji 原神地图是一款免费网页地图，可以在一个画面里查找提瓦特各地的材料、宝箱、神瞳和怪物位置。目前收录 <b>14 个地区</b>、<b>769 个分类</b>、<b>10 万 5 千多个地点</b>。无需安装，在浏览器中即可使用，电脑和手机都能打开。</p>
<h3>支持地区</h3>
<p>蒙德、璃月、稻妻、须弥、枫丹、纳塔、挪德卡莱、至冬，以及渊下宫、层岩巨渊·地下矿区、远古圣山、旧日之海、空之神殿、霜月等地下和特殊区域。在面板上方的地区菜单中选择后，只显示该地区的地图。</p>
<h3>可以查找</h3>
<ul>
<li>区域要素：七天神像、传送锚点等</li>
<li>冒险内容：宝箱、神瞳（风神瞳、岩神瞳等）、秘境、挑战</li>
<li>区域特产、矿石、木材、食材、鱼类等角色培养材料</li>
<li>普通和精英怪物的出现位置</li>
<li>解谜宝箱、见闻、动物、任务相关地点</li>
</ul>
<h3>使用方法</h3>
<ol>
<li>在左侧面板点击想看的材料卡片即可显示，可同时开启多个。</li>
<li>点击地图上的标记即标为已获取，再点一次取消。</li>
<li>带数字的标记是多个地点的合集，点击会放大到该位置。</li>
<li>点击卡片上的星标可加入收藏，常用材料一键开启。</li>
<li>在设置中可以更改语言、面板大小、文字大小、标记大小和主题。开启“隐藏已获得”后只显示剩余地点。</li>
</ol>
<h3>记录同步</h3>
<p>登录后，获取记录和收藏会保存到账号中，网页地图、Windows 悬浮窗应用和安卓应用共用同一份记录。不登录时，记录保存在当前浏览器中。</p>
<h3>直接显示在游戏上</h3>
<p>如果觉得在网页地图和游戏之间来回切换很麻烦，可以试试 Byeolji 应用。电脑版会把标记叠加在游戏大地图上，安卓版可以在游戏上方显示小地图窗口或实时追踪位置。可在<a href="/download/">下载页面</a>免费获取。</p>
<p class="note">Byeolji 是与 HoYoverse 无关的粉丝项目。游戏名称和地图图像的权利归 HoYoverse 所有。更多问题请查看<a href="/about/">介绍与常见问题</a>。</p>
'''
G['zh-tw'] = '''
<h2>原神 互動地圖</h2>
<p>Byeolji 原神地圖是一款免費網頁地圖，可以在一個畫面裡查找提瓦特各地的材料、寶箱、神瞳和怪物位置。目前收錄 <b>14 個地區</b>、<b>769 個分類</b>、<b>10 萬 5 千多個地點</b>。無需安裝，在瀏覽器中即可使用，電腦和手機都能開啟。</p>
<h3>支援地區</h3>
<p>蒙德、璃月、稻妻、須彌、楓丹、納塔、挪德卡萊、至冬，以及淵下宮、層岩巨淵·地下礦區、遠古聖山、舊日之海、空之神殿、霜月等地下與特殊區域。在面板上方的地區選單中選擇後，只顯示該地區的地圖。</p>
<h3>可以查找</h3>
<ul>
<li>區域要素：七天神像、傳送錨點等</li>
<li>冒險內容：寶箱、神瞳（風神瞳、岩神瞳等）、秘境、挑戰</li>
<li>區域特產、礦石、木材、食材、魚類等角色培養材料</li>
<li>普通與菁英怪物的出現位置</li>
<li>解謎寶箱、見聞、動物、任務相關地點</li>
</ul>
<h3>使用方法</h3>
<ol>
<li>在左側面板點擊想看的材料卡片即可顯示，可同時開啟多個。</li>
<li>點擊地圖上的標記即標為已取得，再點一次取消。</li>
<li>帶數字的標記是多個地點的合集，點擊會放大到該位置。</li>
<li>點擊卡片上的星號可加入收藏，常用材料一鍵開啟。</li>
<li>在設定中可以更改語言、面板大小、文字大小、標記大小和主題。開啟「隱藏已收集」後只顯示剩餘地點。</li>
</ol>
<h3>紀錄同步</h3>
<p>登入後，取得紀錄和收藏會儲存到帳號中，網頁地圖、Windows 懸浮窗應用程式和 Android 應用程式共用同一份紀錄。未登入時，紀錄保存在目前的瀏覽器中。</p>
<h3>直接顯示在遊戲上</h3>
<p>如果覺得在網頁地圖和遊戲之間切換很麻煩，可以試試 Byeolji 應用程式。電腦版會把標記疊加在遊戲大地圖上，Android 版可以在遊戲上方顯示小地圖視窗或即時追蹤位置。可在<a href="/download/">下載頁面</a>免費取得。</p>
<p class="note">Byeolji 是與 HoYoverse 無關的粉絲專案。遊戲名稱和地圖圖像的權利歸 HoYoverse 所有。更多問題請參閱<a href="/about/">介紹與常見問題</a>。</p>
'''
G['pt'] = '''
<h2>Mapa interativo de Genshin Impact</h2>
<p>O mapa de Genshin Impact do Byeolji é um mapa web gratuito que mostra recursos, baús, Oculi e inimigos de toda Teyvat em uma única tela. Hoje ele cobre <b>14 regiões</b>, <b>769 categorias</b> e <b>mais de 105 mil locais</b>. Funciona direto no navegador, sem instalar nada, no PC ou no celular.</p>
<h3>Regiões</h3>
<p>Mondstadt, Liyue, Inazuma, Sumeru, Fontaine, Natlan, Nod-Krai e Snezhnaya, além de áreas subterrâneas e especiais como Enkanomiya, Minas Subterrâneas do Despenhadeiro, Montanha Sagrada Antiga, Mar Antigo, Templo do Espaço e Lua Gelada. Escolha uma no menu de regiões no topo do painel para ver só aquele mapa.</p>
<h3>O que você encontra</h3>
<ul>
<li>Elementos da região: Estátuas dos Sete, Pontos de Teleporte e mais</li>
<li>Exploração: baús, Oculi (Anemoculus, Geoculus, Electroculus e outros), Domínios, desafios</li>
<li>Especialidades locais, minérios, madeira, ingredientes e peixes para evoluir personagens</li>
<li>Locais de inimigos comuns e de elite</li>
<li>Baús de quebra-cabeça, pontos de vista, animais e locais de missões</li>
</ul>
<h3>Como usar</h3>
<ol>
<li>Toque nos cards de recursos no painel à esquerda para exibi-los. Dá para ativar vários ao mesmo tempo.</li>
<li>Toque em um marcador no mapa para marcá-lo como coletado. Toque de novo para desfazer.</li>
<li>Um marcador com número agrupa vários pontos. Toque nele para aproximar.</li>
<li>Toque na estrela de um card para guardá-lo nos Favoritos.</li>
<li>Nas Configurações você muda idioma, tamanho do painel, do texto e dos marcadores e o tema. Ative "Ocultar locais encontrados" para ver só o que falta.</li>
</ol>
<h3>Sincronização do progresso</h3>
<p>Entre na conta e seus pontos coletados e favoritos ficam salvos nela, compartilhados entre o mapa web, o app de sobreposição para Windows e o app Android. Sem entrar, o progresso fica salvo neste navegador.</p>
<h3>Direto sobre o jogo</h3>
<p>Cansado de alternar entre o mapa web e o jogo? Experimente o app Byeolji. No PC ele mostra os marcadores sobre o mapa do jogo; no Android abre um mapa flutuante ou acompanha sua posição em tempo real. Baixe grátis na <a href="/download/">página de download</a>.</p>
<p class="note">O Byeolji é um projeto de fã sem vínculo com a HoYoverse. Os nomes do jogo e as imagens do mapa pertencem à HoYoverse. Mais dúvidas? Veja <a href="/about/">Sobre e perguntas frequentes</a>.</p>
'''
G['ru'] = '''
<h2>Интерактивная карта Genshin Impact</h2>
<p>Карта Genshin Impact от Byeolji — бесплатная веб-карта, на которой на одном экране видны ресурсы, сундуки, окулы и враги по всему Тейвату. Сейчас в ней <b>14 регионов</b>, <b>769 категорий</b> и <b>более 105 тысяч точек</b>. Она работает прямо в браузере без установки — на ПК и на телефоне.</p>
<h3>Регионы</h3>
<p>Мондштадт, Ли Юэ, Инадзума, Сумеру, Фонтейн, Натлан, Нод-Край и Снежная, а также подземные и особые области: Энканомия, Разлом: Подземные шахты, Древняя Священная гора, Море древности, Храм пространства и Морозная Луна. Выберите регион в меню вверху панели, чтобы показать только его карту.</p>
<h3>Что можно найти</h3>
<ul>
<li>Объекты региона: Статуи семи Архонтов, точки телепортации и другое</li>
<li>Исследование: сундуки, окулы (Анемокулы, Геокулы, Электрокулы и другие), подземелья, испытания</li>
<li>Диковинки, руду, древесину, ингредиенты и рыбу для прокачки персонажей</li>
<li>Места появления обычных и элитных врагов</li>
<li>Сундуки-головоломки, обзорные точки, животных и места заданий</li>
</ul>
<h3>Как пользоваться</h3>
<ol>
<li>Нажмите на карточки ресурсов в левой панели, чтобы показать их. Можно включить несколько сразу.</li>
<li>Нажмите на метку на карте, чтобы отметить её собранной. Повторное нажатие отменяет отметку.</li>
<li>Метка с числом объединяет несколько точек. Нажмите на неё, чтобы приблизить.</li>
<li>Нажмите на звезду на карточке, чтобы добавить её в избранное.</li>
<li>В настройках можно сменить язык, размер панели, текста и меток, а также тему. Включите «Скрывать найденные точки», чтобы видеть только оставшееся.</li>
</ol>
<h3>Синхронизация прогресса</h3>
<p>Войдите в аккаунт, и собранные точки и избранное сохранятся в нём — их увидят веб-карта, оверлей для Windows и приложение для Android. Без входа прогресс хранится в этом браузере.</p>
<h3>Прямо поверх игры</h3>
<p>Надоело переключаться между веб-картой и игрой? Попробуйте приложение Byeolji. На ПК оно показывает метки поверх игровой карты, на Android открывает маленькое плавающее окно с картой или следит за вашим положением в реальном времени. Скачайте бесплатно на <a href="/download/">странице загрузки</a>.</p>
<p class="note">Byeolji — фанатский проект, не связанный с HoYoverse. Названия игры и изображения карты принадлежат HoYoverse. Остались вопросы? Смотрите <a href="/about/">О проекте и FAQ</a>.</p>
'''
G['id'] = '''
<h2>Peta interaktif Genshin Impact</h2>
<p>Peta Genshin Impact dari Byeolji adalah peta web gratis yang menampilkan sumber daya, peti, Oculus, dan musuh di seluruh Teyvat dalam satu layar. Saat ini mencakup <b>14 wilayah</b>, <b>769 kategori</b>, dan <b>lebih dari 105 ribu lokasi</b>. Bisa langsung dipakai di browser tanpa instalasi, di PC maupun ponsel.</p>
<h3>Wilayah</h3>
<p>Mondstadt, Liyue, Inazuma, Sumeru, Fontaine, Natlan, Nod-Krai, dan Snezhnaya, serta area bawah tanah dan khusus seperti Enkanomiya, Chasm: Tambang Bawah Tanah, Ancient Sacred Mountain, Sea of Bygone Eras, Temple of Space, dan Frost Moon. Pilih dari menu wilayah di atas panel untuk menampilkan peta wilayah itu saja.</p>
<h3>Yang bisa dicari</h3>
<ul>
<li>Fitur wilayah: Patung The Seven, Teleport Waypoint, dan lainnya</li>
<li>Eksplorasi: peti, Oculus (Anemoculus, Geoculus, Electroculus, dan lainnya), Domain, tantangan</li>
<li>Spesialti lokal, bijih, kayu, bahan makanan, dan ikan untuk meningkatkan karakter</li>
<li>Lokasi musuh biasa dan elite</li>
<li>Peti teka-teki, titik pandang, hewan, dan lokasi quest</li>
</ul>
<h3>Cara pakai</h3>
<ol>
<li>Ketuk kartu sumber daya di panel kiri untuk menampilkannya. Bisa menyalakan beberapa sekaligus.</li>
<li>Ketuk penanda di peta untuk menandainya sudah dikumpulkan. Ketuk lagi untuk membatalkan.</li>
<li>Penanda dengan angka menggabungkan beberapa titik. Ketuk untuk memperbesar.</li>
<li>Ketuk bintang pada kartu untuk menyimpannya ke Favorit.</li>
<li>Di Pengaturan kamu bisa mengubah bahasa, ukuran panel, teks, penanda, dan tema. Nyalakan "Sembunyikan titik yang sudah ditemukan" untuk melihat sisanya saja.</li>
</ol>
<h3>Sinkronisasi progres</h3>
<p>Masuk ke akun dan titik yang sudah dikumpulkan serta favorit tersimpan di akunmu, dipakai bersama oleh peta web, aplikasi overlay Windows, dan aplikasi Android. Tanpa masuk, progres tersimpan di browser ini.</p>
<h3>Tampil langsung di atas game</h3>
<p>Repot bolak-balik antara peta web dan game? Coba aplikasi Byeolji. Di PC, penanda tampil di atas peta game; di Android, aplikasi membuka jendela peta kecil yang melayang atau mengikuti posisimu secara langsung. Unduh gratis di <a href="/download/">halaman unduhan</a>.</p>
<p class="note">Byeolji adalah proyek penggemar yang tidak terkait dengan HoYoverse. Nama game dan gambar peta adalah milik HoYoverse. Ada pertanyaan lain? Lihat <a href="/about/">Tentang &amp; FAQ</a>.</p>
'''
G['es'] = '''
<h2>Mapa interactivo de Genshin Impact</h2>
<p>El mapa de Genshin Impact de Byeolji es un mapa web gratuito que muestra recursos, cofres, óculus y enemigos de todo Teyvat en una sola pantalla. Ahora incluye <b>14 regiones</b>, <b>769 categorías</b> y <b>más de 105 000 ubicaciones</b>. Funciona en el navegador sin instalar nada, en PC y en el móvil.</p>
<h3>Regiones</h3>
<p>Mondstadt, Liyue, Inazuma, Sumeru, Fontaine, Natlan, Nod Krai y Snezhnaya, además de zonas subterráneas y especiales como Enkanomiya, Sima - Minas Subterráneas, Montaña Sagrada Ancestral, Mar de Antaño, Santuario del Espacio y Luna Escarchada. Elige una en el menú de regiones de la parte superior del panel para ver solo ese mapa.</p>
<h3>Qué puedes encontrar</h3>
<ul>
<li>Elementos de la región: Estatuas de Los Siete, puntos de teletransporte y más</li>
<li>Exploración: cofres, óculus (Anemóculus, Geóculus, Electróculus y otros), dominios, desafíos</li>
<li>Especialidades locales, minerales, madera, ingredientes y peces para subir personajes</li>
<li>Ubicaciones de enemigos comunes y de élite</li>
<li>Cofres de rompecabezas, miradores, animales y lugares de misiones</li>
</ul>
<h3>Cómo usarlo</h3>
<ol>
<li>Toca las tarjetas de recursos del panel izquierdo para mostrarlas. Puedes activar varias a la vez.</li>
<li>Toca un marcador del mapa para marcarlo como recogido. Tócalo otra vez para deshacer.</li>
<li>Un marcador con número agrupa varios puntos. Tócalo para acercarte.</li>
<li>Toca la estrella de una tarjeta para guardarla en Favoritos.</li>
<li>En Ajustes puedes cambiar el idioma, el tamaño del panel, del texto y de los marcadores, y el tema. Activa "Ocultar puntos encontrados" para ver solo lo que falta.</li>
</ol>
<h3>Sincronización del progreso</h3>
<p>Inicia sesión y tus puntos recogidos y favoritos se guardan en tu cuenta, compartidos entre el mapa web, la app superpuesta para Windows y la app de Android. Sin iniciar sesión, el progreso se guarda en este navegador.</p>
<h3>Directamente sobre el juego</h3>
<p>¿Te cansa cambiar entre el mapa web y el juego? Prueba la app Byeolji. En PC muestra los marcadores sobre el mapa del juego; en Android abre un pequeño mapa flotante o sigue tu posición en tiempo real. Descárgala gratis en la <a href="/download/">página de descarga</a>.</p>
<p class="note">Byeolji es un proyecto de fans sin relación con HoYoverse. Los nombres del juego y las imágenes del mapa pertenecen a HoYoverse. ¿Más dudas? Consulta <a href="/about/">Acerca de y preguntas frecuentes</a>.</p>
'''

W = TEXT['/wuwa/map/']
W['en'] = '''
<h2>Wuthering Waves interactive map</h2>
<p>The Byeolji Wuthering Waves map is a free web map that shows supply chests, Tidal Heritages, ascension materials and enemies across Solaris-3 on one screen. It currently covers <b>15 regions</b>, <b>178 categories</b> and <b>over 20,700 locations</b>, right in your browser with nothing to install.</p>
<h3>Regions</h3>
<p>Huanglong, Rinascita, Mengzhou and Lahai-Roi, plus detailed areas such as Tethys' Deep, Riccioli Islands, Beohr Waters, Avinoleum, Septimont, Fabricatorium of the Deep, Sanguis Plateaus, Roya Frostlands, Dimmr Plains, Simulacrum Nexus of Mengzhou and Vault Underground.</p>
<h3>What you can find</h3>
<ul>
<li>Exploration: Resonance Nexus, supply chests by tier, Tidal Heritages, puzzles and more</li>
<li>Ascension materials, ores, plants, animals and ingredients</li>
<li>Enemies and combat spots</li>
</ul>
<h3>How to use</h3>
<ol>
<li>Tap resource cards in the left panel to show them.</li>
<li>Tap a marker to mark it collected; tap again to undo.</li>
<li>Tap the star on a card to pin it to Favorites.</li>
<li>In Settings change the language, marker size and theme, and use "Hide found spots" to see only what is left.</li>
</ol>
<h3>New regions, quickly</h3>
<p>Spots are built from game data, so the map is updated when new regions arrive. When chests of different tiers sit on the same spot, only the highest tier is shown.</p>
<h3>Sync and apps</h3>
<p>Sign in and your collected spots and favorites are saved to your account, shared by the web map, the Windows overlay app and the Android app. With the Byeolji app you can see markers over the in-game map, or open a small floating map on top of the game on Android. Get it free on the <a href="/download/">download page</a>.</p>
<p class="note">Byeolji is a fan project not affiliated with Kuro Games. Map art © Kuro Games. More questions? See <a href="/about/">About &amp; FAQ</a>.</p>
'''
W['ja'] = '''
<h2>鳴潮 インタラクティブマップ</h2>
<p>Byeolji の鳴潮マップは、ソラリス3 各地の補給箱、潮汐の遺産、突破素材、敵の位置を一つの画面で探せる無料のウェブマップです。現在 <b>15 地域</b>、<b>178 分類</b>、<b>2万700か所以上</b>を収録しており、インストール不要でブラウザからすぐ使えます。</p>
<h3>対応地域</h3>
<p>瑝瓏、リナシータ、夢州、ラハイロイに加え、テティスの底、リジョリ群島、ベオ海域、アヴィノレーム、セブン・ヒルズ、隠海実験場、サングイス狩猟台地、ロイ氷原、ディマー・プレーンズ、夢枢天羅、金庫下層などの細かなエリアにも対応しています。</p>
<h3>探せるもの</h3>
<ul>
<li>探索：中枢信号塔、ランク別の補給箱、潮汐の遺産、ギミックなど</li>
<li>突破素材、鉱石、植物、動物・食材</li>
<li>敵と戦闘地点</li>
</ul>
<h3>使い方</h3>
<ol>
<li>左のパネルで見たい素材のカードを押して表示します。</li>
<li>マーカーを押すと獲得済みになり、もう一度押すと取り消します。</li>
<li>カードの星を押すとお気に入りにまとまります。</li>
<li>設定で言語、マーカーの大きさ、テーマを変え、「入手済みを非表示」で残りの地点だけを表示できます。</li>
</ol>
<h3>新しい地域もすばやく</h3>
<p>ゲームデータをもとに地点を作っているため、新しい地域が来ると地図も更新されます。同じ場所にランク違いの箱が重なる場合は、最も高いランクだけを表示します。</p>
<h3>記録の同期とアプリ</h3>
<p>ログインすると獲得記録とお気に入りがアカウントに保存され、ウェブマップ、Windows オーバーレイアプリ、Android アプリで同じ記録を使えます。Byeolji アプリならゲームの大きな地図の上にマーカーを重ねたり、Android でゲームの上に小さな地図ウィンドウを出したりできます。<a href="/download/">ダウンロードページ</a>から無料で入手できます。</p>
<p class="note">Byeolji は Kuro Games とは無関係のファンプロジェクトです。地図画像 © Kuro Games。詳しくは<a href="/about/">紹介・よくある質問</a>をご覧ください。</p>
'''
W['zh'] = '''
<h2>鸣潮 互动地图</h2>
<p>Byeolji 鸣潮地图是一款免费网页地图，可以在一个画面里查找索拉里斯-3 各地的补给箱、潮汐之遗、突破材料和怪物位置。目前收录 <b>15 个地区</b>、<b>178 个分类</b>、<b>2 万 700 多个地点</b>，无需安装，在浏览器中即可使用。</p>
<h3>支持地区</h3>
<p>瑝珑、黎那汐塔、梦州、拉海洛，以及泰缇斯之底、黎乔利群岛、贝奥海域、阿维纽林、七丘、隐海试验场、桑古伊斯狩原、罗伊冰原、黯原、梦枢天罗、下层金库等细分区域。</p>
<h3>可以查找</h3>
<ul>
<li>探索：中枢信标、各等级补给箱、潮汐之遗、解谜等</li>
<li>突破材料、矿石、植物、动物与食材</li>
<li>怪物与战斗地点</li>
</ul>
<h3>使用方法</h3>
<ol>
<li>在左侧面板点击想看的材料卡片即可显示。</li>
<li>点击标记即标为已获取，再点一次取消。</li>
<li>点击卡片上的星标可加入收藏。</li>
<li>在设置中可以更改语言、标记大小和主题，开启“隐藏已获得”后只显示剩余地点。</li>
</ol>
<h3>新地区也能很快更新</h3>
<p>地点根据游戏数据生成，新地区上线后地图也会随之更新。同一位置有不同等级的箱子重叠时，只显示最高等级的一个。</p>
<h3>记录同步与应用</h3>
<p>登录后，获取记录和收藏会保存到账号中，网页地图、Windows 悬浮窗应用和安卓应用共用同一份记录。使用 Byeolji 应用，可以把标记叠加在游戏大地图上，或在安卓上于游戏上方显示小地图窗口。可在<a href="/download/">下载页面</a>免费获取。</p>
<p class="note">Byeolji 是与 Kuro Games 无关的粉丝项目。地图图像 © Kuro Games。更多问题请查看<a href="/about/">介绍与常见问题</a>。</p>
'''
W['zh-tw'] = '''
<h2>鳴潮 互動地圖</h2>
<p>Byeolji 鳴潮地圖是一款免費網頁地圖，可以在一個畫面裡查找索拉里斯-3 各地的補給箱、潮汐之遺、突破材料和怪物位置。目前收錄 <b>15 個地區</b>、<b>178 個分類</b>、<b>2 萬 700 多個地點</b>，無需安裝，在瀏覽器中即可使用。</p>
<h3>支援地區</h3>
<p>瑝瓏、黎那汐塔、夢州、拉海洛，以及泰緹斯之底、黎喬利群島、貝奧海域、阿維紐林、七丘、隱海試驗場、桑古伊斯狩原、羅伊冰原、黯原、夢樞天羅、下層金庫等細分區域。</p>
<h3>可以查找</h3>
<ul>
<li>探索：中樞信標、各等級補給箱、潮汐之遺、解謎等</li>
<li>突破材料、礦石、植物、動物與食材</li>
<li>怪物與戰鬥地點</li>
</ul>
<h3>使用方法</h3>
<ol>
<li>在左側面板點擊想看的材料卡片即可顯示。</li>
<li>點擊標記即標為已取得，再點一次取消。</li>
<li>點擊卡片上的星號可加入收藏。</li>
<li>在設定中可以更改語言、標記大小和主題，開啟「隱藏已收集」後只顯示剩餘地點。</li>
</ol>
<h3>新地區也能很快更新</h3>
<p>地點根據遊戲資料產生，新地區上線後地圖也會隨之更新。同一位置有不同等級的箱子重疊時，只顯示最高等級的一個。</p>
<h3>紀錄同步與應用程式</h3>
<p>登入後，取得紀錄和收藏會儲存到帳號中，網頁地圖、Windows 懸浮窗應用程式和 Android 應用程式共用同一份紀錄。使用 Byeolji 應用程式，可以把標記疊加在遊戲大地圖上，或在 Android 上於遊戲上方顯示小地圖視窗。可在<a href="/download/">下載頁面</a>免費取得。</p>
<p class="note">Byeolji 是與 Kuro Games 無關的粉絲專案。地圖圖像 © Kuro Games。更多問題請參閱<a href="/about/">介紹與常見問題</a>。</p>
'''
W['pt'] = '''
<h2>Mapa interativo de Wuthering Waves</h2>
<p>O mapa de Wuthering Waves do Byeolji é um mapa web gratuito que mostra baús de suprimentos, Heranças das Marés, materiais de ascensão e inimigos de Solaris-3 em uma única tela. Hoje ele cobre <b>15 regiões</b>, <b>178 categorias</b> e <b>mais de 20.700 locais</b>, direto no navegador, sem instalar nada.</p>
<h3>Regiões</h3>
<p>Huanglong, Rinascita, Mengzhou e Lahai-Roi, além de áreas detalhadas como Profundezas de Tétis, Ilhas Riccioli, Águas de Beohr, Avinóleo, Septimont, Fabricatório das Profundezas, Planalto Sangrento, Terras Gélidas de Roya, Planícies de Dimmr, Nexo dos Simulacros e Andar Inferior da Caixa-forte.</p>
<h3>O que você encontra</h3>
<ul>
<li>Exploração: Nexo de Ressonância, baús de suprimentos por nível, Heranças das Marés, quebra-cabeças e mais</li>
<li>Materiais de ascensão, minérios, plantas, animais e ingredientes</li>
<li>Inimigos e pontos de combate</li>
</ul>
<h3>Como usar</h3>
<ol>
<li>Toque nos cards de recursos no painel à esquerda para exibi-los.</li>
<li>Toque em um marcador para marcá-lo como coletado; toque de novo para desfazer.</li>
<li>Toque na estrela de um card para guardá-lo nos Favoritos.</li>
<li>Nas Configurações mude idioma, tamanho dos marcadores e tema, e use "Ocultar locais encontrados" para ver só o que falta.</li>
</ol>
<h3>Regiões novas, rápido</h3>
<p>Os pontos são gerados a partir dos dados do jogo, então o mapa é atualizado quando chegam regiões novas. Quando baús de níveis diferentes ficam no mesmo lugar, só o de nível mais alto aparece.</p>
<h3>Sincronização e apps</h3>
<p>Entre na conta e seus pontos coletados e favoritos ficam salvos nela, compartilhados entre o mapa web, o app de sobreposição para Windows e o app Android. Com o app Byeolji você vê os marcadores sobre o mapa do jogo ou abre um pequeno mapa flutuante por cima do jogo no Android. Baixe grátis na <a href="/download/">página de download</a>.</p>
<p class="note">O Byeolji é um projeto de fã sem vínculo com a Kuro Games. Imagens do mapa © Kuro Games. Mais dúvidas? Veja <a href="/about/">Sobre e perguntas frequentes</a>.</p>
'''
W['es'] = '''
<h2>Mapa interactivo de Wuthering Waves</h2>
<p>El mapa de Wuthering Waves de Byeolji es un mapa web gratuito que muestra cofres de suministros, Legados de la Marea, materiales de ascensión y enemigos de Solaris-3 en una sola pantalla. Ahora incluye <b>15 regiones</b>, <b>178 categorías</b> y <b>más de 20 700 ubicaciones</b>, en el navegador y sin instalar nada.</p>
<h3>Regiones</h3>
<p>Huanglong, Rinascita, Mengzhou y Lahai-Roi, además de zonas detalladas como Fondo de Tetis, Islas Riccioli, Aguas Beo, Avinoleum, Septimont, Fabricatorium Abisal, Mesetas Sanguis, Páramo Helado Roya, Llanuras Dimmr, Nexo Simulacro de Mengzhou y Bóveda subterránea.</p>
<h3>Qué puedes encontrar</h3>
<ul>
<li>Exploración: Nexo de resonancia, cofres de suministros por nivel, Legados de la Marea, rompecabezas y más</li>
<li>Materiales de ascensión, minerales, plantas, animales e ingredientes</li>
<li>Enemigos y puntos de combate</li>
</ul>
<h3>Cómo usarlo</h3>
<ol>
<li>Toca las tarjetas de recursos del panel izquierdo para mostrarlas.</li>
<li>Toca un marcador para marcarlo como recogido; tócalo otra vez para deshacer.</li>
<li>Toca la estrella de una tarjeta para guardarla en Favoritos.</li>
<li>En Ajustes cambia el idioma, el tamaño de los marcadores y el tema, y usa "Ocultar puntos encontrados" para ver solo lo que falta.</li>
</ol>
<h3>Regiones nuevas, rápido</h3>
<p>Los puntos se generan a partir de los datos del juego, así que el mapa se actualiza cuando llegan regiones nuevas. Si hay cofres de distinto nivel en el mismo sitio, solo se muestra el de nivel más alto.</p>
<h3>Sincronización y apps</h3>
<p>Inicia sesión y tus puntos recogidos y favoritos se guardan en tu cuenta, compartidos entre el mapa web, la app superpuesta para Windows y la app de Android. Con la app Byeolji puedes ver los marcadores sobre el mapa del juego o abrir un pequeño mapa flotante encima del juego en Android. Descárgala gratis en la <a href="/download/">página de descarga</a>.</p>
<p class="note">Byeolji es un proyecto de fans sin relación con Kuro Games. Imágenes del mapa © Kuro Games. ¿Más dudas? Consulta <a href="/about/">Acerca de y preguntas frecuentes</a>.</p>
'''

A = TEXT['/about/']
A['en'] = '''
<h1 class="page-title">About Byeolji</h1>
<p>Byeolji is a free game helper that shows in-game resource locations on a map. It currently supports Genshin Impact and Wuthering Waves. You can use it three ways: the web map, the Windows overlay app and the Android app (beta), with progress carried across them by one account. It is a fan project built and run by one person.</p>
<ul>
<li><a href="/genshin/map/">Genshin Impact web map</a>: 14 regions, over 105,000 locations</li>
<li><a href="/wuwa/map/">Wuthering Waves web map</a>: 15 regions, over 20,700 locations</li>
<li><a href="/download/">Windows and Android app download</a> and <a href="/guide/">how to use</a></li>
</ul>
<h2>FAQ</h2>
<h3>Is it free?</h3>
<p>Yes, every feature is free. The site shows ads, and you can support the project if you like.</p>
<h3>Can my game account get banned?</h3>
<p>Byeolji does not touch game files or memory; it only looks at the screen to find your position. It draws an overlay on top of the game and never plays the game for you.</p>
<h3>Which devices are supported?</h3>
<p>Windows 10/11 64-bit and Android 11 or later. The web map works in any modern browser.</p>
<h3>Why does it need screen sharing permission?</h3>
<p>Only for Android live tracking to recognize the in-game map. The screen is processed on your device and never sent anywhere.</p>
<h3>Where is my progress stored?</h3>
<p>Without signing in, only on that device. Signed in, it is stored on the account server and shared with your other devices. Deleting your account deletes your progress too.</p>
<h3>Some locations are missing.</h3>
<p>Right after a game update some spots may be missing. The data keeps being updated.</p>
<h3>Will other games be supported?</h3>
<p>We plan to add more over time.</p>
<h2>Contact</h2>
<p>For bug reports, suggestions and other questions, email <a href="mailto:support@byeolji.app">support@byeolji.app</a>.</p>
<p class="note">Byeolji is a personal fan project not affiliated with HoYoverse or Kuro Games. Genshin Impact, Wuthering Waves and their game data and images belong to HoYoverse and Kuro Games respectively.</p>
'''
A['ja'] = '''
<h1 class="page-title">Byeolji について</h1>
<p>Byeolji は、ゲーム内の素材の位置を地図で表示する無料のゲーム補助ツールです。現在は原神と鳴潮に対応しています。ウェブマップ、Windows オーバーレイアプリ、Android アプリ（ベータ）の3つの方法で使え、1つのアカウントで記録が引き継がれます。個人が開発・運営するファンプロジェクトです。</p>
<ul>
<li><a href="/genshin/map/">原神ウェブマップ</a>：14 地域、10万5千か所以上</li>
<li><a href="/wuwa/map/">鳴潮ウェブマップ</a>：15 地域、2万700か所以上</li>
<li><a href="/download/">Windows・Android アプリのダウンロード</a>と<a href="/guide/">使い方</a></li>
</ul>
<h2>よくある質問</h2>
<h3>無料ですか？</h3>
<p>はい、すべての機能が無料です。サイトには広告が表示され、希望される方は支援することもできます。</p>
<h3>アカウント停止の心配はありませんか？</h3>
<p>Byeolji はゲームのファイルやメモリには触れず、画面だけを見て位置を探します。ゲームの上に絵を重ねて表示するだけで、ゲーム操作を代行することはありません。</p>
<h3>どの端末で使えますか？</h3>
<p>Windows 10/11 64ビット、Android 11 以降です。ウェブマップは最新のブラウザならどれでも使えます。</p>
<h3>画面共有の権限はなぜ必要ですか？</h3>
<p>Android のリアルタイム追跡でゲームの大きな地図を認識するためだけに使います。画面は端末内だけで処理し、どこにも送信しません。</p>
<h3>記録はどこに保存されますか？</h3>
<p>ログインしない場合はその端末だけに、ログインするとアカウントのサーバーに保存され、他の端末と共有されます。アカウントを削除すると記録も削除されます。</p>
<h3>地図にない場所があります。</h3>
<p>ゲームのアップデート直後は抜けている地点があることがあります。データは継続して更新しています。</p>
<h3>ほかのゲームにも対応しますか？</h3>
<p>今後増やしていく予定です。</p>
<h2>お問い合わせ</h2>
<p>不具合の報告、ご提案、その他のお問い合わせは <a href="mailto:support@byeolji.app">support@byeolji.app</a> までお送りください。</p>
<p class="note">Byeolji は HoYoverse、Kuro Games とは関係のない個人のファンプロジェクトです。原神・鳴潮およびゲームデータ・画像の権利は、それぞれ HoYoverse、Kuro Games に帰属します。</p>
'''
A['zh'] = '''
<h1 class="page-title">关于 Byeolji</h1>
<p>Byeolji 是一款用地图显示游戏内资源位置的免费游戏辅助工具，目前支持原神和鸣潮。可以通过网页地图、Windows 悬浮窗应用和安卓应用（测试版）三种方式使用，一个账号即可同步记录。这是由个人开发和运营的粉丝项目。</p>
<ul>
<li><a href="/genshin/map/">原神网页地图</a>：14 个地区，10 万 5 千多个地点</li>
<li><a href="/wuwa/map/">鸣潮网页地图</a>：15 个地区，2 万 700 多个地点</li>
<li><a href="/download/">Windows 与安卓应用下载</a>及<a href="/guide/">使用方法</a></li>
</ul>
<h2>常见问题</h2>
<h3>是免费的吗？</h3>
<p>是的，所有功能都免费。网站会显示广告，愿意的话也可以赞助支持。</p>
<h3>会不会导致封号？</h3>
<p>Byeolji 不会改动游戏文件或内存，只通过画面识别位置。它只是在游戏上方叠加显示图像，不会代替你操作游戏。</p>
<h3>支持哪些设备？</h3>
<p>Windows 10/11 64 位、Android 11 及以上。网页地图在任何新版浏览器中都能使用。</p>
<h3>为什么需要屏幕共享权限？</h3>
<p>仅用于安卓实时追踪识别游戏大地图。画面只在设备内处理，不会发送到任何地方。</p>
<h3>记录保存在哪里？</h3>
<p>未登录时只保存在该设备上；登录后保存在账号服务器中，并与其他设备同步。删除账号时记录也会一并删除。</p>
<h3>地图上缺少一些地点。</h3>
<p>游戏刚更新后可能会有遗漏的地点，数据会持续更新。</p>
<h3>会支持其他游戏吗？</h3>
<p>计划今后逐步增加。</p>
<h2>联系方式</h2>
<p>错误反馈、建议及其他问题，请发送邮件至 <a href="mailto:support@byeolji.app">support@byeolji.app</a>。</p>
<p class="note">Byeolji 是与 HoYoverse、Kuro Games 无关的个人粉丝项目。原神、鸣潮及其游戏数据和图像的权利分别归 HoYoverse、Kuro Games 所有。</p>
'''
A['zh-tw'] = '''
<h1 class="page-title">關於 Byeolji</h1>
<p>Byeolji 是一款用地圖顯示遊戲內資源位置的免費遊戲輔助工具，目前支援原神和鳴潮。可以透過網頁地圖、Windows 懸浮窗應用程式和 Android 應用程式（測試版）三種方式使用，一個帳號即可同步紀錄。這是由個人開發和營運的粉絲專案。</p>
<ul>
<li><a href="/genshin/map/">原神網頁地圖</a>：14 個地區，10 萬 5 千多個地點</li>
<li><a href="/wuwa/map/">鳴潮網頁地圖</a>：15 個地區，2 萬 700 多個地點</li>
<li><a href="/download/">Windows 與 Android 應用程式下載</a>及<a href="/guide/">使用方法</a></li>
</ul>
<h2>常見問題</h2>
<h3>是免費的嗎？</h3>
<p>是的，所有功能都免費。網站會顯示廣告，願意的話也可以贊助支持。</p>
<h3>會不會導致封號？</h3>
<p>Byeolji 不會更動遊戲檔案或記憶體，只透過畫面辨識位置。它只是在遊戲上方疊加顯示圖像，不會代替你操作遊戲。</p>
<h3>支援哪些裝置？</h3>
<p>Windows 10/11 64 位元、Android 11 以上。網頁地圖在任何新版瀏覽器中都能使用。</p>
<h3>為什麼需要螢幕分享權限？</h3>
<p>僅用於 Android 即時追蹤辨識遊戲大地圖。畫面只在裝置內處理，不會傳送到任何地方。</p>
<h3>紀錄儲存在哪裡？</h3>
<p>未登入時只儲存在該裝置上；登入後儲存在帳號伺服器中，並與其他裝置同步。刪除帳號時紀錄也會一併刪除。</p>
<h3>地圖上缺少一些地點。</h3>
<p>遊戲剛更新後可能會有遺漏的地點，資料會持續更新。</p>
<h3>會支援其他遊戲嗎？</h3>
<p>計畫今後逐步增加。</p>
<h2>聯絡方式</h2>
<p>錯誤回報、建議及其他問題，請寄信至 <a href="mailto:support@byeolji.app">support@byeolji.app</a>。</p>
<p class="note">Byeolji 是與 HoYoverse、Kuro Games 無關的個人粉絲專案。原神、鳴潮及其遊戲資料和圖像的權利分別歸 HoYoverse、Kuro Games 所有。</p>
'''
A['pt'] = '''
<h1 class="page-title">Sobre o Byeolji</h1>
<p>O Byeolji é uma ferramenta gratuita de apoio para jogos que mostra no mapa onde ficam os recursos do jogo. Hoje ele suporta Genshin Impact e Wuthering Waves. Dá para usar de três jeitos: mapa web, app de sobreposição para Windows e app Android (beta), com o progresso ligado a uma única conta. É um projeto de fã criado e mantido por uma pessoa.</p>
<ul>
<li><a href="/genshin/map/">Mapa web de Genshin Impact</a>: 14 regiões, mais de 105 mil locais</li>
<li><a href="/wuwa/map/">Mapa web de Wuthering Waves</a>: 15 regiões, mais de 20.700 locais</li>
<li><a href="/download/">Download dos apps para Windows e Android</a> e <a href="/guide/">como usar</a></li>
</ul>
<h2>Perguntas frequentes</h2>
<h3>É grátis?</h3>
<p>Sim, todos os recursos são gratuitos. O site exibe anúncios e, se quiser, você pode apoiar o projeto.</p>
<h3>Minha conta do jogo pode ser banida?</h3>
<p>O Byeolji não mexe nos arquivos nem na memória do jogo; ele só olha a tela para achar sua posição. Ele apenas desenha uma camada sobre o jogo e nunca joga por você.</p>
<h3>Quais dispositivos são suportados?</h3>
<p>Windows 10/11 de 64 bits e Android 11 ou mais recente. O mapa web funciona em qualquer navegador atual.</p>
<h3>Por que ele pede permissão de compartilhar a tela?</h3>
<p>Só para o rastreamento ao vivo no Android reconhecer o mapa do jogo. A tela é processada no seu aparelho e nunca é enviada para lugar nenhum.</p>
<h3>Onde meu progresso fica salvo?</h3>
<p>Sem entrar na conta, só naquele aparelho. Com a conta, ele fica no servidor e é compartilhado com seus outros aparelhos. Ao excluir a conta, o progresso também é excluído.</p>
<h3>Faltam alguns locais no mapa.</h3>
<p>Logo depois de uma atualização do jogo alguns pontos podem faltar. Os dados são atualizados continuamente.</p>
<h3>Outros jogos serão suportados?</h3>
<p>Pretendemos adicionar mais com o tempo.</p>
<h2>Contato</h2>
<p>Para relatar bugs, dar sugestões ou tirar outras dúvidas, escreva para <a href="mailto:support@byeolji.app">support@byeolji.app</a>.</p>
<p class="note">O Byeolji é um projeto pessoal de fã, sem vínculo com a HoYoverse nem com a Kuro Games. Genshin Impact, Wuthering Waves e seus dados e imagens pertencem, respectivamente, à HoYoverse e à Kuro Games.</p>
'''
A['ru'] = '''
<h1 class="page-title">О Byeolji</h1>
<p>Byeolji — бесплатный помощник для игр, который показывает на карте, где находятся игровые ресурсы. Сейчас поддерживаются Genshin Impact и Wuthering Waves. Пользоваться можно тремя способами: веб-карта, оверлей для Windows и приложение для Android (бета), а прогресс переносится между ними через один аккаунт. Это фанатский проект, который делает и поддерживает один человек.</p>
<ul>
<li><a href="/genshin/map/">Веб-карта Genshin Impact</a>: 14 регионов, более 105 тысяч точек</li>
<li><a href="/wuwa/map/">Веб-карта Wuthering Waves</a>: 15 регионов, более 20 700 точек</li>
<li><a href="/download/">Скачать приложения для Windows и Android</a> и <a href="/guide/">инструкция</a></li>
</ul>
<h2>Частые вопросы</h2>
<h3>Это бесплатно?</h3>
<p>Да, все функции бесплатны. На сайте показывается реклама, а при желании проект можно поддержать.</p>
<h3>Не забанят ли мой игровой аккаунт?</h3>
<p>Byeolji не трогает файлы и память игры — он только смотрит на экран, чтобы определить ваше положение. Он лишь рисует слой поверх игры и никогда не играет за вас.</p>
<h3>Какие устройства поддерживаются?</h3>
<p>Windows 10/11 64-бит и Android 11 или новее. Веб-карта работает в любом современном браузере.</p>
<h3>Зачем нужно разрешение на трансляцию экрана?</h3>
<p>Только чтобы отслеживание в реальном времени на Android распознавало игровую карту. Экран обрабатывается на устройстве и никуда не отправляется.</p>
<h3>Где хранится мой прогресс?</h3>
<p>Без входа — только на этом устройстве. После входа — на сервере аккаунта, и он доступен на других ваших устройствах. При удалении аккаунта прогресс тоже удаляется.</p>
<h3>На карте не хватает некоторых точек.</h3>
<p>Сразу после обновления игры некоторых точек может не быть. Данные постоянно обновляются.</p>
<h3>Будут ли другие игры?</h3>
<p>Мы планируем со временем добавлять новые.</p>
<h2>Связь</h2>
<p>Сообщения об ошибках, предложения и другие вопросы присылайте на <a href="mailto:support@byeolji.app">support@byeolji.app</a>.</p>
<p class="note">Byeolji — личный фанатский проект, не связанный с HoYoverse и Kuro Games. Права на Genshin Impact, Wuthering Waves, их игровые данные и изображения принадлежат HoYoverse и Kuro Games соответственно.</p>
'''
A['id'] = '''
<h1 class="page-title">Tentang Byeolji</h1>
<p>Byeolji adalah alat bantu game gratis yang menampilkan lokasi sumber daya dalam game di peta. Saat ini mendukung Genshin Impact dan Wuthering Waves. Bisa dipakai dengan tiga cara: peta web, aplikasi overlay Windows, dan aplikasi Android (beta), dengan progres yang tersambung lewat satu akun. Ini adalah proyek penggemar yang dibuat dan dikelola oleh satu orang.</p>
<ul>
<li><a href="/genshin/map/">Peta web Genshin Impact</a>: 14 wilayah, lebih dari 105 ribu lokasi</li>
<li><a href="/wuwa/map/">Peta web Wuthering Waves</a>: 15 wilayah, lebih dari 20.700 lokasi</li>
<li><a href="/download/">Unduh aplikasi Windows dan Android</a> serta <a href="/guide/">cara pakai</a></li>
</ul>
<h2>FAQ</h2>
<h3>Apakah gratis?</h3>
<p>Ya, semua fitur gratis. Situs ini menampilkan iklan, dan kamu bisa mendukung proyek ini jika mau.</p>
<h3>Apakah akun game bisa kena banned?</h3>
<p>Byeolji tidak menyentuh file atau memori game; ia hanya melihat layar untuk menemukan posisimu. Ia hanya menampilkan gambar di atas game dan tidak pernah memainkan game untukmu.</p>
<h3>Perangkat apa yang didukung?</h3>
<p>Windows 10/11 64-bit dan Android 11 ke atas. Peta web bisa dipakai di browser modern mana pun.</p>
<h3>Kenapa perlu izin berbagi layar?</h3>
<p>Hanya agar pelacakan langsung di Android bisa mengenali peta game. Layar diproses di perangkatmu dan tidak pernah dikirim ke mana pun.</p>
<h3>Di mana progres disimpan?</h3>
<p>Tanpa masuk akun, hanya di perangkat itu. Setelah masuk, progres disimpan di server akun dan tersambung ke perangkat lain. Jika akun dihapus, progres juga ikut terhapus.</p>
<h3>Ada lokasi yang tidak ada di peta.</h3>
<p>Tepat setelah pembaruan game, beberapa titik mungkin belum ada. Data terus diperbarui.</p>
<h3>Apakah akan mendukung game lain?</h3>
<p>Kami berencana menambahkannya seiring waktu.</p>
<h2>Kontak</h2>
<p>Untuk laporan bug, saran, dan pertanyaan lain, kirim email ke <a href="mailto:support@byeolji.app">support@byeolji.app</a>.</p>
<p class="note">Byeolji adalah proyek penggemar pribadi yang tidak terkait dengan HoYoverse maupun Kuro Games. Hak atas Genshin Impact, Wuthering Waves, serta data dan gambar game-nya masing-masing dimiliki HoYoverse dan Kuro Games.</p>
'''
A['es'] = '''
<h1 class="page-title">Acerca de Byeolji</h1>
<p>Byeolji es una herramienta gratuita de ayuda para juegos que muestra en un mapa dónde están los recursos del juego. Ahora es compatible con Genshin Impact y Wuthering Waves. Puedes usarla de tres formas: el mapa web, la app superpuesta para Windows y la app de Android (beta), con el progreso unido en una sola cuenta. Es un proyecto de fans que crea y mantiene una sola persona.</p>
<ul>
<li><a href="/genshin/map/">Mapa web de Genshin Impact</a>: 14 regiones, más de 105 000 ubicaciones</li>
<li><a href="/wuwa/map/">Mapa web de Wuthering Waves</a>: 15 regiones, más de 20 700 ubicaciones</li>
<li><a href="/download/">Descarga de las apps para Windows y Android</a> y <a href="/guide/">cómo se usa</a></li>
</ul>
<h2>Preguntas frecuentes</h2>
<h3>¿Es gratis?</h3>
<p>Sí, todas las funciones son gratuitas. El sitio muestra anuncios y, si quieres, puedes apoyar el proyecto.</p>
<h3>¿Pueden banear mi cuenta del juego?</h3>
<p>Byeolji no toca los archivos ni la memoria del juego; solo mira la pantalla para encontrar tu posición. Solo dibuja una capa encima del juego y nunca juega por ti.</p>
<h3>¿Qué dispositivos son compatibles?</h3>
<p>Windows 10/11 de 64 bits y Android 11 o posterior. El mapa web funciona en cualquier navegador actual.</p>
<h3>¿Por qué pide permiso para compartir la pantalla?</h3>
<p>Solo para que el seguimiento en vivo de Android reconozca el mapa del juego. La pantalla se procesa en tu dispositivo y nunca se envía a ningún sitio.</p>
<h3>¿Dónde se guarda mi progreso?</h3>
<p>Sin iniciar sesión, solo en ese dispositivo. Con sesión iniciada, se guarda en el servidor de la cuenta y se comparte con tus otros dispositivos. Al eliminar la cuenta también se elimina el progreso.</p>
<h3>Faltan algunas ubicaciones.</h3>
<p>Justo después de una actualización del juego pueden faltar algunos puntos. Los datos se actualizan continuamente.</p>
<h3>¿Habrá otros juegos?</h3>
<p>Tenemos previsto añadir más con el tiempo.</p>
<h2>Contacto</h2>
<p>Para informar de errores, enviar sugerencias u otras consultas, escribe a <a href="mailto:support@byeolji.app">support@byeolji.app</a>.</p>
<p class="note">Byeolji es un proyecto personal de fans sin relación con HoYoverse ni con Kuro Games. Los derechos de Genshin Impact, Wuthering Waves y sus datos e imágenes pertenecen a HoYoverse y Kuro Games, respectivamente.</p>
'''

/* 10년 뒤 예상도 보기(future.html, 2026-12-24). 보기 다섯 + 2036년 한 해만 그린 보기 셋(walk 물가 산책길, lake 이동호수공원, loop 호수 둘레길) + 드론 영상(fly). 바로 가는 주소는 future.html#v-songjeon, #v-fly처럼 쓴다.
   점·선 자리와 있는 그림 목록 = data/future.js (바깥 저장소 예상도/scripts/export.py가 만든다). 글은 이 파일 PINS·YEARS·NEWS에서 고친다.
   글을 고치면 future.html 아래 글, works.html, data/plan.js와 숫자가 맞는지 본다. */
(() => {
  const F = window.FUTURE, $ = (id) => document.getElementById(id), fx = $("fx");
  if (!F || !fx) return;
  const VIEWS = [["hero", "하늘에서"], ["fly", "드론 영상"], ["songjeon", "송전리 시내"], ["lake", "이동호수공원"], ["loop", "호수 둘레길"], ["walk", "물가 산책길"], ["fab", "반도체 산단"], ["town", "이동 신도시"], ["map", "지도처럼"]];
  const NOW = 2027;   // '지금'이라고 부르는 해(2026-12-25 사용자 지시로 2026 → 2027). 그림은 2026년 말 자료로 그렸다. 해가 바뀌면 여기와 예상도/scripts/shots.py의 NOW를 같이 고치고, 그림 이름은 export.py가 맞춘다
  const YEARS = [
    [NOW, "지금", "국가산단 1공구 공사가 2026년 10월 28일 시작됐습니다. 그림은 땅을 파기 전 모습입니다. 국도 45호선은 아직 지금 자리(노란 선)로 다니고, 하늘색 점선이 옮겨 갈 자리입니다."],
    [2030, "", "팹 1호기가 돌고(가동 목표 2029년 10월) 2호기를 짓는 모습입니다. 국도 45호선 새 길(하늘색 점선)은 공사 중이라 차는 아직 지금 길로 다닙니다. 국지도 84호선은 열려 있습니다(2028년 말 목표)."],
    [2033, "", "팹 세 기가 서고 4호기 터를 닦습니다. 국도 45호선이 새 길로 바뀌었고, 이동 신도시는 첫 입주(2033년 말 목표)를 맞습니다."],
    [2036, `${2036 - NOW}년 뒤`, "팹 네 기가 돌고 5호기를 짓습니다. 이동 신도시에는 입주한 단지와 아직 짓는 단지가 섞여 있습니다."],
    [2040, "완공 목표", "팹 여섯 기가 모두 완공되는 해입니다(정부 목표). 이동 신도시도 다 들어선 모습으로 그렸습니다."]];
  // 송전리 시내 보기의 글. 시내 건물은 해가 바뀌어도 지금 모습 그대로다(바뀐다는 발표를 확인하지 못해서)
  const TOWN = {
    [NOW]: "송전리 시내를 남쪽 하늘에서 본 지금 모습입니다. 가운데가 송전초·송전중학교이고, 그 뒤 들판과 언덕이 국가산단이 들어설 자리입니다.",
    2030: "시내 뒤로 팹 1호기가 서고 2호기를 짓고 있습니다. 시내 건물은 바뀐다는 발표를 확인하지 못해 지금 모습 그대로 두었습니다.",
    2033: "시내 북쪽으로 국도 45호선 새 길과 다리가 지나갑니다. 왼쪽 뒤 아파트는 송전3지구이고, 입주 시기는 발표되지 않아 어림으로 넣었습니다.",
    2036: "시내 뒤로 팹 네 기가 돌고 5호기를 짓습니다. 시내 건물은 지금 모습 그대로 둔 것이라, 실제로는 새 건물이 더 들어설 수 있습니다.",
    2040: "팹 여섯 기가 모두 완공되는 해입니다(정부 목표). 시내 건물은 지금 모습 그대로 두었습니다." };
  // 해를 바꾸면 그림 위에 잠깐 뜨는 글(아래 say). 그해부터의 모습을 적는다. 앞에 보던 해와 글이 다르면 '달라진 것'이고 빈 글은 띄우지 않는다. 거꾸로 돌아가도 맞는 말이어야 한다
  const NEWS = {
    fab: { c: "var(--c-fab)", [NOW]: "산단은 땅을 파기 전", 2030: "팹 1호기 가동, 2호기 짓는 중", 2033: "팹 3기 가동, 4호기 터 닦는 중", 2036: "팹 4기 가동, 5호기 짓는 중", 2040: "팹 6기 모두 가동" },
    land: { c: "var(--c-fab)", 2030: "산단 동쪽은 땅 고르는 중", 2033: "" },
    r45: { c: "#4FC3FF", 2033: "45호선 새 길 개통" }, r45a: { c: "var(--c-road)", [NOW]: "45호선은 지금 길 그대로", 2033: "" }, r84: { c: "#4FC3FF", [NOW]: "84호선은 공사 중", 2030: "84호선 새 길 개통" },
    town: { c: "var(--c-home)", [NOW]: "신도시 짓기 전", 2030: "신도시 땅 고르는 중", 2033: "신도시 첫 입주", 2036: "신도시 입주 중, 일부는 공사 중", 2040: "신도시 완성" },
    s3: { c: "var(--c-home)", [NOW]: "송전3지구 들어서기 전", 2033: "송전3지구 아파트 들어섬" }, cl: { c: "var(--c-home)", 2030: "천리지구 아파트 들어섬" },
    sj: { c: "var(--c-spot)", [NOW]: "송전리 시내는 지금 모습으로 둠" } };   // sj는 시내만 보이고 달라진 것이 모두 화면 밖일 때만
  const SAY = { hero: "fab r45 r45a town s3 land cl r84", songjeon: "fab r45 r45a s3 land", fab: "fab r45 r45a s3 land town cl", town: "town fab r45 r45a", map: "fab r45 r45a town s3 land cl r84" };   // 보기마다 띄울 것, 앞에 적은 것이 먼저
  // 한 해만 그린 보기: 연도 고르기와 이름표 켜고 끄기를 치우고, 다른 보기로 가면 보던 해로 돌아간다. '지금과 비교'는 지금 그림이 있는 보기(lake)에만 나온다
  const ONE = { walk: 2036, lake: 2036, loop: 2036 };
  const CAP = {
    lake: "용인시가 구상하는 이동호수공원을 2036년 가을 모습으로 그려 봤습니다. 온실정원, 복합문화센터, 호수카페, 둘레길은 시가 2026년 3월에 밝힌 시설이지만 배치도는 나오지 않았습니다. 그래서 자리와 모양, 크기는 모두 어림입니다. 2026년 12월 초까지 경기도 승인이 나지 않았고, 착공·완공 날짜도 나오지 않았습니다. ‘지금과 비교’를 누르면 지금의 논과 물가가 보입니다.",   // 근거: 용인시 발표 2026-03-16, 시의회 12-03 답변(아래 S.lake~lake3). 그림은 예상도/scripts/hifi/lake.py
    loop: "저수지 북쪽 물가에 새 덱이 놓였다고 보고, 그 위에서 온실정원과 호수카페 쪽을 바라본 2036년 가을 모습입니다. 용인시는 저수지 둘레 13km와 송전천·용덕사천 8.5km를 이어 21.5km 둘레길을 만들겠다는 구상을 밝혔습니다(2026년 3월). 지금까지 놓인 둘레길은 2.2km입니다. 이 덱과 건물의 자리와 모양은 모두 어림입니다.",
    walk: "2036년 가을, 국가산단 안 물가에서 북쪽을 바라본 모습입니다. 앞의 넓은 물은 산단 도면의 저류지(빗물을 모아 두는 곳)이고 그 너머가 송전천입니다. 왼쪽 언덕 위가 팹, 높은 다리는 산단 양쪽을 잇는 횡단교량입니다. 용인시가 송전천 산책로를 만들어 이동호수공원과 잇겠다고 밝혔지만(2026년 3월) 설계는 찾지 못했습니다. 그래서 길의 자리와 모양, 물 높이, 나무·꽃, 언덕의 축대는 어림으로 그렸습니다." };   // 근거: 용인시 발표 2026-03-16(아시아경제·경기매일), 상위 계획 확정 전
  const FLY = "2036년 모습을 이동저수지에서 떠올라 송전리 시내, 국가산단, 이동 신도시 순서로 날아 봅니다. 실제 드론으로 찍은 것이 아니라 컴퓨터로 그린 예상도를 이어 만든 영상입니다.";
  const CHAPS = [[0, "이동저수지"], [5, "송전리 시내"], [11.5, "국가산단"], [19.5, "이동 신도시"], [33.5, "전체 모습"]];   // 영상 속 때(초), 예상도/scripts/flight.py WAY와 같다
  const LAYERS = [["fab", "팹·산단"], ["home", "아파트"], ["road", "도로"], ["rail", "철도(확정 전)"], ["park", "호수공원(구상)"], ["spot", "동네 시설"]];
  const STEP = ["", "건의·검토", "확정·준비", "공사 중", "완료"];
  const S = {
    city: ["용인시 안내", "https://www.yongin.go.kr/home/www/www19/www19_02_01/www19_02_01_01.jsp"], fab1: ["파이낸셜뉴스", "https://www.fnnews.com/news/202610041833530973"], fab0: ["경인일보 2023-03-15", "https://www.kyeongin.com/article/1631857"],
    six: ["연합뉴스 2024-01-15", "https://www.yna.co.kr/view/AKR20240115044900003"], town0: ["용인시 2023-11-15", "https://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=20231115144318730"], town: ["B tv 뉴스 2026-06-25", "https://news.skbroadband.com/news/articleView.html?idxno=230468"],
    biz: ["비즈워치", "https://news.bizwatch.co.kr/article/real_estate/2025/05/29/0045"], s3: ["용인시", "https://www.yongin.go.kr/home/www/www09/www09_02/www09_02_02/www09_02_02_27.jsp"], cl: ["아이뉴스24", "http://www.inews24.com/view/1817747"],
    kdi: ["KDI 적정성 검토 보고서", "https://pimac.kdi.re.kr/common/studydown.jsp?filename=U0bsTwCUeorEq3EdWTB4jQ%3D%3D&member_pub=2"], r45: ["대한경제", "https://www.dnews.co.kr/uhtml/view.jsp?idxno=202609081538352900163"], r450: ["연합뉴스 2024-03-25", "https://www.yna.co.kr/view/AKR20240325058500003"], r84: ["주간한국", "https://weekly.hankooki.com/news/articleView.html?idxno=7188795"],
    r82: ["경기도의회", "https://www.ggc.go.kr/site/cmt/xb/lwmkr/lawmakerpressrelease/298824"], r82b: ["용인시 2026-12-18", "http://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=20261218075823223"], hw: ["국토교통부 공고", "https://www.hscity.go.kr/www/user/bbs/BD_selectBbs.do?q_bbsCode=1088&q_bbscttSn=20261126100806812"],
    rail: ["국토교통부 2026-12-29", "https://www.molit.go.kr/USR/NEWS/m_71/dtl.jsp?lcmspage=1&id=95092815"], rail2: ["용인시 2026-12-31", "http://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=20261231075640379"], rail0: ["경인일보 2021-04-29", "https://www.kyeongin.com/article/1547894"], rail1: ["경인일보 2026-12-23", "https://www.kyeongin.com/article/1777428"], lake: ["연합뉴스", "https://www.yna.co.kr/view/AKR20260316050800061"],
    lake1: ["아시아경제 2026-03-16", "https://view.asiae.co.kr/article/2026031607532924117"], lake2: ["뉴스핌 2026-11-18", "https://www.newspim.com/news/view/20261118000792"], lake3: ["용인시의회 회의록 2026-12-03", "https://council.yongin.go.kr/viewer/minutes.do?uid=9007"], lake4: ["용인시 관광 블로그 2025-07-21", "https://blog.naver.com/touryongin/223941186741"] };
  S.osm = ["OpenStreetMap", "https://www.openstreetmap.org/#map=17/37.1405/127.1975"]; S.neis = ["나이스 교육정보 개방 포털", "https://open.neis.go.kr/"];
  // 그림은 그해 연말 모습이다(city.py fab가 연도 + 0.9로 셈한다). 아래도 같은 기준으로 센다
  // 팹 자리별 [완공, 착공] 해(예상도/scripts/city.py FABS와 같다). 1호기만 발표된 목표(착공 2028년, 가동 2029년 10월), 나머지는 2년에 1기 어림
  const FAB = { fab1: [2029.8, 2028], fab2: [2031.9, 2029.5], fab3: [2033.9, 2031.5], fab4: [2035.9, 2033.5], fab5: [2037.9, 2035.5], fab6: [2039.9, 2037.5] };
  const fab = (k, n) => ({ k, layer: "fab", name: `팹 ${n}호기`, from: Math.ceil(FAB[k][1] - .95), sub: (y) => (y + .95 >= FAB[k][0] ? "가동" : "짓는 중"), step: 2,
    text: n === 1 ? "반도체를 만드는 공장입니다. 착공 목표는 2028년, 가동 목표는 2029년 10월입니다." : "발표된 날짜가 없습니다. 2년에 한 기씩 짓는다는 증권사 추산에 맞춰 놓았고, 몇 호기가 이 자리에 서는지도 어림입니다.",
    was: n === 1 ? "2030년 말 첫 가동" : n === 6 ? "팹 5기였다가 2024년 1월에 6기로 늘었습니다" : "", now: n === 1 ? "2029년 10월 가동 목표" : n === 6 ? "산단 전체 2040년 완공 목표" : "", src: n === 1 ? [S.fab1, S.six] : [S.six, S.city] });
  const PINS = [   // 앞에 있을수록 이름표가 먼저 자리를 잡는다(겹치면 뒤쪽은 점으로)
    { k: "site", at: "fab1", layer: "fab", name: "국가산단 1공구", sub: () => "땅 고르는 중", from: NOW, to: NOW + 1, step: 3, text: "송전천 서쪽 약 345만㎡입니다. 2026년 10월 28일 부지 공사가 시작됐습니다.", was: "710만㎡, 300조 원, 팹 5기(2023-03-15)", now: "777만㎡, 360조 원, 팹 6기", src: [S.city, S.fab0] },
    { k: "town", layer: "home", name: "이동 신도시", sub: (y) => (y < 2028 ? "약 2만 세대 예정" : y < 2033 ? "땅 고르는 중" : y < 2036 ? "짓는 중" : "약 2만 세대"), from: NOW, step: 2, text: "덕성·천리·묵리·시미리 228만㎡입니다. 첫 입주 목표는 2033년 말이고, 지구계획은 2027년 상반기 승인이 목표입니다. 단지별 세대수와 층수는 아직 나오지 않아 그림 속 동 배치는 어림입니다.", was: "1만 6천 세대(2023-11-15)", now: "약 2만 세대, 4만 6천 명", src: [S.town, S.town0] },
    fab("fab1", 1), fab("fab4", 4),
    { k: "r45a", layer: "road", name: "지금 45호선", sub: () => "4차로", from: NOW, to: 2033, step: 4, text: "지금 차가 다니는 국도 45호선입니다. 산단 땅을 지나가기 때문에, 새 길이 열리면 이 구간은 없어지고 서쪽 새 길로 다닙니다.", src: [S.kdi, S.r45] },
    { k: "r45", layer: "road", c: "#4FC3FF", name: "45호선 새 길", sub: (y) => (y < 2028 ? "옮겨 갈 자리" : y < 2033 ? "공사 중" : "6차로"), from: NOW, step: 2, text: "산단 안에서는 송전천 서쪽으로 옮겨 약 3.4km를 새로 냅니다. 대부분은 땅 위에 흙을 쌓아 내는 길이고, 송전천을 건너는 두 곳(약 580m, 600m)이 긴 다리입니다. 넓히는 구간까지 합치면 12.53km, 8,911억 원입니다. 착공 목표는 2027년 12월, 공사기간은 1,800일입니다.", was: "2030년 말 개통 목표, 8차로(2024-03-25)", now: "2032년 말쯤 완공(착공 목표 + 공사기간으로 셈)", src: [S.kdi, S.r45, S.r450] },
    { k: "hansup", layer: "home", name: "한숲시티", sub: () => "6,725세대", from: NOW, step: 4, text: "남사읍 아곡리 e편한세상 용인 한숲시티 2~6단지입니다. 2018년부터 사람이 살고 있습니다.", src: [S.biz] },
    { k: "rail", layer: "rail", name: "경강선 연장", sub: () => "확정 전", from: NOW, step: 1, text: "경기광주에서 이동 신도시와 국가산단을 지나 남사까지 약 38km를 잇자고 용인·광주시가 건의한 안입니다. 2026년 12월 30일 고시된 국가철도망 계획에서 경강선 연장은 ‘추가 검토 사업’에 머물렀고, 용인시는 앞서 공청회에 나온 노선이 예전 안성행과 비슷하다고 밝혔습니다. 역 위치는 발표된 적이 없어 방향만 점선으로 그었습니다.", was: "안성까지 57.3km, 추가 검토(2021-04)", now: "남사까지 약 38km는 용인·광주시 건의안, 정부 계획은 추가 검토(2026-12)", src: [S.rail, S.rail2, S.rail1, S.rail0] },
    { k: "songjeon3", layer: "home", also: "lake", name: "송전3지구", sub: () => "1,284세대", from: 2033, step: 2, text: "이동읍 송전리 801 일대입니다. 2025년 5월 실시계획이 인가됐습니다. 입주 시기는 발표되지 않아 2033년 그림부터 넣은 것은 어림입니다.", src: [S.s3] },
    { k: "lake", layer: "park", name: "이동저수지", sub: () => "호수공원 구상", from: NOW, step: 1, text: "용인시가 둘레길 21.5km를 갖춘 호수공원을 구상하고 있습니다. 경기도 승인을 요청한 단계라 이 그림에는 시설을 짓지 않고, 저수지를 도는 13km 길의 방향만 점선으로 그었습니다. 구상대로 그려 본 모습은 ‘이동호수공원’ 보기에 있습니다.", src: [S.lake, S.lake3] },
    { k: "mark", layer: "home", name: "힐스테이트", sub: (y) => (y < 2028 ? "짓는 중" : "660세대"), from: NOW, step: 3, text: "남사읍 아곡리 힐스테이트 용인마크밸리, 최고 27층 7개 동입니다. 2027년 12월 입주 예정입니다.", src: [S.biz] },
    { k: "cheolli", layer: "home", name: "천리지구", sub: () => "763세대", from: 2030, step: 2, text: "이동읍 천리 지역주택조합 아파트입니다. 입주 시기는 공식 발표를 확인하지 못해, 2030년 그림부터 넣은 것은 어림입니다.", src: [S.cl] },
    { k: "sj_ele", only: "songjeon", layer: "spot", name: "송전초등학교", sub: () => "1919년부터", from: NOW, step: 4, text: "경기동로687번길에 있는 학교입니다. 건물 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.neis, S.osm] },
    { k: "sj_mid", only: "songjeon", layer: "spot", name: "송전중학교", sub: () => "1954년부터", from: NOW, step: 4, text: "송전초등학교 바로 옆에 있는 학교입니다. 건물 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.neis, S.osm] },
    { k: "sj_town", only: "songjeon", layer: "spot", name: "이동읍 행정복지센터", sub: () => "읍사무소", from: NOW, step: 4, text: "이동읍 민원을 보는 곳입니다. 바로 옆에 이동보건지소가 있습니다. 건물 모양은 어림입니다.", src: [S.osm] },
    { k: "sj_lib", only: "songjeon", layer: "spot", name: "이동꿈틀도서관", sub: () => "", from: NOW, step: 4, text: "송전세광엔리치타워 아파트 옆에 있는 도서관입니다. 건물 모양은 어림입니다.", src: [S.osm] },
    { k: "sj_apt", only: "songjeon lake", layer: "home", name: "송전세광엔리치타워", sub: () => "지금 있는 아파트", from: NOW, step: 4, text: "송전리에 지금 있는 아파트 단지입니다. 동 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.osm] },
    { k: "lk_culture", only: "lake loop", layer: "park", name: "복합문화센터", sub: () => "구상", from: 2036, step: 1, text: "시 구상에 들어 있는 시설입니다. 무엇이 들어가는지, 얼마나 큰지, 어디에 서는지는 나오지 않았습니다. 활처럼 휜 모양과 자리는 어림입니다.", src: [S.lake, S.lake1] },
    { k: "lk_green", only: "lake loop", layer: "park", name: "온실정원", sub: () => "구상", from: 2036, step: 1, text: "시 구상에 이름이 나온 시설입니다. 유리 온실의 모양과 크기, 자리는 어림입니다.", src: [S.lake, S.lake1] },
    { k: "lk_cafe", only: "lake loop", layer: "park", name: "호수카페", sub: () => "구상", from: 2036, step: 1, text: "시 구상에 이름이 나온 시설입니다. 물 위로 나온 모양과 자리는 어림입니다.", src: [S.lake, S.lake1] },
    { k: "lk_way", only: "lake loop", layer: "park", name: "둘레길", sub: () => "구상", from: 2036, step: 1, text: "저수지 둘레 13km에 송전천·용덕사천 산책로 8.5km를 이어 21.5km로 만든다는 구상입니다. 지금까지 놓인 길은 물가 덱과 다리 0.8km, 산책로 1.4km를 합쳐 2.2km입니다. 그림 속 길의 선은 어림입니다.", was: "", now: "", src: [S.lake, S.lake2] },
    { k: "lk_bridge", only: "lake", layer: "park", name: "걷는 다리", sub: () => "지금 있음", from: NOW, step: 4, text: "저수지 북쪽 끝에 지금 놓여 있는 다리입니다. 용인시 관광 블로그 사진과 숲길 안내도를 보고 놓아서 자리와 모양이 조금 다를 수 있습니다.", src: [S.lake4] },
    { k: "lk_sport", only: "loop", layer: "park", name: "다목적 체육시설", sub: () => "구상", from: 2036, step: 1, text: "시 구상에 들어 있는 시설입니다. 체육관 모양과 자리는 어림입니다.", src: [S.lake, S.lake1] },
    fab("fab2", 2), fab("fab3", 3), fab("fab5", 5), fab("fab6", 6),
    { k: "r84", layer: "road", c: "#4FC3FF", name: "국지도 84호선", sub: (y) => (y < 2029 ? "공사 중" : "4차로 새 길"), from: NOW, step: 3, text: "이동읍 천리에서 동탄 쪽으로 바로 가는 4차로 새 길입니다. 용인 구간 공정률 85%, 2028년 말 개통 목표입니다.", src: [S.r84] },
    { k: "r82", layer: "road", name: "국지도 82호선", sub: () => "4차로 설계 중", from: NOW, step: 2, text: "남사읍 북리~이동읍 송전리 5.1km(사업 이름 ‘장지~남사’)를 4차로로 넓히는 설계가 진행 중입니다. 설계는 2027년 말까지가 목표이고 보상은 2028년에 시작할 예정입니다. 공사 시기는 나오지 않았습니다.", was: "2차로 계획", now: "4차로로 변경", src: [S.r82, S.r82b] },
    { k: "hw", layer: "road", name: "반도체고속도로", sub: () => "확정 전", from: NOW, step: 1, text: "화성 양감에서 안성 일죽까지 45.3km 민자 고속도로입니다. 환경영향평가 초안을 공람 중이고 노선 확정 전이라 방향만 점선으로 그었습니다.", src: [S.hw] },
    { k: "rail_semi", layer: "rail", name: "반도체선", sub: () => "확정 전", from: NOW, step: 1, text: "경기남부동서횡단선이라고도 합니다. 화성 전곡항에서 동탄, 남사·이동, 원삼을 지나 이천 부발까지 동서로 잇자는 안이고, 2026년 12월 30일 고시된 계획에서 ‘추가 검토 사업’입니다.", src: [S.rail2, S.rail] },
    { k: "power", layer: "fab", name: "발전소", sub: () => "산단 안 3곳", from: 2033, step: 2, text: "산단에 전기를 대는 발전소 자리입니다. 건물 모양은 어림입니다.", src: [S.city] },
    { k: "partner", layer: "fab", name: "협력업체 자리", sub: () => "약 70곳", from: 2030, step: 2, text: "소재·부품·장비 회사가 들어올 땅입니다. 건물 수와 모양은 어림입니다.", src: [S.city] }];
  // r45 = 자리를 옮기지 않는 앞뒤 구간(해마다 노랑이 맞다) · r45a = 2033년에 없어지는 옛 구간 · r45new = 새 구간
  // 선 종류: now 지금 있는 길(노랑) · open 새로 난 길(하늘색) · plan 정해졌지만 아직 못 다니는 새 길(하늘색 긴 점선) · idea 확정 전, 방향만(잔 점선)
  const ROADS = { r45: ["road", () => "now"], r45a: ["road", (y) => (y < 2033 ? "now" : "")], r45new: ["road", (y) => (y < 2033 ? "plan" : "open")], r84: ["road", (y) => (y < 2029 ? "plan" : "open")], r82: ["road", () => (st.view === "map" ? "thin" : "")], hw: ["road", () => "idea"], rail_kg: ["rail", () => "idea"], rail_semi: ["rail", () => "idea"], lakeway: ["park", () => "idea"] };   // lakeway 저수지 둘레길 구상

  const st = { view: "hero", y: 2036, night: false, cmp: false, cut: .5, on: new Set(LAYERS.map((l) => l[0])), card: null };
  const stage = $("fx-stage"), scr = $("fx-scroll"), cv = $("fx-canvas"), A = $("fx-a"), B = $("fx-b"), bef = $("fx-before"), card = $("fx-card"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const has = (v, y, n) => F.shots.includes(`${v}-${y}${n ? "n" : ""}`), file = (v, y, n, z) => `img/future/${v}-${y}${n ? "n" : ""}-${z}.webp?v=${F.ver}`, ratio = () => (st.view === "map" ? 5 / 6 : 1.5);

  /* ── 그림: 작은 것을 먼저 보이고, 화면이 크면 큰 것으로 바꾼다 ── */
  let front = A, turn = 0; const got = new Set();   // got 이미 받은 큰 그림. 다시 볼 때는 흐린 작은 그림을 거치지 않는다
  const load = (im, src) => { im.src = src; return im.decode ? im.decode().catch(() => {}) : new Promise((r) => { im.onload = im.onerror = r; }); };
  const big = () => cv.clientWidth * Math.min(devicePixelRatio || 1, 2.5) > (st.view === "map" ? 1000 : 1350);
  async function paint() {
    const me = ++turn, n = st.night, back = front === A ? B : A, alt = `${st.y}년 이동·남사 예상도, ${VIEWS.find((v) => v[0] === st.view)[1]}${n ? ", 밤" : ""}`;
    const l = file(st.view, st.y, n, "l"), src = big() && got.has(l) ? l : file(st.view, st.y, n, "s");
    await load(new Image(), src); if (me !== turn) return;   // 다 받은 뒤에 갈아 끼운다(바로 앞 그림이 아직 밑에 깔려 있을 수 있다)
    back.src = src; back.alt = alt; back.classList.add("on"); front.classList.remove("on"); front.alt = ""; front = back;
    if (st.cmp && bef.dataset.k !== st.view + n) { bef.dataset.k = st.view + n; load(bef, file(st.view, NOW, n, "s")); }
    sharp();
  }
  async function sharp() {   // 화면이 크거나 그림을 키웠으면 큰 그림으로 바꾼다. 이미 큰 그림이면 아무것도 하지 않는다
    if (st.view === "fly" || !big()) return; const me = turn;
    for (const [el, y] of st.cmp ? [[front, st.y], [bef, NOW]] : [[front, st.y]]) {
      const s = file(st.view, y, st.night, "l"), im = new Image(); im.src = s; if (el.src === im.src) continue;
      try { await im.decode(); } catch { return; } got.add(s); if (me !== turn) return; el.src = im.src;
    }
    if ((st.flip || z > 1) && !(navigator.connection || {}).saveData) {   // 해를 바꿔 가며 보거나 키워 보는 중이면 앞뒤 해의 큰 그림을 미리 받는다
      const i = YEARS.findIndex((v) => v[0] === st.y);
      for (const q of [YEARS[i + 1], YEARS[i - 1]]) { const s = q && has(st.view, q[0], st.night) && file(st.view, q[0], st.night, "l"); if (s && !got.has(s)) { const im = new Image(); im.onload = () => got.add(s); im.src = s; } }
    }
  }

  /* ── 화면 크기: 세로로 긴 화면에서는 그림을 높이에 맞추고 옆으로 민다. z배로 키우면 사방으로 민다 ── */
  let z = 1; const ZB = $("fx-one"), lim = (v, hi, lo = 0) => Math.max(lo, Math.min(hi, v)), free = () => z > 1 || fx.classList.contains("full");   // free = 위아래로도 밀 수 있나
  const base = () => Math.max(stage.clientWidth, stage.clientHeight * ratio()), far = () => Math.max(2, (st.view === "map" ? 3240 : 4320) / base());   // 1배일 때 그림 폭 · 가장 크게(큰 그림 폭의 1.8배까지)
  const spot = (x, y) => { const a = cv.getBoundingClientRect(), s = stage.getBoundingClientRect(); return [(x + s.left - a.left) / (a.width || 1), (y + s.top - a.top) / (a.height || 1)]; };   // 화면 (x, y)에 그림의 어디가 있나(0~1)
  function put(u, v, x, y) {   // 그림의 (u, v) 자리가 화면 (x, y)에 오게 크기와 민 거리를 맞춘다. 끝에서는 멈추고, 그때 (x, y)에 온 자리를 돌려준다
    const w = stage.clientWidth, h = stage.clientHeight, cw = base() * z, ch = cw / ratio(), f = free(), off = Math.round(Math.max(0, (ch - h) * .55)), l = lim(u * cw - x, cw - w), t = f ? lim(v * ch - y, ch - h) : off;
    fx.classList.toggle("near", z > 1); ZB.hidden = z === 1;
    cv.style.width = cw + "px"; cv.style.height = ch + "px"; cv.style.marginTop = f ? 0 : -off + "px"; scr.scrollLeft = l; scr.scrollTop = f ? t : 0; cut();
    return [(l + x) / cw, (t + y) / ch];
  }
  function fit(center, mid) {   // 보기를 바꾸면(center) 1배로. 화면 크기만 바뀌면 키워 둔 그림은 보이던 크기와 가운데를 지킨다
    if (st.view === "fly") return; halt(); g = null; fx.classList.remove("grab", "move");
    const w = stage.clientWidth, h = stage.clientHeight, [u, v] = mid || spot(w / 2, h / 2); z = center != null || z === 1 ? 1 : lim(cv.offsetWidth / base(), far(), 1); if (z < 1.08) z = 1;
    if (z > 1) put(u, v, w / 2, h / 2); else put(center == null ? u : center, .55, w / 2, h * .55);
    tidy(); $("fx-hint").hidden = cv.clientWidth <= w + 4;
  }

  /* ── 점과 선 ── */
  const lit = (p) => (ONE[st.view] ? (p.only || p.also || "").includes(st.view) : st.on.has(p.layer) && (!p.only || p.only.includes(st.view))) && st.y >= p.from && (!p.to || st.y < p.to);
  function overlay() {
    const V = F.views[st.view] || { pins: {}, lines: {} }, box = $("fx-pins"); box.textContent = "";
    for (const p of PINS) {
      const at = V.pins[p.at || p.k]; if (!at || !lit(p) || at[1] < .04 || at[0] < .015 || at[0] > .985) continue;
      const b = document.createElement("button"); b.type = "button"; b.dataset.k = p.k; b.className = "fx-pin"; b.style.cssText = `left:${at[0] * 100}%;top:${at[1] * 100}%;--c:${p.c || `var(--c-${p.layer})`}`; b.setAttribute("aria-expanded", st.card === p.k); b.setAttribute("aria-label", [p.name, p.sub(st.y), "설명 보기"].filter(Boolean).join(", "));
      b.innerHTML = `<span>${esc(p.name)}${p.sub(st.y) ? ` <small>${esc(p.sub(st.y))}</small>` : ""}</span>`; b.onclick = () => open(p, b); box.append(b);
    }
    const col = { now: "#FFD65A", thin: "#FFD65A", open: "#4FC3FF", plan: "#4FC3FF" }; let s = "";
    for (const [k, [layer, kind]] of Object.entries(ROADS)) {
      const t = st.on.has(layer) ? kind(st.y) : ""; if (!t) continue;
      const c = t === "idea" ? ({ rail: "#C9B2FF", park: "#A6F2C4" }[layer] || "#4FC3FF") : col[t];
      for (const g of V.lines[k] || []) { const d = "M" + g.map((q) => `${(q[0] * 1000).toFixed(1)} ${(q[1] * 1000).toFixed(1)}`).join("L"), edge = `<path class="edge" d="${d}"/>`; s += t === "idea" ? `${edge}<path class="dash" stroke="${c}" d="${d}"/>` : t === "plan" ? `${edge}<path class="plan" stroke="${c}" d="${d}"/>` : t === "thin" ? `${edge}<path class="thin" stroke="${c}" d="${d}"/>` : `<path class="base" style="color:${c}" stroke="${c}" d="${d}"/><path class="flow" d="${d}"/>`; }
    }
    $("fx-lines").innerHTML = s; tidy();
  }
  function tidy() {   // 이름표끼리 겹치거나 화면 글과 겹치면 점으로 줄인다
    if (NB.classList.contains("on")) aim();
    const W = cv.clientWidth, c0 = cv.getBoundingClientRect(), done = [...fx.querySelectorAll(".fx-tools, .fx-year, .fx-time, .fx-now.on")].filter((e) => e.offsetWidth).map((e) => { const r = e.getBoundingClientRect(); return [r.left - c0.left, r.top - c0.top - (e.dataset.mark ? 20 : 0), r.right - c0.left, r.bottom - c0.top]; });   // 위쪽 단추, 큰 연도, 화면을 따라 올라온 연도 줄(과 그 위 밝힘 글) 자리도 비워 둔다
    const yr = fx.querySelector(".fx-year").getBoundingClientRect(), y0 = yr.left - c0.left - 9, y1 = yr.top - c0.top - 9;
    for (const b of $("fx-pins").children) {
      b.classList.remove("dot", "under"); const x = b.offsetLeft - b.offsetWidth / 2, y = b.offsetTop - b.offsetHeight, r = [x - 3, y - 2, x + b.offsetWidth + 3, y + b.offsetHeight - 14];
      if (r[0] < 0 || r[2] > W || done.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) b.classList.add("dot"); else done.push(r);
      if (b.classList.contains("dot") && b.offsetLeft > y0 && b.offsetLeft < y0 + yr.width + 18 && b.offsetTop > y1 && b.offsetTop < y1 + yr.height + 18) b.classList.add("under");   // 큰 연도 글 밑에 깔린 점은 감춘다. 그림을 밀면 다시 나온다
    }
  }
  function open(p, b) {
    if (st.card === p.k) return shut(); st.card = p.k; hush();
    for (const q of $("fx-pins").children) q.setAttribute("aria-expanded", q === b);
    card.innerHTML = `<button class="x" type="button" aria-label="닫기">×</button><h3 id="fx-card-t" tabindex="-1">${esc(p.name)}</h3><span class="stage" data-step="${p.step}"><span class="bar"><i></i><i></i><i></i><i></i></span>지금 단계: ${STEP[p.step]}</span><p>${esc(p.text)}</p>`
      + (p.was || p.now ? `<dl>${p.was ? `<div><dt>처음</dt><dd>${esc(p.was)}</dd></div>` : ""}${p.now ? `<div><dt>지금 계획</dt><dd>${esc(p.now)}</dd></div>` : ""}</dl>` : "")
      + `<p class="src">출처: ${p.src.map((s) => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(" · ")}</p>`;
    card.hidden = false; card.scrollTop = 0; card.querySelector(".x").onclick = shut; card.querySelector("h3").focus({ preventScroll: true });
    const under = stage.getBoundingClientRect().bottom + YB.parentNode.offsetHeight - document.documentElement.clientHeight; if (under > 0 && mine() && getComputedStyle(YB.parentNode).position === "sticky") scrollBy({ top: under, behavior: "smooth" });   // 휴대폰: 카드와 연도 단추가 화면 아래로 잘리지 않게
    const w = stage.clientWidth, to = { left: b.offsetLeft - w / 2, behavior: "smooth" }; if (z > 1) to.top = b.offsetTop - Math.max(120, card.offsetTop * .62);   // 키운 그림에서는 카드 위 빈자리에 오게
    if (cv.clientWidth > w + 4) { halt(); scr.scrollTo(to); }
  }
  function shut() {   // 카드 안에 있던 초점은 눌렀던 점으로 돌려준다(키보드·화면 읽기, Codex 검수 12-24)
    const k = st.card, back = card.contains(document.activeElement); st.card = null; card.hidden = true;
    for (const q of $("fx-pins").children) { q.setAttribute("aria-expanded", "false"); if (back && q.dataset.k === k) q.focus({ preventScroll: true }); }
  }

  /* ── 해를 바꾸면 '달라진 것'을 그림 위에 잠깐 띄운다(2026-12-25). 키운 그림에서는 아래 설명 글이 안 보여서 ──
     앞에 보던 해(비교 중이면 지금)와 견줘 세 가지까지. 보이는 곳의 것이 먼저고, 화면 밖의 것은 가까운 것부터 그쪽을 가리키는 화살표를 붙인다.
     화면 읽기에서는 뺀다(같은 내용을 아래 설명 글이 읽어 준다). 자리는 data/future.js의 spots(예상도/scripts/overlay.py) */
  const NB = $("fx-now"); let said = 0;
  const tell = (k, y) => { let t = ""; for (const q in NEWS[k]) if (q <= y) t = NEWS[k][q]; return t; };
  function where(k, from) {   // 그 글의 자리. 팹은 모습이 바뀐 호기와, 그 사이에 바뀐 산단 땅(서쪽은 2030년, 동쪽은 2033년 그림부터 지금 계획 모습)
    const V = F.views[st.view], S = V.spots || {}, on = (f, y) => (y + .95 >= FAB[f][0]) + (y + .95 >= FAB[f][1]), past = (t) => (from < t) !== (st.y < t);
    const all = k === "fab" ? [...Object.keys(FAB).filter((f) => on(f, from) !== on(f, st.y)), past(2030) && "west", (past(2030) || past(2033)) && !tell("land", st.y) && "land"] : [k];
    return all.flatMap((n) => S[n] || (V.lines[n === "r45" ? "r45new" : n] || []).flat()).filter(([u, v]) => u > 0 && u < 1 && v > 0 && v < 1);
  }
  function reach(at) {   // 지금 보이는 곳에서 그 자리까지 [몇 px, 그쪽 각도(위쪽이 0)]. 보이면 0px. 휴대폰에서 위쪽 단추와 아래쪽 글에 가린 띠는 안 보이는 것으로 친다
    const s = stage.getBoundingClientRect(), bar = YB.parentNode.getBoundingClientRect().top, on = getComputedStyle(YB.parentNode).position === "relative" ? 0 : 52, [a, b] = spot(0, Math.max(on, -s.top)), [c, d] = spot(s.width, Math.min(s.height, bar - s.top - on, innerHeight - s.top)), W = cv.clientWidth, T = cv.clientHeight; let best = 1e9, p;
    for (const q of at) { const far = Math.hypot(Math.max(a - q[0], 0, q[0] - c) * W, Math.max(b - q[1], 0, q[1] - d) * T); if (far < best) { best = far; p = q; } }
    return [best < 1 ? 0 : best, Math.round(Math.atan2((p[1] - (b + d) / 2) * T, (p[0] - (a + c) / 2) * W) * 57.3) + 90];
  }
  function aim() { for (const b of NB.children) { const [far, deg] = reach(b.at); b.classList.toggle("far", far > 0); b.firstChild.style.transform = far ? `rotate(${deg}deg)` : ""; } }
  const hush = () => { clearTimeout(said); if (!NB.classList.contains("on")) return; NB.classList.remove("on"); fx.classList.remove("told"); if (!g) tidy(); };
  function say(from) {
    const base = st.cmp ? NOW : from; st.from = from; clearTimeout(said);
    const list = (SAY[st.view] ? SAY[st.view].split(" ") : []).map((k) => ({ k, t: tell(k, st.y), at: where(k, base) })).filter((n) => n.t && n.at.length && n.t !== tell(n.k, base)); if (!list.length || !card.hidden) return hush();
    list.forEach((n) => { n.far = reach(n.at)[0]; }); list.sort((p, q) => p.far - q.far);
    const sj = where("sj"); if (list[0].far && sj.length && !reach(sj)[0]) list.unshift({ k: "sj", t: tell("sj", st.y), at: sj });
    const key = [st.view, base, st.y].join(); if (!NB.classList.contains("on") || NB.dataset.key !== key) {   // 같은 해를 다시 누르면 글은 그대로 두고 시간만 늘린다
      NB.dataset.key = key; NB.innerHTML = list.slice(0, 3).map((n, i) => `<span style="--c:${NEWS[n.k].c};--i:${i}"><i></i>${n.t}</span>`).join(""); [...NB.children].forEach((b, i) => { b.at = list[i].at; });
      NB.style.width = ""; while (NB.children.length > 1 && NB.offsetHeight > 70) NB.lastChild.remove();   // 좁은 화면에서도 두 줄까지만
      const all = [...NB.children], low = all.filter((b) => b.offsetTop > all[0].offsetTop), wide = (q) => q[q.length - 1].offsetLeft + q[q.length - 1].offsetWidth - q[0].offsetLeft;
      if (low.length) NB.style.width = Math.max(wide(all.slice(0, -low.length)), wide(low)) + 2 * parseFloat(getComputedStyle(NB).paddingLeft) + 2 + "px";   // 두 줄이면 상자를 글 폭에 맞춘다(그림을 덜 가리게)
    }
    NB.classList.add("on"); fx.classList.add("told"); aim(); said = setTimeout(hush, 5000);
  }

  /* ── 지금과 비교 ── */
  const H = $("fx-handle"), HI = H.querySelector("input");
  function cut() {
    H.hidden = bef.hidden = !st.cmp; if (!st.cmp) return;
    const w = stage.clientWidth, x = st.cut * w; H.style.left = x + "px"; bef.style.clipPath = `inset(0 ${Math.max(0, cv.clientWidth - scr.scrollLeft - x)}px 0 0)`; HI.value = Math.round(st.cut * 100);
  }
  H.addEventListener("pointerdown", (e) => { H.setPointerCapture(e.pointerId); e.preventDefault(); });
  H.addEventListener("pointermove", (e) => { if (H.hasPointerCapture(e.pointerId)) { const r = stage.getBoundingClientRect(); st.cut = Math.min(.98, Math.max(.02, (e.clientX - r.left) / r.width)); cut(); } });
  HI.addEventListener("input", () => { st.cut = HI.value / 100; cut(); });
  let still = 0; scr.addEventListener("scroll", () => { if (st.cmp) cut(); clearTimeout(still); still = setTimeout(tidy, 140); if (scr.dataset.ready) $("fx-hint").classList.add("off"); }, { passive: true });

  /* ── 손가락: 두 손가락으로 벌리면 그림만 커지고, 한 손가락으로 사방으로 민다(2026-12-25) ──
     브라우저에 맡겼을 때는 쪽 전체가 커진 뒤, 옆으로 미는 이 상자가 손가락을 가져가 위아래로 움직이지 않았다(사용자 아이폰 녹화: 옆 1,783 · 위아래 0).
     그래서 벌리기와 끌기를 여기서 직접 한다. 1배에서 위아래로 미는 것만 브라우저에 맡겨 쪽이 넘어가게 둔다.
     쪽이 이미 커져 있으면(.pz) 손대지 않는다. 그래야 그림 위에서도 쪽을 움직이고 도로 줄일 수 있다. */
  const vv = window.visualViewport, mine = () => st.view !== "fly" && !(vv && vv.scale > 1.02);
  const TB = stage.querySelector(".fx-tools"); let g = null, roll = 0, tapped = null;   // g 지금 잡은 손가락 · roll 저절로 움직이는 중(미끄러짐, 두 번 두드리기) · tapped 바로 앞 두드림
  const halt = () => { const on = !!roll; cancelAnimationFrame(roll); roll = 0; return on; };
  const each = (fn) => { let t0 = 0; const f = (t) => { const dt = t0 ? t - t0 : 16; t0 = t; roll = requestAnimationFrame(f); if (!fn(dt)) halt(); }; halt(); roll = requestAnimationFrame(f); };
  const inside = (e) => Array.from(e.touches).filter((t) => stage.contains(t.target));   // 그림 위의 손가락만 센다. 폰을 쥔 엄지가 아래 글에 닿아 있어도 벌리기로 치지 않는다
  const hands = (e) => { const r = stage.getBoundingClientRect(); return inside(e).slice(0, 2).map((t) => [t.clientX - r.left, t.clientY - r.top]); };
  const settle = () => { fx.classList.remove("grab", "move"); tidy(); sharp(); };
  function zoom(to, x, y) {   // 두 번 두드리기와 '원래 크기': (x, y) 자리를 붙잡고 부드럽게
    const from = z, [u, v] = spot(x, y); let t = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0; fx.classList.add("grab");
    each((dt) => { t = Math.min(1, t + dt / 240); z = t < 1 ? from + (to - from) * (1 - (1 - t) ** 3) : to; put(u, v, x, y); if (t === 1) settle(); return t < 1; });
  }
  function glide(vx, vy) {   // 손을 뗀 뒤 미끄러짐. 느려지는 정도는 아이폰 기본값(1ms마다 0.998배). 한 장면에 1px도 안 움직이면 멈춘다(멈춘 줄 알고 누른 것이 무시되지 않게)
    let x = scr.scrollLeft, y = scr.scrollTop; const X = cv.offsetWidth - stage.clientWidth, Y = free() ? cv.offsetHeight - stage.clientHeight : 0;
    each((dt) => { const k = .998 ** dt, s = (1 - k) * 500; x = lim(x - vx * s, X); y = lim(y - vy * s, Y); scr.scrollLeft = x; if (free()) scr.scrollTop = y; vx = x > 0 && x < X ? vx * k : 0; vy = y > 0 && y < Y ? vy * k : 0; const go = Math.hypot(vx, vy) > .06; if (!go) fx.classList.remove("move"); return go; });
  }
  function grab(e, more) {   // 지금 닿아 있는 손가락을 기준으로 새로 잡는다
    const [a, b] = hands(e);
    if (b) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, [u, v] = spot(x, y); g = { two: 1, d: Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), z, u, v }; fx.classList.add("grab"); }
    else g = { x: a[0], y: a[1], l: scr.scrollLeft, t: scr.scrollTop, at: e.timeStamp, log: [], ...more };
  }
  stage.addEventListener("touchstart", (e) => {
    const on = inside(e); if (!mine() || on.some((t) => card.contains(t.target) || H.contains(t.target)) || (on.length === 1 && TB.contains(e.target))) { g = null; return; }
    const was = halt(); grab(e, { tap: !was, stop: was }); if (g.two && e.cancelable) e.preventDefault();
  }, { passive: false });
  stage.addEventListener("touchmove", (e) => {
    if (!g) return; const [a, b] = hands(e);
    if (g.two) {
      if (!b) return; if (e.cancelable) e.preventDefault();
      const d = Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), want = g.z * d / g.d; z = lim(want, far(), 1); if (z !== want) { g.d = d; g.z = z; }   // 끝까지 갔으면 기준을 다시 잡아, 되돌릴 때 바로 따라온다
      [g.u, g.v] = put(g.u, g.v, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return;
    }
    if (!g.on) {
      const dx = a[0] - g.x, dy = a[1] - g.y, d = Math.hypot(dx, dy); if (d < 5) return;   // 아직 두드리는 중일 수 있다
      if (!free() && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }   // 1배에서 위아래 = 쪽 넘기기
      g.on = 1; g.x += dx * 5 / d; g.y += dy * 5 / d; fx.classList.add("move");
    }
    if (e.cancelable) e.preventDefault();
    const l = g.l + g.x - a[0], t = g.t + g.y - a[1], L = lim(l, cv.offsetWidth - stage.clientWidth), T = free() ? lim(t, cv.offsetHeight - stage.clientHeight) : 0; g.l += L - l; g.t += T - t;   // 끝에 닿으면 여기도 기준을 다시 잡는다
    scr.scrollLeft = L; if (free()) scr.scrollTop = T; g.log.push([e.timeStamp, a[0], a[1]]); while (g.log.length > 2 && e.timeStamp - g.log[0][0] > 120) g.log.shift();
  }, { passive: false });
  function lift(e) {
    if (!g) return; const p = g, end = e.type === "touchend", still = p.tap && !p.on && !p.two && e.timeStamp - p.at < 280;
    if (inside(e).length) { if (e.cancelable) e.preventDefault(); grab(e, { on: 1, late: e.timeStamp }); return; }   // 한 손가락을 먼저 뗐으면 남은 손가락으로 이어서 민다
    g = null;
    if (p.stop && !p.on && e.cancelable) e.preventDefault();   // 미끄러지던 그림을 멈춘 손가락은 누르기로 치지 않는다
    if (end && still) {
      if (tapped && e.timeStamp - tapped[0] < 330 && Math.hypot(p.x - tapped[1], p.y - tapped[2]) < 34) { tapped = null; if (e.cancelable) e.preventDefault(); if (!e.target.closest || !e.target.closest(".fx-pin")) return zoom(z > 1 ? 1 : Math.min(2.4, far()), p.x, p.y); }
      else tapped = [e.timeStamp, p.x, p.y];
    }
    if (z > 1 && z < 1.08) return zoom(1, stage.clientWidth / 2, stage.clientHeight / 2);
    if (fx.classList.contains("grab")) settle();
    const q = p.log || [], f = q[0], n = q[q.length - 1];
    if (end && p.on && n && n[0] > f[0] && e.timeStamp - n[0] < 90 && !(p.late && e.timeStamp - p.late < 150)) { const vx = (n[1] - f[1]) / (n[0] - f[0]), vy = free() ? (n[2] - f[2]) / (n[0] - f[0]) : 0; if (Math.hypot(vx, vy) > .15) return glide(vx, vy); }
    fx.classList.remove("move");
  }
  stage.addEventListener("touchend", lift, { passive: false }); stage.addEventListener("touchcancel", lift, { passive: false });
  stage.addEventListener("gesturestart", (e) => { if (mine() && !card.contains(e.target)) e.preventDefault(); });   // 아이폰·아이패드: 그림 위에서 쪽 전체가 커지지 않게
  ZB.onclick = () => zoom(1, stage.clientWidth / 2, stage.clientHeight / 2);
  if (vv) { let t = 0; const see = () => fx.classList.toggle("pz", vv.scale > 1.02); vv.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(see, 120); }); see(); }

  /* ── 바꾸기 ── */
  function look(v) { if (ONE[v]) { if (!ONE[st.view]) st.keep = st.y; st.y = ONE[v]; st.cmp = false; } else if (ONE[st.view] && st.keep) st.y = st.keep; st.view = v; }
  function draw(what = {}) {
    fx.dataset.view = st.view; film(); const i = YEARS.findIndex((v) => v[0] === st.y), Y = YEARS[i];
    if (st.night && !has(st.view, st.y, true)) st.night = false;
    const now = st.y !== NOW && has(st.view, NOW, st.night); if (!now) st.cmp = false; fx.classList.toggle("one", !!ONE[st.view]);   // now = 견줄 지금 그림이 있나
    fx.classList.toggle("cmp", st.cmp); if (st.cmp) shut();   // 비교 중에는 이름표·선·큰 연도를 숨긴다(지금 모습 위에 2036년 글이 얹히지 않게)
    [...TABS.children].forEach((b) => { const me = b.dataset.v === st.view; b.setAttribute("aria-pressed", me); if (me && what.view) TABS.scrollTo({ left: b.offsetLeft - TABS.offsetLeft - (TABS.clientWidth - b.offsetWidth) / 2, behavior: scr.dataset.ready ? "smooth" : "auto" }); });   // 고른 보기를 가운데로(휴대폰에서 뒤쪽 보기가 보이게)
    if (st.view === "fly") { turn++; st.cmp = false; fx.classList.remove("cmp"); hush(); shut(); cut(); $("fx-cap").textContent = FLY; return; }
    [...$("fx-years").children].forEach((b, j) => { b.setAttribute("aria-pressed", j === i); b.classList.toggle("past", j < i); }); $("fx-years").style.setProperty("--at", i / (YEARS.length - 1));
    [...$("fx-layers").children].forEach((b) => { b.hidden = b.dataset.l === "spot" && st.view !== "songjeon"; b.setAttribute("aria-pressed", st.on.has(b.dataset.l)); });
    $("fx-num").textContent = $("fx-cmp-r").textContent = st.y; $("fx-sub").textContent = Y[1] || `${st.y - NOW}년 뒤`; $("fx-cap").textContent = CAP[st.view] || (st.view === "songjeon" ? TOWN[st.y] : Y[2]);
    const N = $("fx-night"), C = $("fx-cmp"); N.hidden = !has(st.view, st.y, true); N.textContent = st.night ? "낮으로" : "밤으로"; N.setAttribute("aria-pressed", st.night); C.hidden = !now; C.setAttribute("aria-pressed", st.cmp);
    if (what.view) { hush(); shut(); fit({ town: .45, walk: .66, lake: .43, loop: .33 }[st.view] || .5); } else if (st.card && !lit(PINS.find((p) => p.k === st.card))) shut();
    if (what.from) say(what.from); overlay(); cut(); if (what.img !== false) paint();
  }
  const TABS = document.querySelector(".fx-tabs"), btn = (box, cls, text, fn) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = text; Object.assign(b.dataset, cls); b.onclick = fn; box.append(b); return b; };
  VIEWS.forEach(([v, t]) => btn(TABS, { v }, t, () => { stop(); look(v); draw({ view: 1 }); }));
  const YB = $("fx-years"); YB.parentNode.dataset.mark = stage.querySelector(".fx-mark").textContent;
  const year = (y, tap) => { stop(); if (y !== st.y) { const from = st.y; st.y = y; st.flip = true; draw({ from }); } else if (tap) { say(st.from || NOW); tidy(); } };   // 고른 해를 다시 누르면 달라진 것을 다시 띄운다
  YEARS.forEach(([y, s]) => btn(YB, { y }, `${y}<small>${s || "&nbsp;"}</small>`, () => year(y, true)));
  YB.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || !(e.buttons & 1)) return; const r = YB.getBoundingClientRect(), q = YEARS[Math.floor((e.clientX - r.left) / r.width * YEARS.length)]; if (q) year(q[0]); });   // 누른 채 옆으로 쓸면 손가락 밑의 해로
  LAYERS.forEach(([l, t]) => { btn($("fx-layers"), { l }, t, () => { st.on.has(l) ? st.on.delete(l) : st.on.add(l); draw({ img: false }); }).style.setProperty("--c", `var(--c-${l})`); });
  $("fx-night").onclick = () => { st.night = !st.night; draw(); };
  $("fx-cmp").onclick = () => { stop(); st.cmp = !st.cmp; draw(); };

  /* ── 드론 영상: 누르기 전에는 표지 그림만 받는다(영상이 10MB 안팎이라). 휴대폰은 세로판 ── */
  function film() {
    const box = $("fx-film"), ch = $("fx-chaps"), on = st.view === "fly"; box.hidden = ch.hidden = !on;
    if (!on) { const v = box.querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } box.textContent = ch.textContent = ""; return; }
    if (box.firstChild) return;
    const z = matchMedia("(max-width: 759px)").matches ? "tall" : "wide", src = (n) => `img/future/drone-${z}${n}?v=${F.film.ver}`;
    box.innerHTML = `<video playsinline muted preload="none" poster="${src(".webp")}" src="${src(".mp4")}" aria-label="2036년 이동·남사 예상도를 드론처럼 날며 보는 41초 영상, 소리 없음"></video><button type="button" class="go"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span>영상 보기<small>41초 · ${F.film[z]}MB · 소리 없음</small></span></button><p class="err" role="status" hidden>영상을 불러오지 못했습니다. 인터넷 연결을 보고 다시 눌러 주세요.</p>`;
    const v = box.firstChild, go = box.children[1], err = box.children[2];
    const play = () => { err.hidden = true; if (v.error) v.load(); v.play().catch((e) => { if (e.name !== "AbortError") { go.hidden = false; v.controls = false; } }); };
    v.onplay = () => { go.hidden = true; v.controls = true; };
    v.onerror = () => { if (st.view === "fly" && v.getAttribute("src")) { err.hidden = go.hidden = false; v.controls = false; } };
    v.onended = () => { go.hidden = false; v.controls = false; go.querySelector("span").firstChild.data = "다시 보기"; };
    v.ontimeupdate = () => { let k = 0; CHAPS.forEach((c, i) => { if (v.currentTime >= c[0] - .1) k = i; }); [...ch.children].forEach((b, i) => (i === k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"))); };
    go.onclick = play;
    CHAPS.forEach(([t, name]) => btn(ch, {}, name, () => { if (v.readyState) v.currentTime = t; else v.addEventListener("loadedmetadata", () => { v.currentTime = t; }, { once: true }); play(); }));
  }

  /* ── 해마다 재생 ── */
  let timer = 0; const P = $("fx-play"), ICON = [P.innerHTML, '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>'];
  function stop() { clearTimeout(timer); timer = 0; P.innerHTML = ICON[0]; P.setAttribute("aria-label", "해마다 바뀌는 모습 재생"); }
  function step(i) { const from = st.y; st.y = YEARS[i][0]; draw({ from }); if (i + 1 < YEARS.length) { new Image().src = file(st.view, YEARS[i + 1][0], st.night, "s"); timer = setTimeout(() => step(i + 1), 3200); } else stop(); }
  P.onclick = () => { if (timer) return stop(); st.cmp = false; P.innerHTML = ICON[1]; P.setAttribute("aria-label", "멈추기"); shut(); timer = 1; step(0); };

  /* ── 크게 보기: 뒤로 가기와 Esc로도 닫힌다. 열고 닫음은 방문 기록(history.state.fx)을 그대로 따른다 — 앞으로 가기·새로 고침 뒤에 둘이 어긋나 '뒤로'를 한 번 더 눌러야 했다(2027-01-01) ── */
  const FB = $("fx-full"), kept = () => !!(history.state && history.state.fx);
  function full(on) { const mid = spot(stage.clientWidth / 2, stage.clientHeight / 2); fx.classList.toggle("full", on); document.body.classList.toggle("fx-lock", on); FB.textContent = on ? "닫기" : "크게"; FB.setAttribute("aria-pressed", on); fit(null, mid); if (on) sharp(); }
  FB.onclick = () => { if (fx.classList.contains("full")) history.back(); else { history.pushState({ fx: 1 }, ""); full(true); } };
  addEventListener("popstate", () => { const on = kept() && st.view !== "fly"; if (on !== fx.classList.contains("full")) full(on); });   // 영상 보기에는 닫기 단추가 없어 크게 열지 않는다
  addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!card.hidden) shut(); else if (fx.classList.contains("full")) history.back(); });

  new ResizeObserver(() => fit()).observe(stage);
  const want = (location.hash.match(/^#v-(\w+)/) || [])[1]; if (VIEWS.some((v) => v[0] === want)) look(want);
  draw({ view: 1 }); if (kept() && st.view !== "fly") full(true);   // 크게 보다가 새로 고쳤으면 크게 그대로
  if (want === "fly") { const go = $("fx-film").querySelector(".go"); fx.querySelector(".fx-view").scrollIntoView({ block: "center", behavior: "instant" }); if (go) go.click(); }   // 첫 화면 '영상 보기'를 눌러 온 사람은 한 번 더 누르지 않게(2026-12-31). 브라우저가 막으면 '영상 보기' 단추가 그대로 남는다
  setTimeout(() => { scr.dataset.ready = 1; }, 600); if (document.fonts) document.fonts.ready.then(tidy);
})();

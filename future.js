/* 10년 뒤 예상도 보기(future.html, 2026-12-24). 보기 다섯 + 산책길(walk, 2036년 한 해만) + 드론 영상(fly). 바로 가는 주소는 future.html#v-songjeon, #v-fly처럼 쓴다.
   점·선 자리와 있는 그림 목록 = data/future.js (바깥 저장소 예상도/scripts/export.py가 만든다). 글은 이 파일 PINS·YEARS에서 고친다.
   글을 고치면 future.html 아래 글, news.html, data/plan.js와 숫자가 맞는지 본다. */
(() => {
  const F = window.FUTURE, $ = (id) => document.getElementById(id), fx = $("fx");
  if (!F || !fx) return;
  const VIEWS = [["hero", "하늘에서"], ["fly", "드론 영상"], ["songjeon", "송전리 시내"], ["walk", "물가 산책길"], ["fab", "반도체 산단"], ["town", "이동 신도시"], ["map", "지도처럼"]];
  const YEARS = [
    [2026, "지금", "국가산단 1공구 공사가 10월 28일 막 시작됐습니다. 그림은 땅을 파기 전 모습입니다. 국도 45호선은 아직 지금 자리(노란 선)로 다니고, 하늘색 점선이 옮겨 갈 자리입니다."],
    [2030, "", "팹 1호기가 돌고(가동 목표 2029년 10월) 2호기를 짓는 모습입니다. 국도 45호선 새 길(하늘색 점선)은 공사 중이라 차는 아직 지금 길로 다닙니다. 국지도 84호선은 열려 있습니다(2028년 말 목표)."],
    [2033, "", "팹 세 기가 서고 4호기 터를 닦습니다. 국도 45호선이 새 길로 바뀌었고, 이동 신도시는 첫 입주(2033년 말 목표)를 맞습니다."],
    [2036, "10년 뒤", "팹 네 기가 돌고 5호기를 짓습니다. 이동 신도시에는 입주한 단지와 아직 짓는 단지가 섞여 있습니다."],
    [2040, "완공 목표", "팹 여섯 기가 모두 선 해입니다(정부 완공 목표). 이동 신도시도 다 들어선 모습으로 그렸습니다."]];
  // 송전리 시내 보기의 글. 시내 건물은 해가 바뀌어도 지금 모습 그대로다(바뀐다는 발표를 확인하지 못해서)
  const TOWN = {
    2026: "송전리 시내를 남쪽 하늘에서 본 지금 모습입니다. 가운데가 송전초·송전중학교이고, 그 뒤 들판과 언덕이 국가산단이 들어설 자리입니다.",
    2030: "시내 뒤로 팹 1호기가 서고 2호기를 짓고 있습니다. 시내 건물은 바뀐다는 발표를 확인하지 못해 지금 모습 그대로 두었습니다.",
    2033: "시내 북쪽으로 국도 45호선 새 길과 다리가 지나갑니다. 왼쪽 뒤 아파트는 송전3지구이고, 입주 시기는 발표되지 않아 어림으로 넣었습니다.",
    2036: "시내 뒤로 팹 네 기가 돌고 5호기를 짓습니다. 시내 건물은 지금 모습 그대로 둔 것이라, 실제로는 새 건물이 더 들어설 수 있습니다.",
    2040: "팹 여섯 기가 모두 선 해입니다(정부 완공 목표). 시내 건물은 지금 모습 그대로 두었습니다." };
  // 한 해만 그린 보기: 연도 고르기·지금과 비교·이름표를 치우고, 다른 보기로 가면 보던 해로 돌아간다
  const ONE = { walk: 2036 };
  const WALK = "2036년 가을, 국가산단 안 물가에서 북쪽을 바라본 모습입니다. 앞의 넓은 물은 산단 도면의 저류지(빗물을 모아 두는 곳)이고 그 너머가 송전천입니다. 왼쪽 언덕 위가 팹, 높은 다리는 산단 양쪽을 잇는 횡단교량입니다. 용인시가 송전천 산책로를 만들어 이동호수공원과 잇겠다고 밝혔지만(2026년 3월) 설계는 찾지 못했습니다. 그래서 길의 자리와 모양, 물 높이, 나무·꽃, 언덕의 축대는 어림으로 그렸습니다.";   // 근거: 용인시 발표 2026-03-16(아시아경제·경기매일), 상위 계획 확정 전
  const FLY = "2036년 모습을 이동저수지에서 떠올라 송전리 시내, 국가산단, 이동 신도시 순서로 날아 봅니다. 실제 드론으로 찍은 것이 아니라 컴퓨터로 그린 예상도를 이어 만든 영상입니다.";
  const CHAPS = [[0, "이동저수지"], [5, "송전리 시내"], [11.5, "국가산단"], [19.5, "이동 신도시"], [33.5, "전체 모습"]];   // 영상 속 때(초), 예상도/scripts/flight.py WAY와 같다
  const LAYERS = [["fab", "팹·산단"], ["home", "아파트"], ["road", "도로"], ["rail", "철도(확정 전)"], ["park", "저수지"], ["spot", "동네 시설"]];
  const STEP = ["", "건의·검토", "확정·준비", "공사 중", "완료"];
  const S = {
    city: ["용인시 안내", "https://www.yongin.go.kr/home/www/www19/www19_02_01/www19_02_01_01.jsp"], fab1: ["파이낸셜뉴스", "https://www.fnnews.com/news/202610041833530973"], fab0: ["경인일보 2023-03-15", "https://www.kyeongin.com/article/1631857"],
    six: ["연합뉴스 2024-01-15", "https://www.yna.co.kr/view/AKR20240115044900003"], town0: ["용인시 2023-11-15", "https://www.yongin.go.kr/user/bbs/BD_selectBbs.do?q_bbsCode=1020&q_bbscttSn=20231115144318730"], town: ["B tv 뉴스 2026-06-25", "https://news.skbroadband.com/news/articleView.html?idxno=230468"],
    biz: ["비즈워치", "https://news.bizwatch.co.kr/article/real_estate/2025/05/29/0045"], s3: ["용인시", "https://www.yongin.go.kr/home/www/www09/www09_02/www09_02_02/www09_02_02_27.jsp"], cl: ["아이뉴스24", "http://www.inews24.com/view/1817747"],
    kdi: ["KDI 적정성 검토 보고서", "https://pimac.kdi.re.kr/common/studydown.jsp?filename=U0bsTwCUeorEq3EdWTB4jQ%3D%3D&member_pub=2"], r45: ["대한경제", "https://www.dnews.co.kr/uhtml/view.jsp?idxno=202609081538352900163"], r450: ["연합뉴스 2024-03-25", "https://www.yna.co.kr/view/AKR20240325058500003"], r84: ["주간한국", "https://weekly.hankooki.com/news/articleView.html?idxno=7188795"],
    r82: ["경기도의회", "https://www.ggc.go.kr/site/cmt/xb/lwmkr/lawmakerpressrelease/298824"], hw: ["국토교통부 공고", "https://www.hscity.go.kr/www/user/bbs/BD_selectBbs.do?q_bbsCode=1088&q_bbscttSn=20261126100806812"],
    rail: ["정책브리핑", "https://www.korea.kr/news/policyNewsView.do?newsId=148977224"], rail0: ["경인일보 2021-04-29", "https://www.kyeongin.com/article/1547894"], rail1: ["경인일보 2026-12-23", "https://www.kyeongin.com/article/1777428"], lake: ["연합뉴스", "https://www.yna.co.kr/view/AKR20260316050800061"] };
  S.osm = ["OpenStreetMap", "https://www.openstreetmap.org/#map=17/37.1405/127.1975"]; S.neis = ["나이스 교육정보 개방 포털", "https://open.neis.go.kr/"];
  // 그림은 그해 연말 모습이다(city.py fab가 연도 + 0.9로 셈한다). 아래도 같은 기준으로 센다
  // 팹 자리별 [완공, 착공] 해(예상도/scripts/city.py FABS와 같다). 1호기만 발표된 목표, 나머지는 2년에 1기 어림
  const FAB = { fab1: [2029.8, 2027.5], fab2: [2031.9, 2029.5], fab3: [2033.9, 2031.5], fab4: [2035.9, 2033.5], fab5: [2037.9, 2035.5], fab6: [2039.9, 2037.5] };
  const fab = (k, n) => ({ k, layer: "fab", name: `팹 ${n}호기`, from: Math.ceil(FAB[k][1] - .95), sub: (y) => (y + .95 >= FAB[k][0] ? "가동" : "짓는 중"), step: 2,
    text: n === 1 ? "반도체를 만드는 공장입니다. 착공 목표는 2028년, 가동 목표는 2029년 10월입니다." : "발표된 날짜가 없습니다. 2년에 한 기씩 짓는다는 증권사 추산에 맞춰 놓았고, 몇 호기가 이 자리에 서는지도 어림입니다.",
    was: n === 1 ? "2030년 말 첫 가동" : n === 6 ? "팹 5기였다가 2024년 1월에 6기로 늘었습니다" : "", now: n === 1 ? "2029년 10월 가동 목표" : n === 6 ? "산단 전체 2040년 완공 목표" : "", src: n === 1 ? [S.fab1, S.six] : [S.six, S.city] });
  const PINS = [   // 앞에 있을수록 이름표가 먼저 자리를 잡는다(겹치면 뒤쪽은 점으로)
    { k: "site", at: "fab1", layer: "fab", name: "국가산단 1공구", sub: () => "땅 고르는 중", from: 2026, to: 2027, step: 3, text: "송전천 서쪽 약 345만㎡입니다. 2026년 10월 28일 부지 공사가 시작됐습니다.", was: "710만㎡, 300조 원, 팹 5기(2023-03-15)", now: "777만㎡, 360조 원, 팹 6기", src: [S.city, S.fab0] },
    { k: "town", layer: "home", name: "이동 신도시", sub: (y) => (y < 2028 ? "약 2만 세대 예정" : y < 2033 ? "땅 고르는 중" : y < 2036 ? "짓는 중" : "약 2만 세대"), from: 2026, step: 2, text: "덕성·천리·묵리·시미리 228만㎡입니다. 첫 입주 목표는 2033년 말이고, 지구계획은 2027년 상반기 승인이 목표입니다. 단지별 세대수와 층수는 아직 나오지 않아 그림 속 동 배치는 어림입니다.", was: "1만 6천 세대(2023-11-15)", now: "약 2만 세대, 4만 6천 명", src: [S.town, S.town0] },
    fab("fab1", 1), fab("fab4", 4),
    { k: "r45a", layer: "road", name: "지금 45호선", sub: () => "4차로", from: 2026, to: 2033, step: 4, text: "지금 차가 다니는 국도 45호선입니다. 산단 땅을 지나가기 때문에, 새 길이 열리면 이 구간은 없어지고 서쪽 새 길로 다닙니다.", src: [S.kdi, S.r45] },
    { k: "r45", layer: "road", c: "#4FC3FF", name: "45호선 새 길", sub: (y) => (y < 2028 ? "옮겨 갈 자리" : y < 2033 ? "공사 중" : "6차로"), from: 2026, step: 2, text: "산단 안에서는 송전천 서쪽으로 옮겨 약 3.4km를 새로 냅니다. 대부분은 땅 위에 흙을 쌓아 내는 길이고, 송전천을 건너는 두 곳(약 580m, 600m)이 긴 다리입니다. 넓히는 구간까지 합치면 12.53km, 8,911억 원입니다. 착공 목표는 2027년 12월, 공사기간은 1,800일입니다.", was: "2030년 말 개통 목표, 8차로(2024-03-25)", now: "2032년 말쯤 완공(착공 목표 + 공사기간으로 셈)", src: [S.kdi, S.r45, S.r450] },
    { k: "hansup", layer: "home", name: "한숲시티", sub: () => "6,725세대", from: 2026, step: 4, text: "남사읍 아곡리 e편한세상 용인 한숲시티 2~6단지입니다. 2018년부터 사람이 살고 있습니다.", src: [S.biz] },
    { k: "rail", layer: "rail", name: "경강선 연장", sub: () => "확정 전", from: 2026, step: 1, text: "경기광주에서 이동 신도시와 국가산단을 지나 남사까지 약 38km를 잇자는 안입니다. 12월 4일 정부 공청회안에서 ‘추가 검토 사업’으로 분류됐습니다. 역 위치는 발표된 적이 없어 방향만 점선으로 그었습니다.", was: "안성까지 57.3km, 추가 검토(2021-04)", now: "남사까지 약 38km, 추가 검토(2026-12)", src: [S.rail, S.rail1, S.rail0] },
    { k: "songjeon3", layer: "home", name: "송전3지구", sub: () => "1,284세대", from: 2033, step: 2, text: "이동읍 송전리 801 일대입니다. 2025년 5월 실시계획이 인가됐습니다. 입주 시기는 발표되지 않아 2033년 그림부터 넣은 것은 어림입니다.", src: [S.s3] },
    { k: "lake", layer: "park", name: "이동저수지", sub: () => "호수공원 구상", from: 2026, step: 1, text: "용인시가 둘레길 21.5km를 갖춘 호수공원을 구상하고 있습니다. 경기도 승인을 요청한 단계라 그림에는 시설을 짓지 않았습니다.", src: [S.lake] },
    { k: "mark", layer: "home", name: "힐스테이트", sub: (y) => (y < 2027 ? "짓는 중" : "660세대"), from: 2026, step: 3, text: "남사읍 아곡리 힐스테이트 용인마크밸리, 최고 27층 7개 동입니다. 2027년 12월 입주 예정입니다.", src: [S.biz] },
    { k: "cheolli", layer: "home", name: "천리지구", sub: () => "763세대", from: 2030, step: 2, text: "이동읍 천리 지역주택조합 아파트입니다. 입주 시기는 공식 발표를 확인하지 못해, 2030년 그림부터 넣은 것은 어림입니다.", src: [S.cl] },
    { k: "sj_ele", only: "songjeon", layer: "spot", name: "송전초등학교", sub: () => "1919년부터", from: 2026, step: 4, text: "경기동로687번길에 있는 학교입니다. 건물 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.neis, S.osm] },
    { k: "sj_mid", only: "songjeon", layer: "spot", name: "송전중학교", sub: () => "1954년부터", from: 2026, step: 4, text: "송전초등학교 바로 옆에 있는 학교입니다. 건물 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.neis, S.osm] },
    { k: "sj_town", only: "songjeon", layer: "spot", name: "이동읍 행정복지센터", sub: () => "읍사무소", from: 2026, step: 4, text: "이동읍 민원을 보는 곳입니다. 바로 옆에 이동보건지소가 있습니다. 건물 모양은 어림입니다.", src: [S.osm] },
    { k: "sj_lib", only: "songjeon", layer: "spot", name: "이동꿈틀도서관", sub: () => "", from: 2026, step: 4, text: "송전세광엔리치타워 아파트 옆에 있는 도서관입니다. 건물 모양은 어림입니다.", src: [S.osm] },
    { k: "sj_apt", only: "songjeon", layer: "home", name: "송전세광엔리치타워", sub: () => "지금 있는 아파트", from: 2026, step: 4, text: "송전리에 지금 있는 아파트 단지입니다. 동 자리는 지도 자료를 따랐고, 층수와 벽 색은 어림입니다.", src: [S.osm] },
    fab("fab2", 2), fab("fab3", 3), fab("fab5", 5), fab("fab6", 6),
    { k: "r84", layer: "road", c: "#4FC3FF", name: "국지도 84호선", sub: (y) => (y < 2029 ? "공사 중" : "4차로 새 길"), from: 2026, step: 3, text: "이동읍 천리에서 동탄 쪽으로 바로 가는 4차로 새 길입니다. 용인 구간 공정률 85%, 2028년 말 개통 목표입니다.", src: [S.r84] },
    { k: "r82", layer: "road", name: "국지도 82호선", sub: () => "4차로 설계 중", from: 2026, step: 2, text: "남사읍 북리~이동읍 송전리 5.1km를 4차로로 넓히는 설계가 진행 중입니다. 설계는 2027년 말까지가 목표이고 공사 시기는 나오지 않았습니다.", was: "2차로 계획", now: "4차로로 변경", src: [S.r82] },
    { k: "hw", layer: "road", name: "반도체고속도로", sub: () => "확정 전", from: 2026, step: 1, text: "화성 양감에서 안성 일죽까지 45.3km 민자 고속도로입니다. 환경영향평가 초안을 공람 중이고 노선 확정 전이라 방향만 점선으로 그었습니다.", src: [S.hw] },
    { k: "rail_semi", layer: "rail", name: "반도체선", sub: () => "확정 전", from: 2026, step: 1, text: "경기남부동서횡단선이라고도 합니다. 화성 전곡항에서 동탄, 남사·이동, 원삼을 지나 이천 부발까지 동서로 잇자는 안이고, ‘추가 검토 사업’입니다.", src: [S.rail] },
    { k: "power", layer: "fab", name: "발전소", sub: () => "산단 안 3곳", from: 2033, step: 2, text: "산단에 전기를 대는 발전소 자리입니다. 건물 모양은 어림입니다.", src: [S.city] },
    { k: "partner", layer: "fab", name: "협력업체 자리", sub: () => "약 70곳", from: 2030, step: 2, text: "소재·부품·장비 회사가 들어올 땅입니다. 건물 수와 모양은 어림입니다.", src: [S.city] }];
  // r45 = 자리를 옮기지 않는 앞뒤 구간(해마다 노랑이 맞다) · r45a = 2033년에 없어지는 옛 구간 · r45new = 새 구간
  // 선 종류: now 지금 있는 길(노랑) · open 새로 난 길(하늘색) · plan 정해졌지만 아직 못 다니는 새 길(하늘색 긴 점선) · idea 확정 전, 방향만(잔 점선)
  const ROADS = { r45: ["road", () => "now"], r45a: ["road", (y) => (y < 2033 ? "now" : "")], r45new: ["road", (y) => (y < 2033 ? "plan" : "open")], r84: ["road", (y) => (y < 2029 ? "plan" : "open")], r82: ["road", () => (st.view === "map" ? "thin" : "")], hw: ["road", () => "idea"], rail_kg: ["rail", () => "idea"], rail_semi: ["rail", () => "idea"] };

  const st = { view: "hero", y: 2036, night: false, cmp: false, cut: .5, on: new Set(LAYERS.map((l) => l[0])), card: null };
  const stage = $("fx-stage"), scr = $("fx-scroll"), cv = $("fx-canvas"), A = $("fx-a"), B = $("fx-b"), bef = $("fx-before"), card = $("fx-card"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const has = (v, y, n) => F.shots.includes(`${v}-${y}${n ? "n" : ""}`), file = (v, y, n, z) => `img/future/${v}-${y}${n ? "n" : ""}-${z}.webp?v=${F.ver}`, ratio = () => (st.view === "map" ? 5 / 6 : 1.5);

  /* ── 그림: 작은 것을 먼저 보이고, 화면이 크면 큰 것으로 바꾼다 ── */
  let front = A, turn = 0;
  const load = (im, src) => { im.src = src; return im.decode ? im.decode().catch(() => {}) : new Promise((r) => { im.onload = im.onerror = r; }); };
  const big = () => cv.clientWidth * Math.min(devicePixelRatio || 1, 2.5) > (st.view === "map" ? 1000 : 1350);
  async function paint() {
    const me = ++turn, n = st.night, back = front === A ? B : A, alt = `${st.y}년 이동·남사 예상도, ${VIEWS.find((v) => v[0] === st.view)[1]}${n ? ", 밤" : ""}`;
    await load(back, file(st.view, st.y, n, "s")); if (me !== turn) return;
    back.alt = alt; back.classList.add("on"); front.classList.remove("on"); front.alt = ""; front = back;
    if (st.cmp) load(bef, file(st.view, 2026, n, "s"));
    if (big()) {
      const im = new Image(); im.src = file(st.view, st.y, n, "l"); try { await im.decode(); } catch { return; } if (me === turn) back.src = im.src;
      if (st.cmp) { const b2 = new Image(); b2.src = file(st.view, 2026, n, "l"); try { await b2.decode(); } catch { return; } if (me === turn && st.cmp) bef.src = b2.src; }
    }
  }

  /* ── 화면 크기: 세로로 긴 화면에서는 그림을 높이에 맞추고 옆으로 민다 ── */
  function fit(center) {
    if (st.view === "fly") return;
    const w = stage.clientWidth, h = stage.clientHeight, r = ratio(), cw = Math.max(w, h * r), ch = cw / r, old = (scr.scrollLeft + w / 2) / (cv.offsetWidth || 1);
    cv.style.width = cw + "px"; cv.style.height = ch + "px"; cv.style.marginTop = Math.round(Math.min(0, (h - ch) * .55)) + "px";
    scr.scrollLeft = (center == null ? old : center) * cw - w / 2; cut(); tidy();
    $("fx-hint").hidden = cw <= w + 4;
  }

  /* ── 점과 선 ── */
  const lit = (p) => st.on.has(p.layer) && (!p.only || p.only === st.view) && st.y >= p.from && (!p.to || st.y < p.to);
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
      const c = t === "idea" ? (layer === "rail" ? "#C9B2FF" : "#4FC3FF") : col[t];
      for (const g of V.lines[k] || []) { const d = "M" + g.map((q) => `${(q[0] * 1000).toFixed(1)} ${(q[1] * 1000).toFixed(1)}`).join("L"), edge = `<path class="edge" d="${d}"/>`; s += t === "idea" ? `${edge}<path class="dash" stroke="${c}" d="${d}"/>` : t === "plan" ? `${edge}<path class="plan" stroke="${c}" d="${d}"/>` : t === "thin" ? `${edge}<path class="thin" stroke="${c}" d="${d}"/>` : `<path class="base" style="color:${c}" stroke="${c}" d="${d}"/><path class="flow" d="${d}"/>`; }
    }
    $("fx-lines").innerHTML = s; tidy();
  }
  function tidy() {   // 이름표끼리 겹치거나 화면 글과 겹치면 점으로 줄인다
    const W = cv.clientWidth, c0 = cv.getBoundingClientRect(), done = [...stage.querySelectorAll(".fx-tools, .fx-year")].map((e) => { const r = e.getBoundingClientRect(); return [r.left - c0.left, r.top - c0.top, r.right - c0.left, r.bottom - c0.top]; });   // 위쪽 단추와 큰 연도 자리도 비워 둔다
    for (const b of $("fx-pins").children) {
      b.classList.remove("dot"); const x = b.offsetLeft - b.offsetWidth / 2, y = b.offsetTop - b.offsetHeight, r = [x - 3, y - 2, x + b.offsetWidth + 3, y + b.offsetHeight - 14];
      if (r[0] < 0 || r[2] > W || done.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) b.classList.add("dot"); else done.push(r);
    }
  }
  function open(p, b) {
    if (st.card === p.k) return shut(); st.card = p.k;
    for (const q of $("fx-pins").children) q.setAttribute("aria-expanded", q === b);
    card.innerHTML = `<button class="x" type="button" aria-label="닫기">×</button><h3 id="fx-card-t" tabindex="-1">${esc(p.name)}</h3><span class="stage" data-step="${p.step}"><span class="bar"><i></i><i></i><i></i><i></i></span>지금 단계: ${STEP[p.step]}</span><p>${esc(p.text)}</p>`
      + (p.was || p.now ? `<dl>${p.was ? `<div><dt>처음</dt><dd>${esc(p.was)}</dd></div>` : ""}${p.now ? `<div><dt>지금 계획</dt><dd>${esc(p.now)}</dd></div>` : ""}</dl>` : "")
      + `<p class="src">출처: ${p.src.map((s) => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(" · ")}</p>`;
    card.hidden = false; card.scrollTop = 0; card.querySelector(".x").onclick = shut; card.querySelector("h3").focus({ preventScroll: true });
    const w = stage.clientWidth; if (cv.clientWidth > w + 4) scr.scrollTo({ left: b.offsetLeft - w / 2, behavior: "smooth" });
  }
  function shut() {   // 카드 안에 있던 초점은 눌렀던 점으로 돌려준다(키보드·화면 읽기, Codex 검수 12-24)
    const k = st.card, back = card.contains(document.activeElement); st.card = null; card.hidden = true;
    for (const q of $("fx-pins").children) { q.setAttribute("aria-expanded", "false"); if (back && q.dataset.k === k) q.focus({ preventScroll: true }); }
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

  /* ── 바꾸기 ── */
  function look(v) { if (ONE[v]) { if (!ONE[st.view]) st.keep = st.y; st.y = ONE[v]; st.cmp = false; } else if (ONE[st.view] && st.keep) st.y = st.keep; st.view = v; }
  function draw(what = {}) {
    fx.dataset.view = st.view; film(); const i = YEARS.findIndex((v) => v[0] === st.y), Y = YEARS[i];
    if (st.night && !has(st.view, st.y, true)) st.night = false;
    if (st.cmp && st.y === 2026) st.cmp = false;
    fx.classList.toggle("cmp", st.cmp); if (st.cmp) shut();   // 비교 중에는 이름표·선·큰 연도를 숨긴다(지금 모습 위에 2036년 글이 얹히지 않게)
    [...document.querySelectorAll(".fx-tabs button")].forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === st.view));
    if (st.view === "fly") { turn++; st.cmp = false; fx.classList.remove("cmp"); shut(); cut(); $("fx-cap").textContent = FLY; return; }
    [...$("fx-years").children].forEach((b, j) => { b.setAttribute("aria-pressed", j === i); b.classList.toggle("past", j < i); }); $("fx-years").style.setProperty("--at", i / (YEARS.length - 1));
    [...$("fx-layers").children].forEach((b) => { b.hidden = b.dataset.l === "spot" && st.view !== "songjeon"; b.setAttribute("aria-pressed", st.on.has(b.dataset.l)); });
    $("fx-num").textContent = $("fx-cmp-r").textContent = st.y; $("fx-sub").textContent = Y[1] || `${st.y - 2026}년 뒤`; $("fx-cap").textContent = st.view === "walk" ? WALK : st.view === "songjeon" ? TOWN[st.y] : Y[2];
    const N = $("fx-night"), C = $("fx-cmp"); N.hidden = !has(st.view, st.y, true); N.textContent = st.night ? "낮으로" : "밤으로"; N.setAttribute("aria-pressed", st.night); C.hidden = st.y === 2026 || !!ONE[st.view]; C.setAttribute("aria-pressed", st.cmp);
    if (what.view) { shut(); fit({ town: .45, walk: .66 }[st.view] || .5); } else if (st.card && !lit(PINS.find((p) => p.k === st.card))) shut();
    overlay(); cut(); if (what.img !== false) paint();
  }
  const btn = (box, cls, text, fn) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = text; Object.assign(b.dataset, cls); b.onclick = fn; box.append(b); return b; };
  VIEWS.forEach(([v, t]) => btn(document.querySelector(".fx-tabs"), { v }, t, () => { stop(); look(v); draw({ view: 1 }); }));
  YEARS.forEach(([y, s]) => btn($("fx-years"), { y }, `${y}<small>${s || "&nbsp;"}</small>`, () => { stop(); st.y = y; draw(); }));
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
  function step(i) { st.y = YEARS[i][0]; draw(); if (i + 1 < YEARS.length) { new Image().src = file(st.view, YEARS[i + 1][0], st.night, "s"); timer = setTimeout(() => step(i + 1), 2400); } else stop(); }
  P.onclick = () => { if (timer) return stop(); st.cmp = false; P.innerHTML = ICON[1]; P.setAttribute("aria-label", "멈추기"); shut(); timer = 1; step(0); };

  /* ── 크게 보기: 뒤로 가기와 Esc로도 닫힌다 ── */
  const FB = $("fx-full");
  function full(on) { fx.classList.toggle("full", on); document.body.classList.toggle("fx-lock", on); FB.textContent = on ? "닫기" : "크게"; FB.setAttribute("aria-pressed", on); fit(); if (on) paint(); }
  FB.onclick = () => { if (fx.classList.contains("full")) history.back(); else { history.pushState({ fx: 1 }, ""); full(true); } };
  addEventListener("popstate", () => { if (fx.classList.contains("full")) full(false); });
  addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!card.hidden) shut(); else if (fx.classList.contains("full")) history.back(); });

  new ResizeObserver(() => fit()).observe(stage);
  const want = (location.hash.match(/^#v-(\w+)/) || [])[1]; if (VIEWS.some((v) => v[0] === want)) look(want);
  draw({ view: 1 }); setTimeout(() => { scr.dataset.ready = 1; }, 600); if (document.fonts) document.fonts.ready.then(tidy);
})();

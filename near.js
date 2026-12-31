/* 내 주변(near.html). 2026-10-18에 첫 화면 '문' 안에 있던 것을 2026-12-31 제 쪽으로 옮겼다(첫 화면은 카드만).
   지금 위치 500m 안 정류소와 가게. 정류소를 누르면 오는 버스가 몇 분 뒤·몇 정거장 전인지(arrive.js).
   위치는 이 화면에서 거리 계산에만 쓰고 어디에도 보내거나 저장하지 않는다. 동네 밖이거나 위치를 못 받으면 기준점을 고르게 한다.
   위치는 사람이 단추를 눌렀을 때만 묻는다. 버스 자료(data/bus.js, 약 560KB)와 장소 자료(data/places.js, 약 640KB)도 그때 받는다. 거리는 직선 거리다. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = n => Number(n).toLocaleString("ko-KR");
  const emo = (name, cls = "emo") => `<img class="${cls}" src="img/emoji/${name}.webp" alt="" width="128" height="128" decoding="async">`;
  const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  let S = null, places = [];
  const KX = 88800, KY = 111000, NEAR = 500;
  const far = (a, b) => Math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX);
  const mtxt = m => m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`;
  const BASES = [["송전터미널", 37.14097, 127.19755, "이동읍"], ["한숲시티", 37.1561, 127.17657, "남사읍"]];  // 버스 정류소 좌표
  const AREA = [37.07, 37.24, 127.09, 127.28];  // 이동·남사 둘레(bus.js area보다 조금 넓게)
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const need = () => Promise.all([window.BUS ? 0 : loadScript("data/bus.js"), window.Arrive ? 0 : loadScript("arrive.js"), window.PLACES ? 0 : loadScript("data/places.js"), window.PlaceSearch ? 0 : loadScript("places-search.js")])
    .then(() => { S = window.PlaceSearch; if (!places.length) places = window.PLACES.places.map(p => ({ ...p, door: S.doorOf(p) })); });
  // 지도 문 이름(map.html DOORS와 같은 말)과 검색으로 세는 생활 업종
  const DOOR_NAME = { food: "식당", cafe: "카페·간식", store: "편의점", stay: "숙소", laundry: "세탁소", coin: "빨래방", golf: "골프장", school: "어린이집·학교", realty: "부동산" };
  const NEAR_Q = ["약국", "병원", "미용실", "마트"];
  let nearTimer = 0;

  function renderNear(box) {
    clearTimeout(nearTimer);
    box.innerHTML = `<div class="nr-card nr-wait"><b>내 위치를 찾는 중…</b><small>위치는 거리 계산에만 쓰고 저장하지 않아요.</small></div>`;
    const ask = msg => box.isConnected && pickBase(box, msg);
    if (!navigator.geolocation) return ask("이 브라우저는 위치를 알려 주지 않아요.");
    navigator.geolocation.getCurrentPosition(p => {
      if (!box.isConnected) return;
      const pt = [p.coords.latitude, p.coords.longitude];
      const inside = pt[0] > AREA[0] && pt[0] < AREA[1] && pt[1] > AREA[2] && pt[1] < AREA[3];
      inside ? drawNear(box, pt, "내 위치", p.coords.accuracy) : ask("지금 이동·남사 밖에 계셔서 동네 기준점으로 보여 드릴게요.");
    }, e => ask(e.code === 1 ? "위치 권한이 꺼져 있어요. 기준점을 고르거나, 브라우저 설정에서 위치를 허용해 주세요." : "위치를 찾지 못했어요. 기준점을 골라 주세요."),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }
  function pickBase(box, msg) {
    box.innerHTML = `<div class="nr-card"><b>${esc(msg)}</b><div class="nr-bases">${BASES.map((b, i) =>
      `<button class="chip2" type="button" data-base="${i}">${esc(b[3])} · ${esc(b[0])}</button>`).join("")}<button class="chip2 ghost" type="button" data-again>내 위치 다시 찾기</button></div></div>`;
    box.onclick = e => {
      const b = e.target.closest("[data-base]");
      if (b) { const x = BASES[+b.dataset.base]; drawNear(box, [x[1], x[2]], `${x[0]} 정류소 기준`); }
      else if (e.target.closest("[data-again]")) renderNear(box);
    };
  }

  async function drawNear(box, pt, label, acc) {
    box.innerHTML = `<div class="nr-card nr-wait"><b>가까운 정류소와 가게를 찾는 중…</b></div>`;
    try { await need(); } catch (e) { box.innerHTML = `<div class="nr-card"><b>자료를 불러오지 못했어요.</b><small>인터넷 연결을 보고 다시 눌러 주세요.</small><div class="nr-bases"><button class="chip2" type="button" data-again>다시 찾기</button></div></div>`; box.onclick = e => { if (e.target.closest("[data-again]")) renderNear(box); }; return; }
    if (!box.isConnected) return;
    const B = window.BUS;
    // 정류소: 이름이 같고 200m 안이면(길 건너 맞은편) 한 줄로 묶는다 — 방면은 도착 목록에 나온다
    const st = Object.entries(B.stations).map(([id, s]) => ({ id, nm: s[2].replace(/\((중|경유)\)$/, ""), d: far(pt, s) })).sort((a, b) => a.d - b.d);
    const groups = [];
    for (const s of st.slice(0, 60)) {
      const g = groups.find(x => x.nm === s.nm && s.d - x.d < 200);
      if (g) g.ids.push(s.id); else groups.push({ nm: s.nm, d: s.d, ids: [s.id] });
    }
    let stops = groups.filter(g => g.d <= NEAR).slice(0, 4);
    const noneNear = !stops.length;
    if (noneNear) stops = groups.slice(0, 2);
    const routesOf = g => [...new Set(window.Arrive.passes(B, g.ids).map(p => p.r.no.replace("용인", "")))];
    // 가게: 500m 안. 문별·생활 업종별 수와 가까운 곳 5곳
    const around = places.filter(p => p.lat && far(pt, [p.lat, p.lng]) <= NEAR).map(p => ({ ...p, dist: far(pt, [p.lat, p.lng]) })).sort((a, b) => a.dist - b.dist);
    const chips = [
      ...Object.keys(DOOR_NAME).map(k => [DOOR_NAME[k], `map.html?door=${k}`, around.filter(p => p.door === k).length]),
      ...NEAR_Q.map(w => [w, `map.html?q=${encodeURIComponent(w)}`, S ? S.split(around, w).main.length : 0]),
    ].filter(c => c[2]).sort((a, b) => b[2] - a[2]);
    box.innerHTML =
      `<div class="nr-top"><span><b>${esc(label)}</b>에서 ${NEAR}m${acc > 150 ? ` <small class="warn">· 위치 오차 약 ${mtxt(acc)}</small>` : ""}</span>` +
      `<button class="nr-re" type="button" data-again>다시 찾기</button></div>` +
      `<h2 class="nr-h">가까운 정류소${noneNear ? ` <small>500m 안에 없어 가장 가까운 곳</small>` : ""}</h2>` +
      `<div class="nr-stops">${stops.map((g, i) => { const rs = routesOf(g); return `<div class="ri-box">
        <button class="row-btn" type="button" aria-expanded="false" aria-controls="ar-${i}" data-stop="${i}">${emo("stop", "ri")}
        <span class="t"><b>${esc(g.nm)}</b><small>${mtxt(g.d)} · ${rs.length ? esc(rs.slice(0, 6).join(" · ")) + (rs.length > 6 ? ` 외 ${rs.length - 6}` : "") : "지나는 노선 정보 없음"}</small></span>
        <span class="n">언제 오나?</span>${CHEV}</button><div class="nr-ar" id="ar-${i}" hidden></div></div>`; }).join("")}</div>` +
      `<h2 class="nr-h">500m 안 가게 <small>${fmt(around.length)}곳</small></h2>` +
      (around.length ? `<div class="nr-chips">${chips.slice(0, 9).map(c => `<a class="chip2" href="${esc(c[1])}">${esc(c[0])}<span class="n">${c[2]}</span></a>`).join("")}</div>` +
        `<ul class="nr-list">${around.slice(0, 5).map(p => `<li><a href="map.html?q=${encodeURIComponent(p.name)}"><b>${esc(p.name)}</b><small>${esc(p.menu_kind || p.type || p.kind)}</small><span>${mtxt(p.dist)}</span></a></li>`).join("")}</ul>`
        : `<p class="nr-empty">500m 안에 지도에 올린 가게가 없어요. <a href="map.html">지도에서 넓게 보기 →</a></p>`) +
      `<p class="room-note">거리는 직선 거리예요. 버스 도착 시간은 경기도 버스정보 예측이에요.</p>`;
    box.onclick = e => {
      if (e.target.closest("[data-again]")) { renderNear(box); return; }
      const b = e.target.closest("[data-stop]"); if (!b) return;
      const open = b.getAttribute("aria-expanded") === "true";
      box.querySelectorAll("[data-stop][aria-expanded='true']").forEach(x => { x.setAttribute("aria-expanded", "false"); document.getElementById(x.getAttribute("aria-controls")).hidden = true; });
      clearTimeout(nearTimer);
      if (open) return;
      b.setAttribute("aria-expanded", "true");
      arrivals(document.getElementById(b.getAttribute("aria-controls")), stops[+b.dataset.stop].ids, 0);
    };
  }
  // 펼친 정류소만 30초마다 4번 새로 받는다(중계 하루 한도 아끼기). 그다음은 '새로 보기'를 눌러야 한다
  async function arrivals(el, ids, round) {
    el.hidden = false;
    if (!round) el.innerHTML = `<p class="ar-note">오는 버스를 세는 중…</p>`;
    const res = await window.Arrive.check(window.BUS, ids);
    if (el.hidden || !el.isConnected) return;
    const more = round < 3 && !res.err;
    el.innerHTML = window.Arrive.html(res);
    if (more) nearTimer = setTimeout(() => { if (el.hidden) return; document.hidden ? addRe(el, ids) : arrivals(el, ids, round + 1); }, 30000);
    else addRe(el, ids);
  }
  function addRe(el, ids) {
    el.insertAdjacentHTML("beforeend", `<button class="chip2 ar-re" type="button">새로 보기</button>`);
    el.querySelector(".ar-re").addEventListener("click", ev => { ev.stopPropagation(); arrivals(el, ids, 0); });
  }

  // 처음에는 묻지 않고 고르게 둔다: 내 위치로 찾기 / 동네 기준점
  const box = document.getElementById("near");
  const first = () => {
    box.innerHTML = `<div class="nr-card nr-first"><button class="btn btn-dark" type="button" data-here>내 위치로 찾기</button>
      <p>위치는 거리 계산에만 쓰고 저장하지 않아요.</p>
      <div class="nr-bases">${BASES.map((b, i) => `<button class="chip2" type="button" data-base="${i}">${esc(b[3])} · ${esc(b[0])} 둘레 보기</button>`).join("")}</div></div>`;
    box.onclick = e => {
      if (e.target.closest("[data-here]")) return renderNear(box);
      const b = e.target.closest("[data-base]"); if (!b) return;
      const x = BASES[+b.dataset.base]; drawNear(box, [x[1], x[2]], `${x[0]} 정류소 기준`);
    };
  };
  // 전에 위치를 허락해 둔 사람은 한 번 더 누르지 않게 바로 찾는다
  first();
  if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "geolocation" }).then(p => { if (p.state === "granted" && box.querySelector("[data-here]")) renderNear(box); }).catch(() => {});
})();

/* 이남노트 첫 화면(2026-12-31 다시 만듦): 맨 위 2036년 예상도 영상, 주제별 카드 안 숫자. 카드 자체는 index.html에 그냥 적혀 있어 이 파일이 없어도 열린다.
   그 전 첫 화면(소개 영상 → 큰 문 → 가지)은 커밋 443676a까지, '내 주변 500m'는 near.js로 옮겼다. */
(() => {
  // ── 맨 위 영상: 소리 없는 7초 반복. 화면이 다 뜬 뒤에 받고, 움직임 줄이기·데이터 절약·느린 망이면 표지 그림만 둔다 ──
  const box = document.getElementById("film"), btn = box.querySelector(".film-stop"), PAUSE = btn.innerHTML;
  const PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  const net = navigator.connection || {};
  let v = null, held = false, shown = true;
  const run = () => { if (v && !held && shown && !document.hidden) v.play().catch(() => {}); };  // 자동 재생이 막히면 표지 그림이 그대로 남는다
  function start() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || net.saveData || /2g/.test(net.effectiveType || "")) return;
    v = document.createElement("video");
    v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.tabIndex = -1; v.setAttribute("aria-hidden", "true");
    v.src = `img/future/teaser-${matchMedia("(max-width: 759px)").matches ? "tall" : "wide"}.mp4`;
    v.addEventListener("playing", () => { box.classList.add("on"); btn.hidden = false; }, { once: true });
    box.querySelector("picture").after(v);
    new IntersectionObserver(e => { shown = e[e.length - 1].isIntersecting; shown ? run() : v.pause(); }).observe(box);
    document.addEventListener("visibilitychange", () => (document.hidden ? v.pause() : run()));
    addEventListener("pageshow", run);
    run();
  }
  document.readyState === "complete" ? start() : addEventListener("load", start, { once: true });
  btn.onclick = () => { held = !held; held ? v.pause() : run(); btn.innerHTML = held ? PLAY : PAUSE; btn.setAttribute("aria-label", held ? "그림 다시 움직이기" : "움직이는 그림 멈추기"); };

  // ── 카드 안 숫자 ──
  const put = (k, t) => { const el = document.querySelector(`[data-n="${k}"]`); if (el) { el.textContent = t; el.classList.add("on"); } };
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);  // 한국 날짜
  const H = window.OpenHours, B = window.BENEFITS_RECENT, P = window.PROGRAMS;
  // 지금 연 병원·약국: 지도의 '지금 여는 곳'과 같은 자료·같은 계산
  if (H) H.load().then(d => { const now = H.kst(), n = Object.values(d.of).filter(o => (H.status(o, now, d.holidays) || {}).open).length; put("med", n ? `지금 ${n}곳 열림` : "지금 연 곳 없음"); }).catch(() => {});
  // 접수 중 혜택·사장님 공고: 혜택 쪽 목록과 같은 기준
  if (B) { const n = B.items.filter(x => x.end && x.end >= today && (!x.start || x.start <= today)).length; if (n) put("ben", `접수 중 ${n}건`); }
  if (P) { const n = P.items.filter(x => !x.end || x.end >= today).length; if (n) put("biz", `모집 공고 ${n}건`); }
  // 지난 방문 뒤 새 공식 글(app.js가 먼저 sessionStorage inam_new에 적는다)
  try { const n = JSON.parse(sessionStorage.getItem("inam_new") || "[]").length; if (n) put("new", `새 글 ${n}건`); } catch (e) {}
})();

/* 이남노트 그림(2026-12-23 사용자 승인). <div data-g="plan"> = 공사 연표(data/plan.js), <div data-g="last"> = 집에 오는 막차(data/last.js).
   data-in이 있으면 바깥 카드 안에 들어가는 모양(테두리·제목 없음). 날짜·시각을 여기에 적지 않는다 — 자료 파일만 고친다. */
(() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const kst = () => new Date(Date.now() + 9 * 3600e3);  // getUTC*로 읽으면 한국 시각

  // ── 공사 연표. at·from·to는 해를 소수로(2029.79 = 2029년 10월)
  const Y0 = 2023, Y1 = 2041, at = y => (y - Y0) / (Y1 - Y0) * 100, pc = y => at(y).toFixed(2) + "%";
  const nowY = () => { const d = kst(), y = d.getUTCFullYear(), a = Date.UTC(y, 0, 1); return y + (d - a) / (Date.UTC(y + 1, 0, 1) - a); };
  const plan = el => {
    const P = window.PLAN; if (!P) return;
    const now = nowY(), inside = el.hasAttribute("data-in");
    const ax = `<div class="ax" aria-hidden="true"><span style="left:0">2023</span><u style="left:0"></u>` +
      [2030, 2035].map(y => Math.abs(at(y) - at(now)) < 9 ? "" : `<span style="left:${pc(y)}">${y}</span><u style="left:${pc(y)}"></u>`).join("") +
      `<span class="end" style="left:100%">2040</span><u style="left:${pc(2040)}"></u><span class="now" style="left:${pc(now)}">지금</span><u class="nl" style="left:${pc(now)}"></u></div>`;
    const rows = P.rows.map(p => {
      const h = `<div class="h"><b>${esc(p.name)}</b><span>${esc(p.sub)}</span></div>`;
      if (p.none) return `<li class="r nd">${h}<div class="t"><i class="g-none"></i><p><span>${esc(p.none)}</span></p></div></li>`;
      const a = p.from || Y0, n = Math.min(now, p.to);
      return `<li class="r">${h}<div class="t"><i class="g-past${p.from ? "" : " fade"}" style="left:${pc(a)};width:${(at(n) - at(a)).toFixed(2)}%"></i>` +
        `<i class="g-next" style="left:${pc(n)};width:${(at(p.to) - at(n)).toFixed(2)}%"></i>` +
        p.marks.map(m => `<i class="dot" style="left:${pc(m.at)}"></i><em class="${at(m.at) > 55 ? "rt" : ""}" style="left:${pc(m.at)}">${esc(m.what)} <b>${esc(m.when)}</b>${m.more ? " · " + esc(m.more) : ""}</em>`).join("") + `</div></li>`;
    }).join("");
    el.innerHTML = `<div class="gc${inside ? " in" : ""}">${inside ? "" : "<h3>가장 먼저 열리는 건 84호선,<br>고속도로·철도는 날짜 미정</h3>"}` +
      `<p class="sub">초록은 지나온 시간, 빗금은 목표입니다. 목표는 바뀔 수 있습니다.</p><ol class="g1" aria-label="이동·남사 공사 여섯 가지의 목표 시점">${ax}${rows}</ol>` +
      `<p class="gsrc">84호선: 용인시 발표(<a href="https://weekly.hankooki.com/news/articleView.html?idxno=7188795" rel="noopener" target="_blank">주간한국</a>) · 나머지 출처는 ${inside ? '<a href="news.html#clock">공사 시계</a>' : "바로 아래 ‘사업마다 자세히’"} · 84호선·45호선은 시작 시점을 확인하지 못해 왼쪽을 흐리게 그림 · 기준일 ${esc(P.as_of)}</p></div>`;
  };

  // ── 집에 오는 막차. 새벽 5시 전은 전날 밤 버스로 친다. 토·일·공휴일은 주말 시각(공휴일은 data/today.json)
  const T0 = 19 * 60, T1 = 26 * 60, X = v => Math.max(0, Math.min(100, (v - T0) / (T1 - T0) * 100)).toFixed(2) + "%";
  const mins = s => { const [h, m] = s.split(":").map(Number); return (h < 5 ? h + 24 : h) * 60 + m; };
  let hol = [];
  const today = () => { const d = new Date(kst() - 5 * 3600e3), w = d.getUTCDay(); return !w || w === 6 || hol.includes(d.toISOString().slice(0, 10).replace(/-/g, "")) ? "we" : "wd"; };
  const st = { town: null, day: null };
  try { st.town = localStorage.getItem("inam-town"); } catch (e) {}
  const last = el => {
    const L = window.LAST; if (!L) return;
    const td = today(), day = st.day || td, towns = Object.keys(L.wd), town = towns.includes(st.town) ? st.town : towns[0], R = L[day][town];
    const d = kst(), hm = d.toISOString().slice(11, 16), k = mins(hm), on = day === td && k >= T0 && k <= T1;
    const gone = L.wd[town].filter(a => day === "we" && !R.some(b => b[0] === a[0])).map(a => `${a[0]} ${a[1]}번`);
    const btn = (key, val, label, cur) => `<button type="button" data-${key}="${val}" aria-pressed="${val === cur}">${label}</button>`;
    el.innerHTML = `<div class="gc${el.hasAttribute("data-in") ? " in" : ""}"><h3>집에 오는 막차,<br>어디서 몇 시까지?</h3>` +
      `<div class="towns" role="group" aria-label="우리 동네">${towns.map(t => btn("town", t, t, town)).join("")}</div>` +
      `<div class="towns day" role="group" aria-label="요일">${btn("day", "wd", "평일", day)}${btn("day", "we", "주말·공휴일", day)}</div>` +
      `<div class="g4"><p class="nowt">${on ? `지금 ${hm} · 막차가 남은 곳 ${R.filter(r => mins(r[2]) >= k).length}곳` : "그곳에서 버스가 떠나는 마지막 시각"}</p>` +
      R.map(([a, n, t]) => { const m = mins(t); return `<div class="r${on && m < k ? " gone" : ""}"><div class="h"><b>${esc(a)}</b><span>${esc(n)}번</span><time>${esc(t)}</time></div>` +
        `<div class="t" aria-hidden="true">${m - T0 > 25 ? `<i style="width:${X(m)}"></i>` : ""}<u style="left:${X(m)}"></u>${on ? `<s style="left:${X(k)}"></s>` : ""}</div></div>`; }).join("") +
      `<div class="tk" aria-hidden="true"><span>19시</span><span>22시 30분</span><span>새벽 2시</span></div></div>` +
      (gone.length ? `<p class="sub">${esc(gone.join(", "))}은 주말·공휴일 시각이 없어 뺐습니다.</p>` : "") +
      `<p class="gsrc">출처: 경기도 버스정보 · ${esc(L.updated_at)} 받음 · 기점이나 회차 정류소에서 떠나는 시각 · 길이 막히거나 시간표가 바뀌면 다를 수 있으니 조금 일찍 나가세요</p></div>`;
  };

  const DRAW = { plan, last }, draw = k => document.querySelectorAll(`[data-g="${k}"]`).forEach(DRAW[k]);
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-g] [data-town], [data-g] [data-day]"); if (!b) return;
    const key = b.dataset.town ? "town" : "day", val = b.dataset[key], box = b.closest("[data-g]");
    st[key] = val;
    if (key === "town") try { localStorage.setItem("inam-town", val); } catch (x) {}
    draw("last");
    const f = box.querySelector(`[data-${key}="${val}"]`); if (f) f.focus({ preventScroll: true });
  });
  draw("plan"); draw("last");
  if (document.querySelector('[data-g="last"]')) {
    fetch("data/today.json").then(r => r.json()).then(t => { hol = (((t.sources || {}).holiday || {}).data || {}).days || []; draw("last"); }).catch(() => {});
    // 지금 선만 1분마다. 단추를 키보드로 고르는 중이면 건드리지 않는다
    setInterval(() => { if (!document.hidden && !(document.activeElement && document.activeElement.closest('[data-g="last"]'))) draw("last"); }, 60000);
  }
})();

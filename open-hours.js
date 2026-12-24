/* '지금 여는 병원·약국' 계산(2026-12-25). 자료는 data/open.json(scripts/update_open.py, 국립중앙의료원 등록 시간).
   시간은 등록된 것이라 임시 휴진·점심시간은 다를 수 있다 → 화면마다 전화 단추와 안내 한 줄을 같이 둔다.
   status(h, now, holidays) → { open, lunch, text, next } : 점심시간이면 open은 false, next는 정렬용(지금 열었으면 0, 아니면 여는 때까지 분) */
window.OpenHours = (() => {
  const DAY = ["", "월", "화", "수", "목", "금", "토", "일", "공휴일"];
  const min = s => +s.slice(0, 2) * 60 + +s.slice(2);
  const hm = s => (s === "2400" ? "24:00" : `${s.slice(0, 2)}:${s.slice(2)}`);
  // 휴대폰 시계가 다른 나라 시각이어도 한국 시각으로 센다
  const kst = (d = new Date()) => new Date(d.getTime() + (540 + d.getTimezoneOffset()) * 60000);
  const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const isHol = (d, hol) => (hol || []).includes(ymd(d));
  const slot = (h, d, hol) => h[isHol(d, hol) ? 8 : d.getDay() || 7];
  // 끝 시각이 시작보다 이르면(18:00~02:00) 다음 날로 넘어가는 곳
  const span = s => { const a = min(s[0]), b = min(s[1]); return [a, b <= a ? b + 1440 : b]; };
  // 비고에 적힌 점심시간("점심시간 13:00~14:00", "13:00~14:00 점심시간", "평일 휴게시간 13:00~14:00")
  function lunchOf(note) {
    if (!/점심|휴게/.test(note || "")) return null;
    const m = note.match(/(\d{1,2}):?(\d{2})\s*[~\-]\s*(\d{1,2}):?(\d{2})/);
    return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4], `${m[1]}:${m[2]}~${m[3]}:${m[4]}`] : null;
  }
  function status(o, now = kst(), hol = []) {
    const h = o && o.hours; if (!h || !Object.keys(h).length) return null;
    const m = now.getHours() * 60 + now.getMinutes(), t = slot(h, now, hol), y = slot(h, add(now, -1), hol);
    const on = t && m >= span(t)[0] && m < span(t)[1] ? [t, span(t)[1] - m] : y && span(y)[1] > 1440 && m < span(y)[1] - 1440 ? [y, span(y)[1] - 1440 - m] : null;
    if (on) {
      const L = lunchOf(o.note), sat = now.getDay() === 6 || now.getDay() === 0 || isHol(now, hol);
      if (L && !sat && m >= L[0] && m < L[1]) return { open: false, lunch: true, next: L[1] - m, text: `점심시간 ${L[2]}` };  // 연 곳으로 세지 않는다(12-25 Codex 검수)
      return { open: true, next: 0, text: `지금 열림 · ${hm(on[0][1])}까지`, soon: on[1] <= 30 };
    }
    for (let i = 0; i < 8; i++) {
      const d = add(now, i), s = slot(h, d, hol);
      if (!s || (i === 0 && m >= span(s)[0])) continue;
      const w = DAY[d.getDay() || 7];
      return { open: false, next: i * 1440 + span(s)[0] - m, text: i === 0 ? `오늘 ${hm(s[0])}에 열어요` : i === 1 ? `내일(${w}) ${hm(s[0])}에 열어요` : `${w}요일 ${hm(s[0])}에 열어요` };
    }
    return { open: false, next: 1e6, text: "지금은 닫힘" };
  }
  // 요일별 시간을 같은 것끼리 묶는다: [["월·화·목", "09:00~18:00"], ["수", "쉼"], …]
  function week(h) {
    const out = [];
    for (let d = 1; d <= 8; d++) {
      const v = h[d] ? `${hm(h[d][0])}~${hm(h[d][1])}` : "쉼", g = out.find(x => x[1] === v);
      if (g) g[0].push(DAY[d]); else out.push([[DAY[d]], v]);
    }
    return out.map(([ds, v]) => [ds.join("·").replace("월·화·수·목·금", "평일"), v]);
  }
  // 오늘 몇 시까지 보는지 → [글, 지금 열었나]. 달빛어린이병원은 평일 칸에 밤 진료 시간만 있어서 '오늘 18:00에 열어요'라고 하면 낮에는 닫은 것처럼 읽힌다
  function today(o, now = kst(), hol = []) {
    const s = slot(o.hours, now, hol), m = now.getHours() * 60 + now.getMinutes();
    if (!s) return ["오늘은 밤 진료 없음", false];
    const [a, b] = span(s), t = `${hm(s[0])}~${hm(s[1])}`;
    return m >= a && m < b ? [`지금 열림 · ${hm(s[1])}까지`, true] : m < a ? [`오늘 ${a >= 1020 ? "밤 진료 " : ""}${t}`, false] : [`오늘은 끝남(${t})`, false];
  }
  let loading = null;
  const load = () => loading || (loading = fetch("data/open.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => ({ ...d, of: { ...(d.clinics || {}), ...(d.pharmacies || {}) } })).catch(e => { loading = null; throw e; }));
  return { status, week, today, load, kst, isHol, lunchOf };
})();

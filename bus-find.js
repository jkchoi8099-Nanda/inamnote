/* 목적지로 버스 찾기(2026-12-25): "서울역 가려면 몇 번?" — 노선 번호를 모르는 사람이 가는 곳 이름으로 찾는다.
   data/bus.js의 노선별 정류소 순서만으로 계산한다(갈아타기는 안 한다 → 없으면 네이버 지도로 보낸다).
   find(B, 찾는 말, 타는 곳) → [{ r 노선, back 돌아오는 쪽인가, boards [{hub, sid, i}], off {sid, name}, n·far 가장 가까운·먼 '타는 곳'에서 정거장 수 }] */
window.BusFind = (() => {
  // 동네 네 곳: 한가운데와 반경(m). 정류소·병원 좌표로 잡았다. 이 밖의 마을은 '어디서든'이나 '내 위치'로 찾는다
  const HUBS = [["한숲시티", 37.1551, 127.1735, 1100], ["송전", 37.1405, 127.1972, 1100], ["천리", 37.1915, 127.207, 1200], ["남사(내기)", 37.1141, 127.15, 1100]];
  const QUICK = ["서울역", "강남역", "기흥역", "동탄역", "오산역", "용인터미널"];
  // 사람들이 쓰는 말 → 정류소 이름에 있는 말
  // 서울역 ↔ 숭례문: 4101번은 숭례문까지 간다. '수원'은 '흥국생명연수원'·'수원컨트리클럽'에 걸려 역·터미널로만 본다
  const SAME = { "서울": ["서울역", "숭례문"], "서울역": ["서울역", "숭례문"], "수원": ["수원역", "수원버스터미널", "수원터미널"], "오산역": ["오산역", "오산터미널"], "남대문": ["숭례문"], "강남": ["강남역"], "동탄": ["동탄"], "용인시내": ["용인터미널", "중앙시장"], "터미널": ["용인터미널", "오산터미널"],
    "용인시청": ["시청.용인대역"], "시청": ["시청.용인대역"], "명지대": ["명지대"], "에버랜드": ["에버랜드"], "양재": ["양재"], "오산": ["오산역", "오산터미널"], "기흥": ["기흥역"] };
  const M = (a, b) => Math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 88800);
  const clean = s => String(s).toLowerCase().replace(/[\s.,·()\-]/g, "");
  const plain = s => s.replace(/\((중|경유)\)$/, "");
  const skip = s => /경유|미정차/.test(s);  // 서지 않고 지나가는 자리
  const wordsOf = q => { const t = clean(q).replace(/(가는(버스|길|법)?|까지|방면|버스)$/, ""); return (SAME[t] || [t]).map(clean).filter(w => w.length > 1); };
  // 정류소 이름은 '강남역.지오다노'처럼 점으로 이어 쓴다. 토막의 앞이나 끝이 찾는 말과 같을 때만 맞는 것으로 본다. '오산역e-편한세상아파트'는 오산역이 아니다
  const hits = (nm, W) => (/아파트/.test(nm) && !W.some(w => /아파트/.test(w)) ? false : [...nm.split(/[.,()]/), nm].map(clean).some(t => W.some(w => t.startsWith(w) || t.endsWith(w))));
  const inside = (B, s) => s[0] >= B.area[0] && s[0] <= B.area[1] && s[1] >= B.area[2] && s[1] <= B.area[3];

  // from: null(어디서든) | "송전" 같은 동네 이름 | [위도, 경도](내 위치)
  function find(B, q, from = null) {
    const W = wordsOf(q); if (!W.length) return [];
    const ST = B.stations, out = [];
    const spots = Array.isArray(from) ? [["내 위치", from[0], from[1], 1000]] : from ? HUBS.filter(h => h[0] === from) : HUBS;
    for (const r of B.routes) {
      if (r.no.includes("똑버스")) continue;
      const N = r.stops.length, turn = r.turn && r.turn < r.stops_total ? r.turn : 0;
      // 기점 → 회차, 회차 → 기점을 따로 본다(회차 정류소를 넘겨 타고 있는 길은 권하지 않는다)
      for (const [a, b, back] of turn ? [[0, turn - 1, false], [turn - 1, N - 1, true]] : [[0, N - 1, false]]) {
        const offs = [];
        for (let j = a; j <= b; j++) { const s = ST[r.stops[j]]; if (s && !skip(s[2]) && hits(plain(s[2]), W)) offs.push(j); }
        if (!offs.length) continue;
        const boards = [];
        const best = (test, cost) => { let top = null; for (let i = a; i < offs.at(-1); i++) { const s = ST[r.stops[i]]; if (!s || skip(s[2]) || !test(s)) continue;
          const j = offs.find(x => x > i); if (j == null || M(s, ST[r.stops[j]]) < 700) continue; const c = cost(s, i); if (!top || c < top.c) top = { i, j, c }; } return top; };
        for (const h of spots) { if (W.some(w => clean(h[0]).includes(w))) continue; const t = best(s => M(s, h.slice(1, 3)) <= h[3], s => M(s, h.slice(1, 3))); if (t) boards.push({ hub: h[0], sid: r.stops[t.i], name: plain(ST[r.stops[t.i]][2]), i: t.i, j: t.j }); }
        // 네 동네를 안 지나면(덕성·묵리 등) 이동·남사 안에서 마지막에 타는 정류소 하나
        if (!boards.length && !from) { const t = best(s => inside(B, s), (s, i) => -i); if (t) boards.push({ hub: "", sid: r.stops[t.i], name: plain(ST[r.stops[t.i]][2]), i: t.i, j: t.j }); }
        if (!boards.length) continue;
        // 타는 곳마다 처음 만나는 내릴 정류소가 다를 수 있다. 내리는 곳이 같은 것끼리만 한 줄로 묶는다(12-25 Codex 검수)
        for (const j of new Set(boards.map(x => x.j))) add(r, back, boards.filter(x => x.j === j), j);
      }
    }
    function add(r, back, boards, j) {
        const o = ST[r.stops[j]];
        out.push({ r, back, boards, off: { sid: r.stops[j], name: plain(o[2]) }, n: Math.min(...boards.map(x => x.j - x.i)), far: Math.max(...boards.map(x => x.j - x.i)) });
    }
    const every = r => r.gap_off || r.gap || 999;
    const edge = x => !x.boards[0].hub;  // 동네 네 곳을 안 지나고 가장자리에서만 타는 버스는 뒤로
    return out.sort((x, y) => edge(x) - edge(y) || every(x.r) - every(y.r) || x.n - y.n);
  }
  return { find, HUBS, QUICK };
})();

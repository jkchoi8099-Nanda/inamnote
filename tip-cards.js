/* 생활 제도 카드(data/tips.js TIPS)를 그린다. <div data-tips="appliance bulky" data-open></div> — data-open이면 '자세히'를 펼친 채로.
   2026-12-31까지 benefits.html 안에 있던 것을 떼어, 큰 쓰레기 쪽(trash.html)과 혜택 쪽이 같이 쓴다. */
(() => {
  const T = window.TIPS || [];
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);  // 한국 날짜
  const card = (t, open) => {
    const stale = (new Date(today) - new Date(t.checked)) / 864e5 > 120;
    const points = `<ul>${t.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>`;
    return `<article class="tip" id="tip-${esc(t.id)}">
      <div class="tip-h"><img src="img/emoji/${esc(t.emoji)}.webp" alt="" width="44" height="44"><h2>${esc(t.title)}</h2></div>
      <p class="lead">${esc(t.lead)}</p>
      ${open ? points : `<details><summary>자세히 보기</summary>${points}</details>`}
      <div class="how">${t.how.map(([l, u]) => `<a href="${esc(u)}"${u.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(l)}</a>`).join("")}</div>
      <p class="meta">${t.hours ? esc(t.hours) + "<br>" : ""}출처: ${t.src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(", ")}
        · ${esc(t.checked.replaceAll("-", "."))} 확인${stale ? ' · <span class="stale">확인한 지 오래됐어요, 원문을 먼저 보세요</span>' : ""}</p></article>`;
  };
  for (const el of document.querySelectorAll("[data-tips]")) {
    const ids = el.dataset.tips.split(" ");
    el.innerHTML = T.filter(t => ids.includes(t.id)).map(t => card(t, "open" in el.dataset)).join("") || '<p class="empty">안내를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</p>';
  }
})();

/* 이남노트: data/*.json을 읽어 화면을 채운다. 외부 라이브러리 없음. */
(function () {
  'use strict';
  var DAYS = '일월화수목금토';

  function kstNow() {
    var n = new Date();
    return new Date(n.getTime() + (n.getTimezoneOffset() + 540) * 60000);
  }
  // 한국 날짜 'YYYY-MM-DD'. kstNow().toISOString()은 0시~9시에 어제가 나온다(2026-12-31 고침)
  function kstDay() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(path) {
    return fetch(path, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function hm(iso) {
    if (!iso) return '';
    var m = /T(\d{2}):(\d{2})/.exec(iso);
    return m ? m[1] + ':' + m[2] : '';
  }
  function ageHours(iso) {
    if (!iso) return 999;
    var t = Date.parse(iso);
    return isNaN(t) ? 999 : (Date.now() - t) / 3600000;
  }
  function dotDate(s) { return String(s || '').replace(/-/g, '.'); }

  var BADGE = { ok: ['b-ok', '1차 출처 확인'], news: ['b-news', '보도 기준'], warn: ['b-warn', '원문 재확인 전'] };
  var TYPE = { gov: ['t-gov', '공식'], news: ['t-news', '보도'], site: ['t-site', '공사'], shop: ['t-shop', '새 가게'], road: ['t-road', '길'] };

  /* 사이트 설정: 갱신 쉬는 중, 문의처, 최종 갱신일 */
  load('data/site.json').then(function (s) {
    var last = Date.parse(s.last_reviewed + 'T00:00:00+09:00');
    var days = (Date.now() - last) / 86400000;
    var d = $('dormant');
    if (d && days > (s.dormant_after_days || 14)) {
      d.querySelector('span').textContent = '이번 주는 갱신을 쉬고 있습니다. 마지막 확인 ' + dotDate(s.last_reviewed) + ' · 날짜를 꼭 확인하세요.';
      d.hidden = false;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-last-reviewed]'), function (el) { el.textContent = dotDate(s.last_reviewed); });
    var c = s.contact || {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-contact]'), function (el) {
      if (c.kakao_channel_url) {
        el.innerHTML = '<a href="' + esc(c.kakao_channel_url) + '" rel="noopener" target="_blank">카카오톡 채널 ' + esc(c.kakao_search_id || '이남노트') + '</a> 1:1 채팅';
      }
    });
  }).catch(function () {});

  /* 오늘 한 줄(첫 화면). today.json은 자동 수집(scripts/update_today.py) 결과다 */
  var EXAMPLE = false;
  function srcLine(t, S) {
    if (EXAMPLE) return '<span class="src">예시 자료 · 자동 수집을 연결하면 실제 값으로 바뀝니다</span>';
    var w = S.weather, stale = !w || !w.ok || ageHours(w.at) > 3;
    return '<span class="src' + (stale ? ' stale' : '') + '">' + (stale ? '오래된 자료 · ' : '자동 · ') +
      '기상청 · 에어코리아 실시간(확정 전) · ' + (w && w.at ? dotDate(w.at.slice(5, 10)) + ' ' + hm(w.at) : '') + '</span>';
  }

  /* 지난 방문 뒤 새로 올라온 공식 소식(2026-10-18). 다시 들어온 사람이 "뭐가 새로 생겼나"를 한눈에 보게 한다.
     localStorage inam_seen = 지난번에 본 우리 동네 글 주소 목록, sessionStorage inam_new = 이번 방문에서 '새 글'로 칠 주소.
     처음 온 브라우저는 새 글 0(전부 새 글로 치지 않는다). 같은 방문 안에서는 새로고침해도 표시가 남는다.
     notices.html도 같은 저장값으로 '새 글' 표시를 한다(그쪽 newSet과 같은 규칙). 저장이 막힌 브라우저는 표시 없이 지나간다 */
  var TOWN = ((window.NOTICES && window.NOTICES.items) || []).filter(function (x) { return x.scope !== 'city'; });  // 용인시 전체 글은 빼고 우리 동네 글만
  var NEW = (function () {
    try {
      var ses = sessionStorage.getItem('inam_new');
      if (ses) return JSON.parse(ses);
      var all = TOWN.map(function (x) { return x.url; }), seen = localStorage.getItem('inam_seen'), fresh = [];
      if (seen) { var had = {}; JSON.parse(seen).forEach(function (u) { had[u] = 1; }); fresh = all.filter(function (u) { return !had[u]; }); }
      if (all.length) { sessionStorage.setItem('inam_new', JSON.stringify(fresh)); localStorage.setItem('inam_seen', JSON.stringify(all)); }
      return fresh;
    } catch (e) { return []; }
  })();

  var row = $('today-row');
  if (row) {
    var k = kstNow();
    var stampText = (k.getMonth() + 1) + '월 ' + k.getDate() + '일 (' + DAYS[k.getDay()] + ')';
    load('data/today.json').then(function (t) {
      var S = t.sources || {};
      EXAMPLE = !!t.example;
      var w = S.weather && S.weather.data, a = S.air && S.air.data;

      if (row) {
        // 날씨 한 줄. 10-16에 흐르는 전광판으로 만들었다가 2026-11-11에 멈췄다(첫 화면 정리: 흐르는 글자는 읽다 놓치고 좁은 화면에서 잘렸다).
        // 조각을 나란히 놓고 자리가 모자라면 줄을 바꾼다(잘리는 글자 없음). 줄 전체가 weather.html 링크, 끝의 '10일 예보 ›'가 누를 수 있다는 표시.
        // 약국 칸은 이 줄에서 뺐다(사용자 10-16 "지금 연 약국 없음 지우고")
        var tk = [];
        if (w) {
          tk.push('<b>' + esc(Math.round(parseFloat(w.temp))) + '°</b> ' + esc(w.sky));
          if (w.tmn != null && w.tmx != null) tk.push('최저 ' + esc(Math.round(w.tmn)) + '° · 최고 ' + esc(Math.round(w.tmx)) + '°');
          if (w.pop_at) tk.push(esc(w.pop_at) + ' 비 ' + esc(w.pop_max) + '%');
        }
        if (a) {
          // 미세먼지·초미세먼지 가운데 나쁜 쪽을 보인다(2026-12-24: 초미세먼지 '나쁨'인 날 '미세먼지 보통'만 나왔다). 에어코리아 값은 그대로
          var bad = function (x) { return ['좋음', '보통', '나쁨', '매우나쁨'].indexOf(String(x[1]).replace(/\s/g, '')); };
          var g = [['미세먼지', a.pm10_grade], ['초미세먼지', a.pm25_grade]].filter(function (x) { return x[1]; }).sort(function (x, y) { return bad(y) - bad(x); })[0];
          if (g) tk.push('<span class="' + (/나쁨/.test(g[1]) ? 'tone-bad' : 'tone-ok') + '">' + g[0] + ' ' + esc(g[1]) + '</span>');
        }
        row.innerHTML = '<a class="wx" href="weather.html"><b class="wx-d">' + stampText + '</b><span class="wx-items">' +
          tk.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</span><span class="wx-go">10일 예보 ›</span></a>';
        var box = $('today-line');
        box.insertAdjacentHTML('beforeend', srcLine(t, S));
        var al = S.alerts && S.alerts.data && S.alerts.data.items;
        // 10-18부터 항목에 특보 이름이 들어 있다("강풍 예비특보 · 시각 · 용인 구역"). 옛 형식이면 머리말을 붙인다
        if (al && al.length && $('alert')) {
          $('alert').textContent = (/특보|주의보|경보/.test(al[0]) ? '' : '기상특보 · ') + al[0] + (al.length > 1 ? ' 외 ' + (al.length - 1) + '건' : '');
          $('alert').hidden = false;
        }
      }
    }).catch(function () {
      row.innerHTML = '<b>' + stampText + '</b><span>오늘 정보를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</span>';
    });
  }

  /* 새 소식(news.html #feed, 2026-12-31까지는 첫 화면에 있었다). 2026-10-20 사용자 "이남 소식에 포함된 모든 뉴스 및 혜택들 중에서 어떤 정보든 좋으니 가장 최근 순으로 …
     헤더를 만들어야겠지. 용인시 혜택인지 보상인지 청약인지" → 공식 소식 전부(용인시 전체 글 포함)·기사(feed.json)·혜택(data/benefits_recent.js)·
     용인 사장님 지원사업(data/programs.js)을 날짜 하나로 줄 세우고, 줄마다 머리에 무슨 소식인지 꼬리표를 단다.
     혜택·지원사업은 원본에 게시일이 없어 접수 시작일을 날짜로 친다 → 아직 접수 전이거나 접수가 끝난 것은 뺀다(나온 날을 지어내지 않는다).
     같은 날이면 우리 동네 글(보상·청약·고시·읍·LH) → 혜택·지원사업 → 기사 → 용인시 전체 글 순. 공식 글을 누르면 소식 화면 읽기 창(notices.html#r=키). */
  var NTAG = function (x) {
    var s = x.src;
    return s === '토지이음 고시' || x.cat === 'gosi' ? ['공식 고시', 't-gov'] : s === 'LH 보상공고' || x.cat === 'comp' ? ['보상', 't-site'] : s === 'LH 청약·임대' ? ['청약·임대', 't-shop'] :
      /^LH/.test(s) ? ['LH 소식', 't-gov'] : /읍 소식$/.test(s) ? [s, 't-gov'] : ['용인시 소식', 't-news'];
  };
  var AREA_TAG = { yongin: '용인시 혜택', gg: '경기도 혜택', nation: '전국 혜택' };
  // notices.html key()와 같은 계산(원문 주소로 만든 짧은 키)
  var nkey = function (u) { var h = 5381; for (var i = 0; i < u.length; i++) h = (h * 33 + u.charCodeAt(i)) >>> 0; return h.toString(36); };
  // 기사(feed.json) 한 건의 짧은 키 — 같은 기사 주소를 두 소식이 쓰기도 해서 날짜까지 넣는다
  var akey = function (i) { return nkey(i.url + '#' + i.date); };
  var clean = function (t) { return String(t).replace(/^\[(신규|변경|폐지)\]\s*/, ''); };
  // 혜택 하나 → 혜택 화면 읽기 창(#b=서비스ID, 2026-10-23). 뒤에 깔린 목록은 그 혜택 이름으로 찾은 채로
  var benHref = function (x) { return 'benefits.html?area=' + x.area + '&q=' + encodeURIComponent(x.name) + (x.id ? '#b=' + x.id : ''); };

  function feedRows(articles) {
    var today = kstDay();
    var isNew = {}; NEW.forEach(function (u) { isNew[u] = 1; });
    var open = function (x) { return x.start && x.start <= today && (!x.end || x.end >= today); };
    // 날짜가 빈 항목이 하나만 있어도 칸 전체가 멈췄다(10-26 레이더 공고 end=null) → 빈 값은 빈 글자로
    var md = function (d) { return d ? dotDate(String(d).slice(5)) : ''; };
    var rows = [];
    ((window.NOTICES && window.NOTICES.items) || []).forEach(function (x) {
      var tg = NTAG(x);
      rows.push({ date: x.date, rank: x.scope === 'city' ? 3 : 0, tag: tg[0], cls: tg[1], href: 'notices.html#r=' + nkey(x.url), title: clean(x.title),
        meta: (isNew[x.url] ? '<span class="badge b-new">새 글</span>' : '') + '<span class="badge b-ok">공식 원문</span>' + esc(x.org || x.src) });
    });
    ((window.BENEFITS_RECENT && window.BENEFITS_RECENT.items) || []).filter(open).forEach(function (x) {
      rows.push({ date: x.start, rank: 1, tag: AREA_TAG[x.area] || '혜택', cls: 't-ben', title: x.name,
        href: benHref(x), meta: '접수 ' + md(x.start) + (x.end ? '~' + md(x.end) : '') });
    });
    // 지원사업은 start~end가 접수 기간, 교육·행사는 start가 행사일·end가 신청 마감(build_programs.py)
    ((window.PROGRAMS && window.PROGRAMS.items) || []).filter(open).forEach(function (x) {
      var edu = x.kind !== '지원사업';
      rows.push({ date: x.start, rank: 1, tag: edu ? '사장님 교육' : '사장님 지원', cls: 't-ben', title: x.name, href: 'benefits.html#biz-sec',
        meta: (edu ? '교육 ' + md(x.start) + (x.end ? ' · 신청 ' + md(x.end) + '까지' : '')
          : '접수 ' + md(x.start) + (x.end ? '~' + md(x.end) : ' · 상시 접수')) + ' · ' + esc(x.org) });
    });
    // 기사도 원문 사이트를 새 창으로 열지 않고 소식 화면 읽기 창(news.html#a=키)에서 본다(2026-12-16 사용자)
    articles.forEach(function (i) {
      var t = TYPE[i.type] || TYPE.news, b = BADGE[i.badge] || BADGE.warn;
      rows.push({ date: i.date, rank: 2, tag: t[1], cls: t[0], title: i.title, href: 'news.html#a=' + akey(i), akey: akey(i),
        meta: '<span class="badge ' + b[0] + '">' + b[1] + '</span>' + esc(i.source) });
    });
    return rows.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.rank - b.rank; });
  }
  function rowHtml(r) {
    return '<li><a href="' + esc(r.href) + '"' + (r.akey ? ' data-akey="' + r.akey + '"' : '') + '><span class="fh"><span class="t ' + r.cls + '">' + esc(r.tag) + '</span><span class="num">' + esc(dotDate(r.date.slice(5))) + '</span></span>' +
      '<b>' + esc(r.title) + '</b><span class="s">' + r.meta + '</span></a></li>';
  }
  function drawFeed(el, rows, n) {
    el.innerHTML = rows.slice(0, n).map(rowHtml).join('') || '<li><b>아직 모은 소식이 없어요.</b></li>';
    var more = $('feed-more');
    if (more) {
      more.hidden = rows.length <= n;
      more.textContent = '더 보기 (' + (rows.length - n) + '건 더)';
      more.onclick = function () { drawFeed(el, rows, n + 10); history.replaceState(Object.assign({}, history.state || {}, { rows: n + 10 }), ''); var a = el.children[n] && el.children[n].querySelector('a'); if (a) a.focus({ preventScroll: true }); };
    }
  }

  /* 보상 공고(land.html, 2026-12-31): 열람·의견 기한이 남은 것(가까운 순) → 최근 것. 기한 기준은 notices.html until()과 같다(공고일에서 90일 안).
     '보상' 갈래에 함께 들어오는 위반건축물·무단점유 처분 글은 제목으로 거른다 */
  var compEl = $('comp-feed');
  if (compEl) {
    var day = kstDay();
    var live = function (x) { return !!x.until && x.until >= day && (Date.parse(x.until) - Date.parse(x.date)) / 864e5 <= 90; };
    compEl.innerHTML = ((window.NOTICES && window.NOTICES.items) || []).filter(function (x) { return (x.src === 'LH 보상공고' || x.cat === 'comp') && /보상|재결|협의|사업인정/.test(x.title); })
      .sort(function (a, b) { var p = live(a), q = live(b); return p !== q ? (p ? -1 : 1) : p ? (a.until < b.until ? -1 : a.until > b.until ? 1 : 0) : a.date < b.date ? 1 : a.date > b.date ? -1 : 0; })
      .slice(0, 6).map(function (x) {
        return rowHtml({ href: 'notices.html?tab=comp#r=' + nkey(x.url), cls: 't-site', tag: x.src === 'LH 보상공고' ? 'LH' : '용인시', date: x.date, title: clean(x.title),
          meta: (live(x) ? '<span class="badge b-warn">' + esc(dotDate(x.until.slice(5))) + '까지</span>' : '') + esc(x.org || x.src) });
      }).join('') || '<li><b>보상 공고를 불러오지 못했어요. 아래 ‘전체 보기’에서 찾아 주세요.</b></li>';
  }

  /* 긴 목록은 앞의 몇 줄만 보이고 단추로 편다: <ol data-more="3">. 이 파일이 없으면 모두 보인다 */
  Array.prototype.forEach.call(document.querySelectorAll('[data-more]'), function (el) {
    var n = parseInt(el.getAttribute('data-more'), 10), rest = Array.prototype.slice.call(el.children, n);
    if (rest.length < 2) return;
    rest.forEach(function (x) { x.hidden = true; });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-light feed-more'; b.textContent = '이전 기록 ' + rest.length + '건 더 보기';
    b.onclick = function () { rest.forEach(function (x) { x.hidden = false; }); b.remove(); rest[0].tabIndex = -1; rest[0].focus({ preventScroll: true }); };
    el.insertAdjacentElement('afterend', b);
  });

  /* 기사 읽기 창(news.html, 2026-12-16 사용자 "글 누르면 새 창으로 열지 말고 이남노트 안에서 볼 수 있게").
     notices.html 읽기 창과 같은 흐름: 주소 끝 #a=키로 열고, 휴대폰 뒤로가기·'소식' 버튼·Esc로 닫는다.
     원문 기사는 같은 탭으로 열어 뒤로가기로 돌아온다. 본문은 AI가 초안을 쓰고 원문과 대조한 feed.json 요약이다(2026-12-24 화면에도 그렇게 적는다). */
  function articleReader(items) {
    var rd = $('rd'), rdIn = $('rd-in'), main = document.querySelector('main');
    if (!rd || !rdIn) return;
    var openKey = null, closing = false, lastY = 0, from = null;
    var fill = function (i) {
      var t = TYPE[i.type] || TYPE.news, b = BADGE[i.badge] || BADGE.warn;
      rdIn.innerHTML = '<span class="top"><span class="t ' + t[0] + '">' + esc(t[1]) + '</span><span class="badge ' + b[0] + '">' + b[1] + '</span><span class="num">' + esc(i.date_label || dotDate(i.date)) + '</span></span>' +
        '<h2 id="rd-title">' + esc(i.title) + '</h2><p class="org">출처: ' + esc(i.source) + '</p>' +
        '<div class="rd-body"><p>' + esc(i.body) + '</p></div>' +
        '<a class="rd-go" href="' + esc(i.url) + '" rel="noopener">원문 기사 보기</a>' +
        '<p class="rd-src">AI가 초안을 쓰고 원문과 대조한 요약이에요. 일정·기한·신청 방법은 꼭 원문에서 확인하세요.</p>';
    };
    var route = function () {
      var m = location.hash.match(/^#a=([a-z0-9]+)$/), k = m && m[1];
      var x = null;
      if (k) for (var n = 0; n < items.length; n++) if (akey(items[n]) === k) { x = items[n]; break; }
      closing = false;
      if (!x) {
        if (!rd.hidden) {
          rd.hidden = true; if (main) main.inert = false; document.body.style.overflow = '';
          var st = history.state;
          scrollTo(0, st && st.y != null ? st.y : lastY);
          if (from && from.isConnected) from.focus({ preventScroll: true });
        }
        openKey = null;
        return;
      }
      if (openKey === k && !rd.hidden) return;  // popstate와 hashchange가 함께 와도 한 번만
      if (rd.hidden) lastY = scrollY;
      openKey = k;
      rd.hidden = false; if (main) main.inert = true; rd.scrollTop = 0; document.body.style.overflow = 'hidden';
      fill(x);
      $('rd-back').focus({ preventScroll: true });
    };
    main.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-akey]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      from = a;
      history.replaceState(Object.assign({}, history.state || {}, { y: scrollY }), '');
      history.pushState({ reader: true, view: view, rows: (history.state && history.state.rows) || 0 }, '', '#a=' + a.getAttribute('data-akey'));
      route();
    });
    // 카드에서 열었으면 뒤로가기와 똑같이, 첫 화면·공유 주소로 바로 들어왔으면 #a=만 지운다
    var close = function () {
      if (closing) return;
      closing = true;
      if (history.state && history.state.reader) history.back();
      else { history.replaceState(null, '', location.pathname + location.search); route(); }
    };
    $('rd-back').addEventListener('click', close);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !rd.hidden) close(); });
    addEventListener('popstate', route);
    addEventListener('hashchange', route);
    route();
  }

  /* 새 소식 쪽의 두 보기: 모두(날짜순 목록) / 기사 요약(카드). 옛 주소 news.html#news와 기사 공유 주소(#a=키)는 기사 요약으로 연다.
     목록에서 기사를 열고 새로 고치면 history.state.view로 목록 보기에 돌아온다 */
  var pick = $('pick'), view = (history.state && history.state.view) || (/^#(news$|a=)/.test(location.hash) ? 'news' : 'feed');
  function show(v) {
    view = v;
    Array.prototype.forEach.call(pick.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === v); });
    $('v-feed').hidden = v !== 'feed'; $('v-news').hidden = v !== 'news';
  }
  if (pick) {
    show(view);
    pick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b) return;
      show(b.getAttribute('data-view'));
      history.replaceState({ view: view }, '', location.pathname + location.search + (view === 'news' ? '#news' : ''));
    });
  }

  var feedEl = $('feed'), cardsEl = $('news-cards');
  // 공식 글을 보러 다른 쪽에 갔다 돌아와도 펼친 만큼 그대로
  var feedN = function () { return (history.state && history.state.rows) || parseInt(feedEl.getAttribute('data-limit') || '10', 10); };
  if (feedEl || cardsEl) {
    load('data/feed.json').then(function (f) {
      var items = (f.items || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });  // 같은 날은 feed.json 순서(위가 먼저)
      if (feedEl) drawFeed(feedEl, feedRows(items), feedN());
      if (cardsEl) {
        cardsEl.innerHTML = items.map(function (i) {
          var b = BADGE[i.badge] || BADGE.warn;
          return '<li class="card"><span class="date">' + esc(i.date_label || dotDate(i.date)) + '</span><h3><a href="#a=' + akey(i) + '" data-akey="' + akey(i) + '">' + esc(i.title) + '</a></h3><p>' + esc(i.body) + '</p>' +
            '<div class="meta"><span class="badge ' + b[0] + '">' + b[1] + '</span><span class="src">출처: <a href="' + esc(i.url) + '" rel="noopener">' + esc(i.source) + '</a></span></div></li>';
        }).join('');
        // 46개를 다 펼치면 휴대폰 16화면이었다 → 8개만, 나머지는 단추로(2026-12-23). 읽기 창은 목록이 아니라 items에서 찾으니 숨긴 소식도 열린다
        var li = cardsEl.children, cm = $('cards-more'), shown = 8;
        var cut = function () {
          for (var q = 0; q < li.length; q++) li[q].hidden = !!cm && q >= shown;
          if (cm) { cm.hidden = li.length <= shown; cm.textContent = '더 보기 (' + (li.length - shown) + '건 더)'; }
        };
        if (cm) cm.onclick = function () { var first = li[shown]; shown += 8; cut(); var a = first && first.querySelector('a'); if (a) a.focus({ preventScroll: true }); };
        cut();
        articleReader(items);  // 목록을 다 그린 뒤에
      }
    }).catch(function () {
      // 기사(feed.json)를 못 받아도 공식 소식·혜택은 이미 이 화면에 있다 → 그것만으로 그린다
      if (feedEl) drawFeed(feedEl, feedRows([]), feedN());
      // 소식 화면은 '불러오는 중…'에 멈추지 않게 알린다(읽기 창도 기사 내용이 있어야 열린다 — 2026-12-16 Codex 검수)
      if (cardsEl) cardsEl.innerHTML = '<li class="card"><p>소식을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</p></li>';
    });
  }
})();

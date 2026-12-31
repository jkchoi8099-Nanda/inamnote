"""사이트에 나갈 자료(data/·html)를 브라우저 없이 빠르게 검사한다(2026-10-30, 사용자 승인).

왜: 10-13~23에 "확인했다"고 보고했는데 오류가 남은 일이 되풀이됐다 — 누르면 옆집 정보가 뜨는 핀, 동네 둘레에서 잘린 4101번 등
17개 노선, 같은 가게가 두 번 든 장소, 보고서에 빠진 수치. 사람(과 Claude)의 "봤다"를 믿지 않고 커밋할 때마다 기계가 센다.

검사(실패 = 1로 끝나 커밋을 막는다, 경고 = 찍기만):
  [1] 장소 중복 — 같은 id, 또는 같은 이름(build_places.py _norm 기준)이 100m 안에 둘 이상
  [2] 개수·사본 일치 — .js/.json 두 벌이 같은지, intro.js 노선 수 = bus.js 노선 수, 중계 허용 목록(relay/src/allow.js) = bus.js
      (지도 문·첫 화면 숫자는 화면이 places.js 한 배열에서 그때그때 세므로 따로 어긋날 색인이 없다)
  [3] 눌렀을 때 같은 항목 — 지도 핀·목록·메뉴는 장소 id로 찾고(map.html markers), 읽기 창은 원문 주소의 짧은 키(notices.html key)·
      혜택 id(#b=)로 찾는다. 키가 겹치면 다른 항목이 열린다. 좌표가 숫자이고 동네 둘레 안인지, 정류소 id가 정류소 표에 있는지
  [4] 버스 노선 끝점 — 정류소 수가 API 원본(data/raw/bus_cache, 있을 때만)과 같은지, 첫 정류소 = 기점, 회차 정류소 = 종점,
      경로 선이 한 줄이고 양 끝·회차·정류소가 선에서 떨어지지 않았는지(build_bus.py check()와 같은 60m 기준)
  [5] 화면 글에 undefined·NaN·null·None·[object Object] — html 본문 글·alt 등, 자료 파일의 글 값. JSON 숫자 자리 NaN(JSON.parse가 깨진다)

  [6] 그림과 글 — 공사 연표(data/plan.js)의 날짜마다 적어 둔 문구(say)가 공사 화면(works.html) 글에 그대로 있는지, 보상 그림 숫자가 바로 아래 글과
      같은지, 막차 자료(data/last.js)가 bus.json과 같은 날 것이고 있는 노선인지, 공유 그림(og-news.png)이 지금 연표로 찍은 것인지
  [7] 예상도 — 그림·드론 영상 파일이 다 있는지, 공사 화면과 같은 날짜·숫자를 말하는지
  [8] 대문 한마디 — data/hello.js가 글 원본(build_hello.py)과 같은지, 첫 화면에 이어져 있는지, 12월부터 다음 해 명절 글이 있는지

브라우저에서 JS가 그린 글(템플릿에 빈 값이 끼는 것)·핀 벌리기·휴대폰 터치는 여기서 못 본다 — 미리보기·휴대폰으로 본다.
작업 폴더 파일을 읽는다(커밋할 내용과 다르면 작업 폴더 기준).

쓰는 법(site/에서):
  python scripts/verify_site.py        실패가 있으면 1로 끝난다. 커밋 직전 훅(scripts/pre-commit)이 부른다
  python scripts/verify_site.py -v     통과한 항목의 숫자도 찍는다
"""
import json
import math
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
DATA = SITE / "data"
RELAY_ALLOW = SITE.parent / "relay" / "src" / "allow.js"  # 바깥 저장소(공개 저장소엔 없다 — 없으면 건너뜀)
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("DATA_GO_KR_KEY", "-")  # build_bus는 불러올 때 키를 읽는다. 여기선 API를 안 부르니 .env 없는 PC에서도 불러오게
import build_bus  # noqa: E402  (as_list·dist_to_line·CACHE를 같이 쓴다)

DUP_NEAR_M = 100  # 같은 이름이 이 안이면 중복으로 본다(build_places.py는 40m·같은 도로명에서 합친다 — 그보다 넓게 잡아 남은 것을 본다)
# 같은 이름·가까운 자리지만 사용자가 실제로 다른 곳이라고 확인한 쌍: {(id, id)} — 날짜·근거를 같이 적는다
DUP_OK = set()
AREA = (37.07, 37.24, 127.09, 127.28)  # 장소 좌표 둘레(near.js AREA와 같다 — 이동·남사보다 조금 넓게)
LINE_M = 60  # 정류소 ↔ 경로 선(build_bus.py check(), bus.html이 버스를 선 위에 놓는 기준)
END_M = 150  # 경로 선의 양 끝 ↔ 첫·마지막 정류소
BAD_WORD = re.compile(r"\b(undefined|NaN|null|None)\b|\[object Object\]")

fails, warns, infos = [], [], []
VERBOSE = "-v" in sys.argv


def fail(sec, msg):
    fails.append(f"[{sec}] {msg}")


def warn(sec, msg):
    warns.append(f"[{sec}] {msg}")


def ok(sec, msg):
    infos.append(f"[{sec}] {msg}")


def _no_nan(c):
    raise ValueError(f"JSON에 {c}")  # 파이썬 json은 NaN·Infinity를 받아 주지만 브라우저 JSON.parse는 깨진다


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"), parse_constant=_no_nan)


def load_js(path):
    """window.X = {...}; 꼴 자료 파일의 {...}"""
    s = path.read_text(encoding="utf-8")
    return json.loads(s[s.index("=") + 1:].strip().rstrip(";"), parse_constant=_no_nan)


def meters(a, b):
    return math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 88800)  # build_bus.py와 같은 근사(위도 37°)


def norm(name):
    return re.sub(r"\(주\)|주식회사|\W", "", name or "")  # build_places.py _norm과 같다(그 파일은 pyproj를 불러 느려서 옮겨 씀)


# ── [1] 장소 중복 ──
def check_places(P):
    ids = defaultdict(list)
    for p in P:
        ids[p["id"]].append(p["name"])
    for i, names in ids.items():
        if len(names) > 1:
            fail(1, f"같은 id {i} 가 {len(names)}곳: {', '.join(names)}")
    by = defaultdict(list)
    for p in P:
        n = norm(p["name"])
        if len(n) >= 2 and isinstance(p.get("lat"), (int, float)):
            by[n].append(p)
    pairs = []
    for group in by.values():
        for i, a in enumerate(group):
            for b in group[i + 1:]:
                d = meters((a["lat"], a["lng"]), (b["lat"], b["lng"]))
                if d <= DUP_NEAR_M and tuple(sorted((a["id"], b["id"]))) not in DUP_OK:
                    pairs.append((d, a, b))
    for d, a, b in sorted(pairs, key=lambda x: x[0]):
        where = lambda p: f"{p['id']}({p.get('kind', '')}, {p['addr'].replace('경기도 용인시 처인구 ', '')})"
        fail(1, f"같은 이름 {d:.0f}m: {a['name']} — {where(a)} / {where(b)}")
    if not pairs:
        ok(1, f"장소 {len(P)}곳, 중복 없음(같은 id·같은 이름 {DUP_NEAR_M}m 안)")


# ── [2] 개수·사본 일치 ──
def web_notices(d):
    """build_notices.py가 화면용 notices.js에서 빼는 칸(다음 실행용 eminwon_skip·kakao_at·글마다 parts)을 똑같이 뺀다.
    2026-11-04: 11-01 카카오 채널 추가 때 build_notices.py만 kakao_at을 빼게 바뀌어 이 검사가 멀쩡한 자료로 커밋을 막았다 — 빼는 칸을 바꾸면 양쪽 다"""
    return {**{k: v for k, v in d.items() if k not in ("eminwon_skip", "kakao_at")},
            "items": [{k: v for k, v in x.items() if k != "parts"} for x in d["items"]]}


def check_twins():
    for name, web in (("places", None), ("bus", None), ("notices", web_notices), ("benefits", None)):
        j, s = DATA / f"{name}.json", DATA / f"{name}.js"
        if j.exists() and s.exists():
            if (web or (lambda d: d))(load_json(j)) != load_js(s):
                fail(2, f"data/{name}.json과 {name}.js 내용이 다르다(한쪽만 고쳤거나 만들다 멈춤) — 화면은 .js, 다른 스크립트는 .json을 읽는다")
            else:
                ok(2, f"{name}.json = {name}.js")


def check_counts(bus):
    intro = load_js(DATA / "intro.js")
    if intro.get("routes") != len(bus["routes"]):
        fail(2, f"노선 수 intro.js routes={intro.get('routes')} ≠ bus.js {len(bus['routes'])}개 — python scripts/build_intro.py")
    else:
        ok(2, f"노선 수 intro.js {len(bus['routes'])} = bus.js")
    if RELAY_ALLOW.exists():
        s = RELAY_ALLOW.read_text(encoding="utf-8")
        got = {k: set(json.loads(m.group(1))) for k, m in ((k, re.search(rf"{k} = new Set\((\[.*?\])\)", s)) for k in ("ROUTES", "STATIONS")) if m}
        want = {"ROUTES": {str(r["id"]) for r in bus["routes"]}, "STATIONS": set(bus["stations"])}
        for k, w in want.items():
            g = got.get(k, set())
            if g != w:
                fail(2, f"중계 허용 목록 {k}: bus.js에만 {len(w - g)}개 · allow.js에만 {len(g - w)}개 — node relay/build_allow.mjs 후 배포")
            else:
                ok(2, f"중계 허용 목록 {k} {len(w)}개 = bus.js")


def check_extra(P):
    """places_extra.json의 손으로 넣은 칸(메뉴·영업시간·확인일)이 붙을 장소가 없으면 화면에 안 나온다(build_places.py는 다시 받을 때만 알린다)"""
    ids = {p["id"] for p in P}
    extra = load_json(DATA / "places_extra.json")
    orphan = [k for k, v in extra.items() if k not in ids and not v.get("gone")]
    back = [k for k, v in extra.items() if v.get("gone") and k in ids]
    if orphan:
        fail(2, f"places_extra.json 주인 없는 칸 {len(orphan)}개(메뉴·영업시간이 화면에 안 나옴): {', '.join(orphan[:5])}")
    if back:
        fail(2, f"없어졌다고(gone) 적은 곳이 지도에 남아 있다 {len(back)}곳: {', '.join(back[:5])}")
    if not orphan and not back:
        ok(2, f"places_extra.json {len(extra)}칸 모두 제자리")


# ── [3] 눌렀을 때 같은 항목 ──
def check_open(P):
    """병원·약국 시간(open.json)이 붙을 장소가 지도에 있는지. 장소 자료를 다시 받아 id가 바뀌면 시간이 조용히 사라진다(2026-12-25)"""
    ids, D = {p["id"] for p in P}, load_json(DATA / "open.json")
    for k, name in (("clinics", "병원"), ("pharmacies", "약국")):
        lost = [v["name"] for i, v in (D.get(k) or {}).items() if i not in ids]
        if not D.get(k) or lost:
            fail(2, f"open.json {name} {len(D.get(k) or {})}곳 중 지도에 없는 곳 {len(lost)}: {', '.join(lost[:5])} → scripts/update_open.py --force")
        else:
            ok(2, f"open.json {name} {len(D[k])}곳 모두 지도에 있음")


def check_living(P):
    """월세(rent.json) 모양과, 어린이집 아이 수(childcare.json)가 붙을 곳이 지도에 있는지(2026-12-25)"""
    R, C = load_json(DATA / "rent.json"), load_json(DATA / "childcare.json")
    bad = [a["id"] for a in R["areas"] if len(a["rooms"]) != 3 or any("rent" in s and not (0 < s["lo"] <= s["rent"] <= s["hi"] < 1000)
                                                                       or "je" in s and not (0 < s["jlo"] <= s["je"] <= s["jhi"] < 200000) for s in a["rooms"] + [l for x in a["apts"] for l in x["rows"]])]
    if len(R["areas"]) != 5 or bad:
        fail(2, f"rent.json 값이 이상함: {bad or len(R['areas'])}")
    else:
        ok(2, "rent.json 동네 다섯 곳 값 정상")
    have, got = {p["id"] for p in P if p.get("type") == "어린이집"}, set(C["of"])
    if have != got:  # 새로 생기거나 닫은 곳. 다른 일로 하는 커밋까지 막지는 않는다
        warn(2, f"어린이집 목록이 용인시 자료와 다름: 새로 {sorted(got - have)} 없어짐 {sorted(have - got)} → scripts/build_childcare.py --merge")


def check_pins(P):
    bad = [p for p in P if not (isinstance(p.get("lat"), (int, float)) and isinstance(p.get("lng"), (int, float))
                                and AREA[0] <= p["lat"] <= AREA[1] and AREA[2] <= p["lng"] <= AREA[3])]
    for p in bad[:10]:
        fail(3, f"좌표가 숫자가 아니거나 동네 둘레 밖: {p['name']} {p['id']} ({p.get('lat')}, {p.get('lng')})")
    empty = [p["id"] for p in P if not (p.get("name") or "").strip() or not isinstance(p.get("addr"), str)]
    if empty:
        fail(3, f"이름이 비었거나 주소가 글이 아닌 장소 {len(empty)}곳(핀 이름표·안내 창이 빈다): {', '.join(empty[:5])}")
    if not bad and not empty:
        ok(3, f"장소 {len(P)}곳 id 하나씩·좌표 동네 안·이름 있음(핀 = 안내 창 = 목록이 같은 id로 이어진다)")


def note_key(url):
    """notices.html key()와 같은 계산(djb2, 32비트) — 읽기 창 주소 #r=키"""
    h = 5381
    for c in url:  # JS for...of는 글자(코드 포인트)마다, charCodeAt(0)은 그 첫 UTF-16 단위 — BMP 밖 글자는 앞 단위만
        unit = ord(c) if ord(c) < 0x10000 else 0xD800 + ((ord(c) - 0x10000) >> 10)
        h = (h * 33 + unit) & 0xFFFFFFFF
    return h


def check_readers():
    N = load_json(DATA / "notices.json")["items"]
    urls = [x["url"] for x in N]
    keys = defaultdict(set)
    for u in urls:
        keys[note_key(u)].add(u)
    dupu = len(urls) - len(set(urls))
    clash = [v for v in keys.values() if len(v) > 1]
    if dupu:
        fail(3, f"공식 소식 같은 원문 주소 {dupu}건(목록에 두 번)")
    for v in clash:
        fail(3, f"읽기 창 키가 겹친다(다른 글이 열린다): {' / '.join(sorted(v))}")
    bodies = load_json(DATA / "notice_bodies.json")
    # LH 청약플러스는 화면을 스크립트로 그려 본문을 안 받는다(build_notices.py) — 그 밖에 본문이 없는 글은 다음 실행 때 다시 받는다
    nob = [x for x in N if x["url"] not in bodies and x["src"] != "LH 청약·임대"]
    if nob:
        warn(3, f"본문 없는 공식 소식 {len(nob)}건(읽기 창이 '원문에서 보기'만): " + ", ".join(x["title"][:20] for x in nob[:3]))
    if not dupu and not clash:
        ok(3, f"공식 소식 {len(N)}건 읽기 창 키 겹침 없음")

    B = load_json(DATA / "benefits.json")["items"]
    bid = [x["id"] for x in B]
    if len(bid) != len(set(bid)):
        fail(3, f"혜택 id 겹침 {len(bid) - len(set(bid))}건(#b= 읽기 창이 다른 혜택을 연다)")
    bb = load_json(DATA / "benefit_bodies.json")
    if set(bid) - set(bb):
        warn(3, f"전문 없는 혜택 {len(set(bid) - set(bb))}건")
    recent = load_js(DATA / "benefits_recent.js")
    lost = [x["id"] for k in ("items", "always") for x in recent.get(k, []) if x.get("id") and x["id"] not in set(bid)]
    if lost:
        fail(3, f"첫 화면 혜택(benefits_recent.js) {len(lost)}건이 혜택 목록에 없다(누르면 빈 읽기 창): {', '.join(lost[:5])}")
    if len(bid) == len(set(bid)) and not lost:
        ok(3, f"혜택 {len(bid)}건 id 하나씩, 첫 화면 혜택 모두 목록에 있음")


# ── [4] 버스 노선 끝점 ──
def far_stops(stops, pts):
    """선에서 LINE_M 넘게 떨어진 정류소(이름, m). 선 조각을 격자에 넣어 가까운 조각만 잰다(전부 재면 4초 — build_bus.py check())"""
    C = 0.002  # 격자 한 칸(약 200m)
    grid = defaultdict(list)
    pad = (LINE_M + 10) / 88800
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        for gy in range(int((min(a[0], b[0]) - pad) / C), int((max(a[0], b[0]) + pad) / C) + 1):
            for gx in range(int((min(a[1], b[1]) - pad) / C), int((max(a[1], b[1]) + pad) / C) + 1):
                grid[(gy, gx)].append(i)
    out = []
    for st in stops:
        cand = grid.get((int(st[0] / C), int(st[1] / C)), [])
        d = min((build_bus.dist_to_line(st, pts[i], pts[i + 1]) for i in cand), default=1e9)
        if d > LINE_M:
            if not cand:  # 근처 조각이 없으면 전부 재서 실제 거리를 찍는다
                d = min((build_bus.dist_to_line(st, pts[i], pts[i + 1]) for i in range(len(pts) - 1)), default=1e9)
            out.append((st[2], d))
    return out


def raw_count(rid):
    """API 원본(data/raw/bus_cache, git 밖) 노선 정류소 수 — build_bus.py api()의 캐시 이름 규칙"""
    import hashlib
    for q in ({"routeId": rid}, {"routeId": str(rid)}):
        tag = "busrouteservice_v2_getBusRouteStationListv2_" + hashlib.md5(json.dumps(q, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]
        f = build_bus.CACHE / f"{tag}.json"
        if f.exists():
            return len(build_bus.as_list(json.loads(f.read_text(encoding="utf-8")).get("busRouteStationList")))
    return None


def check_bus(bus):
    ST = bus["stations"]
    badst = [k for k, v in ST.items() if not (isinstance(v, list) and len(v) == 3 and all(isinstance(x, (int, float)) for x in v[:2]) and v[2])]
    if badst:
        fail(3, f"정류소 표에 좌표·이름이 빈 곳 {len(badst)}: {', '.join(badst[:5])}")
    nraw = 0
    for r in bus["routes"]:
        no, s = r["no"], r["stops"]
        missing = [i for i in s if str(i) not in ST]
        if missing:
            fail(3, f"{no}번: 정류소 표에 없는 정류소 {len(missing)}곳(정류소 창이 빈다)")
            continue
        if len(s) < 2:
            fail(4, f"{no}번: 정류소 {len(s)}곳")
            continue
        names = [ST[str(i)][2] for i in s]
        if r.get("stops_total") != len(s):
            fail(4, f"{no}번: 정류소 {len(s)}곳 ≠ stops_total {r.get('stops_total')}(만들 때 잘림)")
        n = raw_count(r["id"])
        if n is not None:
            nraw += 1
            if n != len(s):
                fail(4, f"{no}번: 정류소 {len(s)}곳 ≠ API 원본 {n}곳(잘렸거나 원본이 바뀜 — build_bus.py 다시)")
        if names[0] != r.get("from"):
            fail(4, f"{no}번: 첫 정류소 '{names[0]}' ≠ 기점 '{r.get('from')}'(앞이 잘림)")
        t = r.get("turn") or 0
        if not 1 <= t <= len(s) or names[t - 1] != r.get("to"):
            fail(4, f"{no}번: 회차 정류소({t}번째 '{names[t - 1] if 1 <= t <= len(s) else '없음'}') ≠ 종점 '{r.get('to')}'(뒤가 잘림)")
        if len(r["line"]) != 1:
            fail(4, f"{no}번: 경로 선이 {len(r['line'])}조각")
        pts = [p for seg in r["line"] for p in seg]
        if len(pts) < 2:
            fail(4, f"{no}번: 경로 선 없음")
            continue
        first, last = ST[str(s[0])], ST[str(s[-1])]
        d0, d1 = meters(pts[0], first), meters(pts[-1], last)
        if d0 > END_M or d1 > END_M:
            fail(4, f"{no}번: 경로 선 끝이 첫·마지막 정류소에서 {d0:.0f}m·{d1:.0f}m(선이 잘림)")
        far = far_stops([ST[str(i)] for i in s if "(경유)" not in ST[str(i)][2]], pts)
        if far:
            fail(4, f"{no}번: 선에서 {LINE_M}m 넘게 떨어진 정류소 {len(far)}곳 — " + ", ".join(f"{a} {d:.0f}m" for a, d in far[:4]))
    if not [f for f in fails if f.startswith("[4]")]:
        ok(4, f"노선 {len(bus['routes'])}개 기점·종점·선 끝·정류소 모두 맞음(API 원본 정류소 수 대조 {nraw}개"
              + ("" if nraw else " — data/raw/bus_cache 없음, 대조 못 함") + ")")


# ── [5] 화면 글에 undefined·NaN·null ──
def check_graphics(bus):
    """그림만 고치고 글을 안 고치면(또는 반대) 한 화면에 다른 날짜가 뜬다(2026-12-23)."""
    # 2026-12-31 소식 화면을 나눴다: 공사 글은 works.html, 보상 그림(#comp)은 land.html
    plan, html, land = load_js(DATA / "plan.js"), (SITE / "works.html").read_text(encoding="utf-8"), (SITE / "land.html").read_text(encoding="utf-8")
    flat = lambda h: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h))
    text = flat(html)
    for r in plan["rows"]:
        for s in r["say"]:
            if s not in text:
                fail(6, f"공사 연표 '{r['name']}': 공사 화면(works.html) 글에 '{s}'가 없다 — 글이 바뀌었으면 data/plan.js도 고치고 python scripts/build_og.py")
        for m in r.get("marks", []):  # 적힌 날짜와 점의 자리가 같은 해·달인지('2028 말'은 그 해 안)
            y, _, mo = m["when"].split(" ")[0].partition(".")
            want = int(y) + ((int(mo) - .5) / 12 if mo else .5)
            if abs(m["at"] - want) > (.1 if mo else .5) or not any(y in s for s in r["say"]):
                fail(6, f"공사 연표 '{r['name']}': '{m['when']}'와 점 자리 {m['at']}·근거 문구의 해가 다르다")
    # 소식 초안 도구(바깥 저장소 scripts/news_drafts.py clock_lines)가 사업 글을 이 모양으로 읽는다. 12-23에 자리가 바뀐 뒤 조용히 빈 목록이 되어 있었다
    jobs = re.search(r'id="jobs".*?</section>', html, re.S)
    got = [d for d in re.findall(r"<details>(.*?)</details>", jobs.group(0) if jobs else "", re.S) if "<h3>" in d and '<p class="now-t">' in d]
    if len(got) < 5:
        fail(6, f"공사 화면(works.html #jobs)에서 사업 글을 {len(got)}개만 찾음(5개여야 함) — 모양을 바꿨으면 scripts/news_drafts.py clock_lines()도 고친다")
    m = re.search(r'id="comp".*?</div></div></div>\s*</div>(.*?)<p class="src">(.*?)</p>', land, re.S)
    nums = re.findall(r'style="flex:(\d+)">(\d+)%', m.group(0)) if m else []
    if len(nums) != 2 or any(a != b or f"{b}%" not in flat(m.group(1)) for a, b in nums):
        fail(6, f"보상 그림 숫자 {nums}가 바로 아래 글과 다르다(land.html #comp)")
    last, nos = load_js(DATA / "last.js"), {r["no"].split("(")[0] for r in bus["routes"]}
    if last["updated_at"] != bus["updated_at"][:10]:
        fail(6, f"막차 자료 {last['updated_at']} ≠ 노선 자료 {bus['updated_at'][:10]} — python scripts/build_last.py")
    odd = {x[1] for d in ("wd", "we") for rows in last[d].values() for x in rows} - nos
    if odd or not all(last["wd"].values()):
        fail(6, f"막차 자료에 없는 노선 {sorted(odd)} 또는 빈 동네")
    key = SITE / "scripts" / "og_news.key"
    if not key.exists() or key.read_text(encoding="utf-8").strip() != og_key(plan):
        fail(6, "공유 그림 og-news.png가 지금 연표와 다르다 — python scripts/build_og.py")
    ok(6, f"공사 연표 {len(plan['rows'])}줄 · 막차 {sum(len(v) for v in last['wd'].values())}곳 · 보상 {nums}")


# 예상도 쪽(future.html·future.js)과 공사 화면(works.html)이 같이 쓰는 날짜·숫자. 소식에서 바뀌면 여기 걸린다 → 예상도 글과 이 목록을 같이 고친다
FUTURE_SAY = ["2029년 10월", "2040년", "2033년 말", "2027년 12월", "1,800일", "12.53km", "8,911억 원", "3.4km", "2028년 말", "45.3km", "추가 검토 사업", "777만㎡", "2027년 상반기"]


def check_future():
    """예상도(2026-12-24): 그림 파일이 다 있는지, 공사 화면과 다른 날짜를 말하지 않는지"""
    flat = lambda h: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h))
    news = flat((SITE / "works.html").read_text(encoding="utf-8"))
    fut = flat((SITE / "future.html").read_text(encoding="utf-8")) + (SITE / "future.js").read_text(encoding="utf-8")
    for s in FUTURE_SAY:
        for name, t in (("공사 화면(works.html)", news), ("예상도 쪽", fut)):
            if s not in t:
                fail(7, f"{name}에 '{s}'가 없다 — 날짜가 바뀌었으면 future.html·future.js(PINS·YEARS)와 이 검사의 FUTURE_SAY를 같이 고친다")
    d = load_js(DATA / "future.js")
    gone = [f"{n}-{z}" for n in d["shots"] for z in "sl" if not (SITE / "img" / "future" / f"{n}-{z}.webp").exists()]
    if gone or not d["shots"]:
        fail(7, f"예상도 그림 파일 없음 {gone[:5]}")
    for z in ("wide", "tall"):   # 드론 영상(2026-12-24): 파일이 있고, 화면에 적힌 크기(MB)와 맞는지
        mp4 = SITE / "img" / "future" / f"drone-{z}.mp4"
        if not mp4.exists() or not mp4.with_suffix(".webp").exists() or round(mp4.stat().st_size / 1e6) != d["film"][z]:
            fail(7, f"드론 영상 {mp4.name}이 없거나 data/future.js에 적힌 크기와 다르다 — 예상도/scripts/export.py를 다시 돌린다")
    ok(7, f"예상도 그림 {len(d['shots'])}장 · 드론 영상 2개 · 같이 쓰는 숫자 {len(FUTURE_SAY)}개")


def check_hello():
    """대문 한마디(2026-12-31): 화면이 읽는 자료가 글 원본과 같은지, 대문에 이어져 있는지, 명절·절기 글이 없는 해가 다가오는지"""
    import build_hello as h
    base, on = h.build()  # 빠진 날·20자 넘는 글·한 해에 두 번 나오는 글이 있으면 여기서 멈춘다
    if load_js(DATA / "hello.js") != {"base": base, "on": on}:
        fail(8, "data/hello.js가 글 원본과 다르다 — 글은 scripts/build_hello.py에서 고치고 python scripts/build_hello.py")
    if not re.search(r'<script src="data/hello\.js[^>]*></script>\s*<h1 id="hello">', (SITE / "index.html").read_text(encoding="utf-8")):
        fail(8, "첫 화면(index.html) 제목 글에 data/hello.js가 이어져 있지 않다 — 날마다 바뀌지 않는다")
    now = datetime.now(timezone(timedelta(hours=9)))
    y = now.year + (now.month == 12)  # 12월부터 다음 해를 본다
    if y not in h.DAYS:
        warn(8, f"{y}년 명절·절기 글이 없다(날마다 바뀌는 글은 그대로 나온다) — python scripts/build_hello.py --fetch {y}")
    ok(8, f"대문 한마디 해마다 {len(base)}줄 · 그날만 {len(on)}줄({min(h.DAYS)}~{max(h.DAYS)}년)")


def og_key(plan):
    """공유 그림에 나오는 값만 모은 지문(build_og.py가 찍을 때 scripts/og_news.key에 적는다)"""
    return json.dumps([[r["name"], r.get("from"), r.get("none")] + [[m["at"], m["what"], m["when"]] for m in r.get("marks", [])] for r in plan["rows"]], ensure_ascii=False)


def strings(v, path=""):
    if isinstance(v, str):
        yield path, v
    elif isinstance(v, dict):
        for k, x in v.items():
            yield from strings(x, f"{path}.{k}")
    elif isinstance(v, list):
        for i, x in enumerate(v):
            yield from strings(x, f"{path}[{i}]")


JS_STR = re.compile(r'"((?:[^"\\\n]|\\.)*)"|\'((?:[^\'\\\n]|\\.)*)\'|`((?:[^`\\]|\\.)*)`')


def check_words():
    hits = []
    for f in sorted(DATA.glob("*.json")) + sorted(DATA.glob("*.js")):
        try:
            d = load_json(f) if f.suffix == ".json" else load_js(f)
            found = [(p, s) for p, s in strings(d) if BAD_WORD.search(s)]
        except ValueError as e:
            if "JSON에" in str(e):
                fail(5, f"data/{f.name}: {e} — 브라우저 JSON.parse가 깨진다")
                continue
            # 손으로 쓴 JS(tips.js 등): 따옴표 글만 본다(주석 제외)
            src = re.sub(r"/\*.*?\*/|^\s*//.*$", "", f.read_text(encoding="utf-8"), flags=re.S | re.M)
            found = [("", m.group(0)) for m in JS_STR.finditer(src) if BAD_WORD.search(m.group(0))]
        hits += [f"data/{f.name}{p}: {s[:60]!r}" for p, s in found]
    for f in sorted(SITE.glob("*.html")):
        s = f.read_text(encoding="utf-8")
        s = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->", "", s, flags=re.S | re.I)
        for m in re.finditer(r'>([^<]+)<|\b(?:alt|title|aria-label|placeholder|content)="([^"]*)"', s):
            t = m.group(1) or m.group(2) or ""
            if BAD_WORD.search(t):
                hits.append(f"{f.name}: {t.strip()[:60]!r}")
    for h in hits:
        fail(5, f"화면에 나갈 글에 빈 값 낱말: {h}")
    if not hits:
        ok(5, "자료 파일 글 값·html 본문에 undefined·NaN·null·None 없음")


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    places = load_js(DATA / "places.js")["places"]  # 화면(map.html·첫 화면)이 읽는 쪽
    bus = load_js(DATA / "bus.js")
    for fn, args in ((check_places, (places,)), (check_twins, ()), (check_counts, (bus,)), (check_extra, (places,)), (check_open, (places,)), (check_living, (places,)),
                     (check_pins, (places,)), (check_readers, ()), (check_bus, (bus,)), (check_graphics, (bus,)), (check_future, ()), (check_hello, ()), (check_words, ())):
        try:
            fn(*args)
        except Exception as e:  # 자료 모양이 바뀌어 검사 자체가 깨지면 그것도 실패로 — 조용히 넘어가지 않는다
            fail("!", f"{fn.__name__} 검사가 멈춤: {e!r}"[:200])
    for line in (infos if VERBOSE else []) + [f"경고 {w}" for w in warns] + [f"실패 {f}" for f in fails]:
        print(line)
    print(f"verify_site: 실패 {len(fails)} · 경고 {len(warns)}" + (" — 커밋을 막는다. 자료를 고치거나, 실제로 다른 곳이면 DUP_OK에 근거와 같이" if fails else " — 통과"))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())

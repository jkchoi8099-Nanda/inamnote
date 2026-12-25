"""월세 실거래(data/rent.json)와 어린이집 다니는 아이 수(data/childcare.json). 2026-12-25, 표준 라이브러리만.

today.yml이 30분마다 부르지만 마지막으로 받은 지 FRESH_HOURS가 안 지났으면 아무것도 하지 않는다(하루 한 번쯤, 월세는 52번 조회).

출처: 국토교통부 단독/다가구·연립다세대·오피스텔·아파트 전월세 실거래가(공공데이터포털 15126472~15126475),
     용인시 어린이집 현황(15097863). 모두 이용허락범위 제한 없음, 2026-12-25 사용자 활용신청.

월세를 셈하는 규칙(결정 로그 2026-12-25):
  - '갱신'은 빼고 새 계약만. 살던 사람 값이라 지금 구하는 값보다 낮다.
  - 보증금이 큰 계약(원룸·빌라 2천만, 아파트 5천만 원 초과)은 월세가 작아 보여 뺀다.
    2026-11 천리 한 빌라 단지 42건이 보증금 6천만 원대에 월 13~16만 원이라, 섞으면 오피스텔 가운데 값이 14만 원이 됐다.
  - 가운데 값(중앙값)과 가운데 절반의 폭(25~75%). 평균은 큰 집 한두 채에 끌려간다(묵리 450만 원).
  - 한 건물을 한꺼번에 빌린 계약(같은 리·종류·넓이·조건이 2주 안에 3건 넘게)은 한 건으로 센다(회사 숙소로 보임).
    2026-11-16·17 묵리 24㎡ 5건이 모두 500에 110이라 그 묶음이 동네 값이 됐다.
  - 3건 미만(마을을 여럿 묶은 '그 밖의 …'는 5건 미만)은 값을 내지 않는다(재식별, 04_레드팀 M8). 낱낱의 계약은 최근 여섯 달 새 계약이 DEALS_MIN건 넘는 동네만,
    달·종류·넓이·층까지만 싣는다. 건물 이름·지번·날짜는 담지 않는다. 아파트는 단지 이름까지.
  - 전세는 월세와 따로 센다(새 계약만, 한꺼번에 맺은 같은 계약은 한 건). 아파트는 최근 여섯 달, 원룸·빌라·주택은 여섯 달에
    천리 12건·송전 4건뿐이라 최근 1년(2026-12-25). 보증금이 곧 값이라 보증금 한도로 거르지 않는다.
  - 넓이: 단독·다가구는 계약 넓이, 나머지는 전용 넓이. 방 개수는 자료에 없다.
"""
import json
import os
import re
import sys
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from statistics import median, quantiles

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from update_today import KEY_ERR, KEY_FAIL, ROOT, get, now_kst  # noqa: E402

DATA = os.environ.get("LIVING_OUT") or os.path.join(ROOT, "data")
FRESH_HOURS, STALE_DAYS, LIMIT = 20, 7, 150  # LIMIT(초): 저쪽이 멈췄을 때 today.yml(15분)을 붙잡아 날씨까지 못 올리는 일을 막는다
SGG = "41461"  # 용인시 처인구
KINDS = {"주택": "SHRent", "빌라": "RHRent", "오피스텔": "OffiRent", "아파트": "AptRent"}
AREAS = [("천리", "이동읍", ["천리"]), ("송전", "이동읍", ["송전리"]), ("한숲시티", "남사읍", ["완장리", "아곡리"]),
         ("그 밖의 이동읍", "이동읍", None), ("그 밖의 남사읍", "남사읍", None)]
SIZES = [(0, 30), (30, 50), (50, 9999)]
MIN, MIN_REST, DEALS_MIN, DEALS = 3, 5, 30, 12
CAP = {"room": 2000, "apt": 5000}


def num(s):
    return float((s or "").replace(",", "") or 0)


def parse(text, what):
    m = KEY_ERR.search(text)
    if m:
        raise RuntimeError("키 오류: " + m.group(0))
    try:
        return ET.fromstring(text)
    except ET.ParseError as e:
        raise ValueError("%s XML 아님 — %s" % (what, e)) from None


def contracts(key, now):
    """오늘에서 1년 전 달까지 13달 × 4종류. 하나라도 못 받으면 통째로 실패(일부만으로 셈하면 값이 조용히 틀어진다)."""
    months, d = [], now.replace(day=1)
    for _ in range(13):
        months.append(d.strftime("%Y%m"))
        d = (d - timedelta(days=1)).replace(day=1)

    stop = time.monotonic() + LIMIT

    def one(job):
        nonlocal stop
        try:
            return fetch(job)
        except Exception:
            stop = 0  # 하나라도 못 받으면 어차피 못 쓴다 → 남은 요청을 기다리지 않는다
            raise

    def fetch(job):
        kind, ym = job
        op, out, page = "RTMSDataSvc" + KINDS[kind], [], 1
        while True:
            if time.monotonic() > stop:
                raise RuntimeError("월세를 %d초 안에 다 못 받음" % LIMIT)
            root = parse(get(f"https://apis.data.go.kr/1613000/{op}/get{op}", {"LAWD_CD": SGG, "DEAL_YMD": ym, "numOfRows": 1000, "pageNo": page}, key, timeout=20, drops=4, until=stop), kind + ym)
            total = root.findtext(".//totalCount")
            if total is None:
                raise RuntimeError(f"{kind} {ym} 응답이 이상함: {root.findtext('.//resultMsg')}")
            out += [{c.tag: (c.text or "").strip() for c in i} for i in root.iter("item")]
            if page * 1000 >= int(total):
                return [{**x, "kind": kind} for x in out]
            page += 1
    with ThreadPoolExecutor(4) as pool:
        return [r for part in pool.map(one, [(k, m) for k in KINDS for m in months]) for r in part]


def tidy(rows):
    out = []
    for r in rows:
        m = re.match(r"(이동읍|남사읍) (\S+)", r.get("umdNm", ""))
        if not m:
            continue
        out.append({"kind": r["kind"], "eup": m[1], "ri": m[2], "day": "%s-%02d-%02d" % (r["dealYear"], int(r["dealMonth"]), int(r["dealDay"])),
                    "dep": num(r.get("deposit")), "rent": num(r.get("monthlyRent")), "size": num(r.get("excluUseAr") or r.get("totalFloorAr")),
                    "floor": r.get("floor", ""), "renew": r.get("contractType") == "갱신", "name": r.get("aptNm", "")})
    return out


def quart(v):
    """25%·50%·75% 자리. 자리가 두 값 사이면 그 사이를 나눈 값. 전에는 가까운 값을 골라 3건이면 최솟값·최댓값이
    '절반은 …'으로 나갔다(2026-12-26 Codex 검수)."""
    return tuple(round(x) for x in quantiles(v, n=4, method="inclusive"))


def once(rows):
    """한꺼번에 맺은 같은 조건의 계약은 하나만 남긴다."""
    same = {}
    for r in rows:
        same.setdefault((r["ri"], r["kind"], round(r["size"]), r["dep"], r["rent"]), []).append(r)
    drop = set()
    for g in same.values():
        g.sort(key=lambda r: r["day"])
        i = 0
        while i < len(g):
            end = (datetime.fromisoformat(g[i]["day"]) + timedelta(days=14)).strftime("%Y-%m-%d")
            j = i + 1
            while j < len(g) and g[j]["day"] <= end:
                j += 1
            if j - i >= 3:
                drop |= {id(r) for r in g[i + 1:j]}
            i = j
    return [r for r in rows if id(r) not in drop]


def stat(rows, least=MIN):
    if len(rows) < least:
        return {"n": len(rows)}
    lo, mid, hi = quart([r["rent"] for r in rows])
    return {"n": len(rows), "rent": mid, "lo": lo, "hi": hi, "dep": round(median(r["dep"] for r in rows))}


def jeonse(rows, least=MIN):
    if len(rows) < least:
        return {}
    lo, mid, hi = quart([r["dep"] for r in rows])
    return {"je": mid, "jlo": lo, "jhi": hi, "jn": len(rows)}


def summary(rows, now):
    day = lambda n: (now - timedelta(days=n)).strftime("%Y-%m-%d")
    half, year = day(183), day(366)
    named = {ri for _, _, ris in AREAS if ris for ri in ris}
    out = []
    for label, eup, ris in AREAS:
        here = [r for r in rows if r["eup"] == eup and (r["ri"] in ris if ris else r["ri"] not in named) and r["day"] >= year and not r["renew"]]
        room = [r for r in here if r["kind"] != "아파트" and r["rent"]]
        ok, least = once([r for r in room if r["dep"] <= CAP["room"]]), MIN if ris else MIN_REST
        full = once([r for r in here if r["kind"] != "아파트" and not r["rent"]])  # 전세, 1년
        a = {"id": label, "rooms": [], "apts": [], "deals": [], "skip": len([r for r in room if r["dep"] > CAP["room"] and r["day"] >= half])}
        for lo, hi in SIZES:
            band = [r for r in ok if lo <= r["size"] < hi]
            s, was = stat([r for r in band if r["day"] >= half], least), stat([r for r in band if r["day"] < half])
            if s["n"] >= 8 and was["n"] >= 8:  # 앞 여섯 달과 견주는 말은 둘 다 넉넉할 때만
                s["was"] = was["rent"]
            a["rooms"].append({**s, **jeonse([r for r in full if lo <= r["size"] < hi], least)})
        recent = sorted((r for r in ok if r["day"] >= half), key=lambda r: r["day"], reverse=True)
        if len(recent) >= DEALS_MIN:
            a["deals"] = [[r["day"][:7], r["kind"], round(r["size"]), r["floor"], round(r["dep"]), round(r["rent"])] for r in recent[:DEALS]]
        apt = {}
        for r in here:
            if r["kind"] == "아파트" and r["day"] >= half:
                apt.setdefault("e편한세상 용인 한숲시티" if "한숲시티" in r["name"] else r["name"], []).append(r)
        for name, L in apt.items():
            bands = []  # 전용 넓이가 2㎡ 안쪽으로 붙은 것끼리 한 줄(59.8·60.4 → 60)
            for r in sorted(L, key=lambda r: r["size"]):
                if bands and r["size"] - bands[-1][-1]["size"] < 2:
                    bands[-1].append(r)
                else:
                    bands.append([r])
            lines = []
            for b in bands:
                s, je = stat([r for r in b if r["rent"] and r["dep"] <= CAP["apt"]]), jeonse([r for r in b if not r["rent"]])
                if "rent" in s or je:
                    lines.append({"size": round(median(r["size"] for r in b)), **s, **je})
            if lines:
                a["apts"].append({"name": name, "rows": lines})
        a["apts"].sort(key=lambda x: -sum(l["n"] + l.get("jn", 0) for l in x["rows"]))
        out.append(a)
    return {"from": half, "areas": out}


def rent(key, now, _prev):
    rows = tidy(contracts(key, now))
    if len(rows) < 300:  # 1년에 2천 건쯤이다. 확 줄면 자료 쪽 고장으로 본다
        raise RuntimeError("이동·남사 계약이 %d건뿐" % len(rows))
    return summary(rows, now)


def cc_id(r):
    return "CC-" + re.sub(r"\W", "", r["inst_nm"])


def childcare_rows(key):
    text = get("https://apis.data.go.kr/4050000/nrsry/getNrsry", {"pageNo": 1, "numOfRows": 3000, "type": "json"}, key, timeout=25)
    m = KEY_ERR.search(text)
    if m:
        raise RuntimeError("키 오류: " + m.group(0))
    got = json.loads(text)
    if int(got["totalCount"]) > len(got["items"]):
        raise RuntimeError("어린이집을 다 못 받음")
    out = [r for r in got["items"] if re.fullmatch("(이동|남사)[읍면]", r.get("dong_nm") or "")]
    if len(out) < 25:
        raise RuntimeError("이동·남사 어린이집이 %d곳뿐" % len(out))
    return out


def childcare(key, _now, _prev):
    got = {cc_id(r): [int(r["cpcty"]), int(r["prsnt_noppl"])] for r in childcare_rows(key)}
    with open(os.path.join(ROOT, "data", "places.json"), encoding="utf-8") as f:
        have = {p["id"] for p in json.load(f)["places"] if p.get("type") == "어린이집"}
    if have ^ set(got):
        print("어린이집 목록이 달라짐 → build_childcare.py --merge. 새로", sorted(set(got) - have), "없어짐", sorted(have - set(got)), file=sys.stderr)
    return {"of": got}


def main():
    key = os.environ.get("DATA_GO_KR_KEY", "").strip()
    if not key:
        print("DATA_GO_KR_KEY 없음", file=sys.stderr)
        return 1
    now, code = now_kst(), 0
    for name, fn in (("rent", rent), ("childcare", childcare)):
        path = os.path.join(DATA, name + ".json")
        try:
            prev = json.load(open(path, encoding="utf-8"))
        except (OSError, ValueError):
            prev = {}
        age = now - datetime.fromisoformat(prev["at"]) if prev.get("at") else timedelta(days=999)
        if age < timedelta(hours=FRESH_HOURS) and "--force" not in sys.argv:
            continue
        try:
            out = {"at": now.isoformat(timespec="minutes"), **fn(key, now, prev)}
        except Exception as e:  # 다음 실행(30분 뒤)이 다시 받는다. 화면은 지난 값을 쓴다
            print("실패:", name, str(e)[:200], file=sys.stderr)
            # 키가 막혔거나 며칠째 못 받았을 때만, 그것도 하루 한 번만 실패로 끝낸다(메일)
            today = now.strftime("%Y-%m-%d")
            if not (KEY_FAIL.search(str(e)) or age > timedelta(days=STALE_DAYS)) or prev.get("warned") == today:
                continue
            out, code = {**prev, "warned": today}, 1
        with open(path, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        print(name, "받음" if not code else "못 받음(지난 값 유지)")
    return code


if __name__ == "__main__":
    sys.exit(main())

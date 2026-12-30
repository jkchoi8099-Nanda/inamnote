"""'지금 여는 병원·약국' 자료 data/open.json (2026-12-25, 표준 라이브러리만).

today.yml이 30분마다 부르지만 마지막으로 받은 지 FRESH_HOURS가 안 지났으면 아무것도 하지 않는다(하루 한 번쯤 받는다).
열었는지 닫았는지는 화면(open-hours.js)이 그때그때 시각으로 계산한다. 여기서는 등록된 시간만 모은다.

출처(국립중앙의료원, 공공데이터포털):
  - 전국 병·의원 찾기 서비스(15000736, 2026-12-25 사용자 활용신청): 이동·남사 의원의 진료시간, 가까운 응급실, 달빛어린이병원
  - 전국 약국 정보 조회 서비스: 약국 영업시간(2026-12-24까지는 update_today.py가 받아 today.json에 뒀지만 보여 주는 곳이 없었다)
  - 한국천문연구원 특일 정보: 이번 달·다음 달 공휴일(1월 1일 앞날에도 '내일 쉬는 날'을 알게 두 달)

알아 둘 것:
  - 시군구를 "용인시 처인구"로 물으면 0건이다. "용인시"로 물어 주소로 거른다(약국과 같은 버릇).
  - 옛 주소 '이동면·남사면'으로 남은 곳이 많다(의원 33곳 중 10곳). 읍·면을 같이 본다.
  - 좌표가 엉뚱한 곳이 있어(한숲밝은아이 → 안산 쪽) 쓰지 않는다. 자리는 우리 장소 자료(places.json)와 짝지어 쓴다.
  - 짝은 전화번호 → 이름 순. 못 지은 곳은 로그에 남기고 화면에는 안 올린다(새로 연 곳이면 build_places.py를 다시 돌린다).
  - 하나가 실패하면 그 칸만 지난 값을 쓴다. 실패 메일은 STALE_DAYS 넘게 못 받았거나 키가 막혔을 때만.
"""
import json
import math
import os
import re
import sys
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from update_today import KEY_ERR, KEY_FAIL, ROOT, items_json, now_kst  # noqa: E402
from update_today import get as get_once  # noqa: E402

OUT = os.environ.get("OPEN_OUT") or os.path.join(ROOT, "data", "open.json")
PLACES = os.path.join(ROOT, "data", "places.json")
FRESH_HOURS, STALE_DAYS = 20, 4
LIMIT = 100  # 초. 저쪽이 아예 답하지 않으면 요청 하나가 2분씩 걸려, 작업이 통째로 잘리고 날씨까지 못 올렸다(2026-12-26)
STOP = time.monotonic() + LIMIT


def get(*a, **k):
    if time.monotonic() > STOP:
        raise TimeoutError("%d초 안에 다 못 받음 — 다음 실행이 이어 받는다" % LIMIT)
    return get_once(*a, until=STOP, **k)


HOSP = "https://apis.data.go.kr/B552657/HsptlAsembySearchService/"
PHARM = "https://apis.data.go.kr/B552657/ErmctInsttInfoInqireService/getParmacyListInfoInqire"
AREA = re.compile(r"처인구 (이동|남사)[읍면]")
CITIES = ["용인시", "화성시", "오산시", "평택시", "안성시"]  # 응급실·달빛어린이병원을 찾을 둘레
CENTER = (37.149, 127.187)  # 송전과 한숲시티 가운데쯤. 거리는 이 자리에서 잰 직선 거리(화면에는 어림으로 적는다)
FAR_KM = 16


def rows(op, key, **q):
    text = get(op if op.startswith("http") else HOSP + op, {"Q0": "경기도", "pageNo": 1, "numOfRows": 3000, **q}, key, timeout=60)
    m = KEY_ERR.search(text)
    if m:
        raise RuntimeError("키 오류: " + m.group(0))
    try:
        root = ET.fromstring(text)
    except ET.ParseError as e:
        raise ValueError("XML 아님 — %s" % e) from None
    return [{c.tag: (c.text or "").strip() for c in i} for i in root.iter("item")]


def hours_of(g):
    """요일별 시간 {"1": ["0900","1800"], …}. 1=월 … 7=일, 8=공휴일. 시작·끝이 같거나 숫자가 아니면 버린다."""
    out = {}
    for d in range(1, 9):
        s, c = g.get("dutyTime%ds" % d, ""), g.get("dutyTime%dc" % d, "")
        if re.fullmatch(r"\d{4}", s) and re.fullmatch(r"\d{4}", c) and s != c:
            out[str(d)] = [s, c]
    return out


# 원자료에 대표전화만 있는 응급실의 직통 번호(병원 누리집에서 확인). 지금 자료의 이름과 같아야 붙는다
ER_TEL = {"메디필드한강병원": "031-332-1119"}  # hanganghospital.com/sub/information/emergency.php, 2026-12-25


def tidy_tel(t):
    n = re.sub(r"\D", "", t or "")
    if not n or re.search(r"0{6,}$", n):  # 이동하나로약국이 031-000-0000으로 온다
        return ""
    # 1551-0077에 지역번호를 붙여 031-1551-0077로 준다(걸리지 않는 번호, 2026-12-25).
    # 지역번호는 통째로만 뗀다: '03'만 떼면 031-613-8852가 1613-8852로 바뀐다(2026-12-30에 고침)
    n = re.sub(r"^0(?:2|[3-6][1-5])(?=1[5-9]\d{6}$)", "", n)
    if n.startswith("1") and len(n) == 8:
        return n[:4] + "-" + n[4:]
    m = re.fullmatch(r"(02|0\d{2})(\d{3,4})(\d{4})", n)
    return "-".join(m.groups()) if m else t


def matcher(places):
    digits = lambda s: re.sub(r"\D", "", s or "")
    norm = lambda s: re.sub(r"(이동|남사)읍", r"\1", re.sub(r"\W", "", s or ""))  # '이동읍보건지소' = '이동보건지소'
    tel = {digits(p["tel"]): p["id"] for p in places if p.get("tel")}
    name = {norm(p["name"]): p["id"] for p in places}
    return lambda g: tel.get(digits(g.get("dutyTel1"))) or name.get(norm(g.get("dutyName")))


def local(got, find, label):
    out, miss = {}, []
    for g in got:
        if not AREA.search(g.get("dutyAddr", "")):
            continue
        hours = hours_of(g)
        pid = find(g)
        if not pid or not hours:
            miss.append(g.get("dutyName"))
            continue
        note = re.sub(r"\s+", " ", g.get("dutyEtc", "")).strip()
        out[pid] = {"name": g.get("dutyName"), "hours": hours, **({"note": note[:120]} if note else {})}
    if miss:
        print(f"{label}: 짝을 못 지었거나 시간이 없는 곳 {len(miss)} — {', '.join(map(str, miss))}", file=sys.stderr)
    if not out:
        raise RuntimeError(f"{label} 0곳 — 응답은 왔지만 이동·남사 곳이 없다")
    return out


def km(g):
    try:
        return math.hypot((float(g["wgs84Lat"]) - CENTER[0]) * 111, (float(g["wgs84Lon"]) - CENTER[1]) * 88.8)
    except (KeyError, ValueError):
        return 999


def near(got):
    seen, out = set(), []
    for g in sorted(got, key=km):
        if km(g) > FAR_KM or g.get("hpid") in seen:
            continue
        seen.add(g.get("hpid"))
        city = re.search(r"경기도 (\S+시)(?: (\S+구))?", g.get("dutyAddr", ""))
        out.append({"name": re.sub(r"^\([가-힣]\)\S+재단", "", g["dutyName"]), "town": " ".join(filter(None, city.groups())) if city else "",
                    "addr": re.sub(r"\s*\(.*\)$", "", g.get("dutyAddr", "")).replace("경기도 ", ""), "km": round(km(g), 1),
                    "_g": g})
    return out


def kids(key):
    """달빛어린이병원: 평일 밤과 토·일·공휴일에 아이를 봐 주는 곳. 평일 칸은 밤 진료 시간(18~23시)만 온다."""
    got = [g for c in CITIES for g in rows("getBabyListInfoInqire", key, Q1=c)]
    out = [{**{k: v for k, v in x.items() if k != "_g"}, "tel": tidy_tel(x["_g"].get("dutyTel1")), "hours": hours_of(x["_g"])} for x in near(got)]
    if not out:
        raise RuntimeError("달빛어린이병원 0곳")
    return out


def er(key):
    """응급실: 병·의원 목록에서 응급의료기관으로 지정된 곳(dutyEmclsName이 '…응급의료센터/기관')만. 응급실은 24시간이라 시간은 안 적는다."""
    got = [g for c in CITIES for kind in "AB" for g in rows("getHsptlMdcncListInfoInqire", key, Q1=c, QZ=kind)]
    got = [g for g in got if g.get("dutyEryn") == "1" and re.search(r"응급의료(센터|기관)$", g.get("dutyEmclsName", ""))]
    out = [{**{k: v for k, v in x.items() if k != "_g"}, "tel": ER_TEL.get(x["name"]) or tidy_tel(x["_g"].get("dutyTel3") or x["_g"].get("dutyTel1")),
            "cls": x["_g"]["dutyEmclsName"]} for x in near(got)]
    if not out:
        raise RuntimeError("응급실 0곳")
    return out


def holidays(key):
    t, days = now_kst(), []
    for m in (t, (t.replace(day=1) + timedelta(days=32))):
        it = items_json(get("https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo",
                            {"solYear": m.year, "solMonth": "%02d" % m.month, "_type": "json", "numOfRows": 50}, key))
        days += [str(i.get("locdate")) for i in it if i and i.get("isHoliday") == "Y"]
    return sorted(set(days))


def main():
    key = os.environ.get("DATA_GO_KR_KEY", "").strip()
    if not key:
        print("DATA_GO_KR_KEY 없음", file=sys.stderr)
        return 1
    now = now_kst()
    try:
        prev = json.load(open(OUT, encoding="utf-8"))
    except (OSError, ValueError):
        prev = {}
    at = dict(prev.get("at") or {})
    age = lambda k: (now - datetime.fromisoformat(at[k])) if at.get(k) else timedelta(days=999)
    with open(PLACES, encoding="utf-8") as f:
        find = matcher([p for p in json.load(f)["places"] if p.get("kind") in ("의원", "병원", "약국")])
    jobs = {"clinics": lambda: local(rows("getHsptlMdcncListInfoInqire", key, Q1="용인시"), find, "의원"),
            "pharmacies": lambda: local(rows(PHARM, key, Q1="용인시"), find, "약국"),
            "kids": lambda: kids(key), "er": lambda: er(key), "holidays": lambda: holidays(key)}
    out, errors, got = {"at": at}, {}, False
    for name, fn in jobs.items():
        out[name] = prev.get(name)
        if age(name) < timedelta(hours=FRESH_HOURS) and "--force" not in sys.argv:
            continue
        try:
            out[name] = fn()
            at[name] = now.isoformat(timespec="minutes")
            got = True
        except Exception as e:  # 한 칸이 실패해도 나머지는 새로 쓴다. 다음 실행(30분 뒤)이 그 칸만 다시 받는다
            errors[name] = str(e)[:200]
            print("실패:", name, e, file=sys.stderr)
    # 키가 막혔거나, 며칠째 못 받은 칸이 있을 때만 실패(메일). 한두 번 실패는 다음 실행이 채운다.
    # 30분마다 도니 그대로 두면 하루 48통이 온다 → 알린 날을 적어 두고 하루 한 번만 실패로 끝낸다
    bad = any(KEY_FAIL.search(e) or age(k) > timedelta(days=STALE_DAYS) for k, e in errors.items())
    today = now.strftime("%Y-%m-%d")
    tell = bad and prev.get("warned") != today
    if bad:
        out["warned"] = today
    if got or tell:
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        print("받음:" if got else "못 받음(지난 값 유지):", {k: len(out[k] or []) for k in jobs})
    return 1 if tell else 0


if __name__ == "__main__":
    sys.exit(main())

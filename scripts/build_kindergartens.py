"""이동·남사 유치원 목록(data/kindergartens.json). 2026-12-25.

    python site/scripts/build_kindergartens.py [공시차수, 예: 20262] [--merge]

출처: 교육부·한국교육학술정보원 유치원알리미 '공시자료 다운로드'(공공누리 1유형, 로그인·신청 없음).
  https://e-childschoolinfo.moe.go.kr/openData.do — 경기도 '일반 현황'(05)·'통학차량 현황'(19). 1년에 두 번(4월·10월 공시) 바뀐다.
주소에 '이동읍·남사읍'이 빠진 곳이 많아(8곳 중 6곳) 좌표로 먼저 추리고, 읍은 네이버 주소 찾기(Geocoding)가 주는 지번 주소로
확인한다. 가까운 가게 주소로 어림했더니 옆 동네 운학동·해곡동 유치원이 이동읍으로 붙었다(2026-12-25).
대표자·원장 이름은 담지 않는다. build_places.py가 이 파일을 읽어 합친다. --merge는 지금 places.json·places.js에 바로 넣는다
(인허가 자료를 다시 받지 않고). 어린이집은 이 자료에 없다 → build_childcare.py(용인시 어린이집 현황).
"""
import http.cookiejar
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT, PLACES = ROOT / "data" / "kindergartens.json", ROOT / "data" / "places.json"
BOX = (37.086, 37.226, 127.109, 127.258)  # build_places.py NEAR_BOX와 같다
B = "https://e-childschoolinfo.moe.go.kr"


def download(term):
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    op.addheaders = [("User-Agent", "Mozilla/5.0")]
    op.open(B + "/openData.do", timeout=40).read()
    out = []
    for code in ("05", "19"):
        q = {"combineSidoName": "경기도", "combineSidoCode": "41", "timingListCode": term, "gongsiListCode": code, "safetyListCode": "", "ExcelCsv": "3"}
        d = json.loads(op.open(B + "/download/getOpenData.do?" + urllib.parse.urlencode(q), timeout=100).read())
        out.append([dict(zip(d["header"], r)) for r in d["body"]])
    return out


def lot_addr(addr):
    """도로명 주소 → 지번 주소(읍·동 확인용). 네이버 클라우드 Geocoding, 무료 이용량 안."""
    for line in (Path.home() / ".config" / "keys.env").read_text(encoding="utf-8-sig").splitlines():
        k, _, v = line.partition("=")
        if k.strip() in ("DATA_GO_KR_KEY", "NCP_MAPS_ID", "NCP_MAPS_SECRET", "VWORLD_KEY"):  # 공통 키 파일이라 쓰는 것만
            os.environ.setdefault(k.strip(), v.strip())
    req = urllib.request.Request("https://maps.apigw.ntruss.com/map-geocode/v2/geocode?" + urllib.parse.urlencode({"query": addr}),
                                 headers={"x-ncp-apigw-api-key-id": os.environ["NCP_MAPS_ID"], "x-ncp-apigw-api-key": os.environ["NCP_MAPS_SECRET"]})
    found = json.loads(urllib.request.urlopen(req, timeout=20).read()).get("addresses") or []
    return found[0]["jibunAddress"] if found else ""


def main():
    term = next((a for a in sys.argv[1:] if a.isdigit()), "20262")
    base, cars = download(term)
    bus = {(r["유치원명"], r["교육지원청명"]): r["차량운영여부"] == "운영" for r in cars}
    data = json.loads(PLACES.read_text(encoding="utf-8"))
    out = []
    for r in base:
        try:
            lat, lng = float(r["위도"]), float(r["경도"])
        except (TypeError, ValueError):
            continue
        if r["교육지원청명"] != "용인교육지원청" or not (BOX[0] <= lat <= BOX[1] and BOX[2] <= lng <= BOX[3]):
            continue
        addr = r["주소"].strip()
        lot = lot_addr(addr)
        town = (re.search("이동읍|남사읍", lot) or [""])[0]
        if not town:
            print("  동네 밖:", r["유치원명"], "|", lot or "주소 못 찾음", file=sys.stderr)
            continue
        if not re.search("이동읍|남사읍", addr):
            addr = addr.replace("처인구 ", f"처인구 {town} ", 1)
        kids = sum(int(r[k] or 0) for k in ("만3세원아수", "만4세원아수", "만5세원아수", "혼합원아수", "특수원아수"))
        day = r["개원일"]
        out.append({"id": "KG-" + re.sub(r"\W", "", r["유치원명"]), "name": r["유치원명"].strip(), "cat": "school", "kind": "학교", "type": "유치원",
                    "addr": addr, "tel": r["전화번호"].strip(), "since": "", "lat": round(lat, 6), "lng": round(lng, 6),
                    "kg": {"found": re.sub(r"\(.*", "", r["설립유형"]) + (" 단설" if "단설" in r["설립유형"] else " 병설" if "병설" in r["설립유형"] else ""),
                           "cap": int(r["인가총정원수"]), "kids": kids, "bus": bus.get((r["유치원명"], r["교육지원청명"])),
                           "term": f"{term[:4]}년 {term[4]}차 공시", **({"open": day[:4]} if day else {})}})
    if len(out) < 5:
        sys.exit(f"✖ {len(out)}곳뿐 — 받기 실패 의심, 쓰지 않음")
    out.sort(key=lambda p: p["name"])
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    for p in out:
        print(p["name"], "|", p["addr"], "|", p["tel"], "|", p["kg"])
    if "--merge" in sys.argv:
        data["places"] = [p for p in data["places"] if p.get("type") != "유치원"] + out
        data["counts"]["유치원"] = len(out)
        PLACES.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        PLACES.with_suffix(".js").write_text("window.PLACES = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
        print("→ places.json·places.js에", len(out), "곳 넣음, 모두", len(data["places"]))


if __name__ == "__main__":
    main()

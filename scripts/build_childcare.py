"""이동·남사 어린이집 목록(data/childcares.json). 2026-12-25.

    python site/scripts/build_childcare.py [--merge]

출처: 용인시 어린이집 현황 조회 서비스(공공데이터포털 15097863, 이용허락범위 제한 없음, 2026-12-25 사용자 활용신청).
자리는 네이버 클라우드 Geocoding(무료 이용량 안)으로 도로명 주소에서 잡는다. 원장·대표자 이름은 담지 않는다.
정원·다니는 아이 수는 update_living.py가 날마다 새로 받아 data/childcare.json에 둔다(지도가 그 값을 먼저 쓴다).
새로 생기거나 없어진 곳은 update_living.py 로그에 나온다 → 그때 --merge로 다시 돌린다.
build_places.py가 이 파일을 읽어 합친다. --merge는 지금 places.json·places.js에 바로 넣는다.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
OUT, PLACES = ROOT / "data" / "childcares.json", ROOT / "data" / "places.json"


def load_env():
    for line in (Path.home() / ".config" / "keys.env").read_text(encoding="utf-8-sig").splitlines():
        k, _, v = line.partition("=")
        if k.strip() in ("DATA_GO_KR_KEY", "NCP_MAPS_ID", "NCP_MAPS_SECRET", "VWORLD_KEY"):  # 공통 키 파일이라 쓰는 것만
            os.environ.setdefault(k.strip(), v.strip().strip('"'))


def geocode(addr):
    req = urllib.request.Request("https://maps.apigw.ntruss.com/map-geocode/v2/geocode?" + urllib.parse.urlencode({"query": addr}),
                                 headers={"x-ncp-apigw-api-key-id": os.environ["NCP_MAPS_ID"], "x-ncp-apigw-api-key": os.environ["NCP_MAPS_SECRET"]})
    found = json.loads(urllib.request.urlopen(req, timeout=20).read()).get("addresses") or []
    return found[0] if found else None


def main():
    load_env()
    from update_living import childcare_rows, cc_id
    from update_open import tidy_tel
    out, bad = [], []
    for r in childcare_rows(os.environ["DATA_GO_KR_KEY"]):
        m = re.search(r"(\S+(?:로|길)) (\d+(?:-\d+)?)", r["addr"])
        hit = geocode("경기도 용인시 처인구 " + " ".join(m.groups())) if m else None
        town = (re.search("이동읍|남사읍", hit["jibunAddress"]) or [""])[0] if hit else ""
        if not town:
            bad.append(f'{r["inst_nm"]} | {r["addr"]} | {hit and hit["jibunAddress"]}')
            continue
        room = re.search(r"(\d+동)\s?(\d+호)|관리동", r["addr"])
        spot = "" if not room else " " + (" ".join(room.groups()) if room[1] else "관리동")
        yes = lambda k: r.get(k) == "Y"
        cc = {"found": r["nrsry_type"].replace("・", "·"), "cap": int(r["cpcty"]), "kids": int(r["prsnt_noppl"])}
        more = [t for k, t in (("pblc_type_dsgn_yn", "공공형"), ("night_extn_yn", "야간연장"), ("hldy_chldcr_yn", "휴일보육"),
                               ("age0_chld_spcl_yn", "0세아 전문"), ("dsabld_spcl_yn", "장애아 전문")) if yes(k)]
        out.append({"id": cc_id(r), "name": r["inst_nm"].strip(), "cat": "school", "kind": "학교", "type": "어린이집",
                    "addr": f"경기도 용인시 처인구 {town} {m[1]} {m[2]}{spot}", "tel": tidy_tel(r["telno"]), "since": "",
                    "lat": round(float(hit["y"]), 6), "lng": round(float(hit["x"]), 6), "cc": {**cc, **({"more": more} if more else {})}})
    print("자리를 못 잡은 곳", len(bad), *bad, sep="\n  ", file=sys.stderr)
    if len(out) < 25 or len({p["id"] for p in out}) != len(out):
        sys.exit(f"✖ {len(out)}곳 — 받기 실패나 겹친 이름 의심, 쓰지 않음")
    out.sort(key=lambda p: p["name"])
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    for p in out:
        print(p["name"], "|", p["addr"], "|", p["tel"], "|", p["lat"], p["lng"], "|", p["cc"])
    if "--merge" in sys.argv:
        data = json.loads(PLACES.read_text(encoding="utf-8"))
        data["places"] = [p for p in data["places"] if p.get("type") != "어린이집"] + out
        data["counts"]["어린이집"] = len(out)
        PLACES.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        PLACES.with_suffix(".js").write_text("window.PLACES = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
        print("→ places.json·places.js에", len(out), "곳 넣음, 모두", len(data["places"]))


if __name__ == "__main__":
    main()

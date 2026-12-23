"""'집에 오는 막차' 그림 자료 data/last.js를 만든다(2026-12-23, 사용자 승인 — 이남노트 그래픽 2번).

    python scripts/build_last.py        노선 자료(build_bus.py)를 다시 받은 뒤 돌린다. API를 부르지 않는다

동네(송전·천리·한숲·남사·묵리)마다, 바깥 출발지마다 그 동네를 지나는 **모든 노선**의 막차를 맞대어 가장 늦은 버스 하나를 고른다.
손으로 고르지 않는 까닭: 시안에서 용인터미널 → 남사를 72번 20:55로 적었는데 실제 마지막은 24번 22:05였다.
시각은 그 버스가 출발지(기점·회차)를 떠나는 시각이다. 중간에 타는 곳(9241번 기흥역 등)은 지나가는 시각을 몰라 넣지 않는다.
주말은 토·일·공휴일 가운데 가장 이른 막차(하나라도 이르면 놓치지 않게)이고, 세 날 모두 시각이 있는 노선만 쓴다.
한 날이라도 비면 뺀다 — 화면이 '주말·공휴일' 하나로 묶여 있어서, 넣으면 안 다니는 날에 없는 버스를 기다리게 된다
(2026-12-23 Codex 검수가 토요일만 다니는 노선이 빠진다고 짚음 → 그런 노선은 0개. 생기면 아래 '한쪽만'으로 찍히니 그때 화면을 나눈다).
"""
import json
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
CACHE = SITE / "data" / "raw" / "bus_cache"
# 출발지(화면 이름, 정류소 이름에 든 낱말). 9241번 회차는 '국가기록원성남분원.코이카'(판교제2테크노밸리 바로 다음)
FROM = [("서울 숭례문", "숭례문"), ("강남역", "강남역"), ("판교 북쪽(국가기록원)", "국가기록원성남분원"), ("동탄역", "동탄역"),
        ("오산역", "오산역환승센터"), ("기흥역", "기흥역4번출구"), ("시청·용인대역", "시청.용인대역"), ("용인터미널", "용인터미널")]
TOWN = {"송전·천리": lambda n: n == "송전터미널", "한숲": lambda n: n.startswith("한숲"),
        "남사": lambda n: n == "남사" or n.startswith("남사("), "묵리": lambda n: n.startswith(("묵1리", "묵2리", "묵3리", "묵4리", "묵리"))}


def mins(t):
    """'22:05' → 1325. 새벽(05시 전)은 다음 날로. 시각이 없으면(0) None"""
    if not isinstance(t, str) or ":" not in t:
        return None
    h, m = map(int, t.split(":"))
    return (h + 24 if h < 5 else h) * 60 + m


def raw_times():
    """노선 id → 경기도 노선정보 원본(요일별 막차)"""
    out = {}

    def walk(x):
        if isinstance(x, dict):
            if "routeId" in x and "upLastTime" in x:
                out[str(x["routeId"])] = x
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    for f in CACHE.glob("*.json"):
        s = f.read_text(encoding="utf-8")
        if '"upLastTime"' in s:
            walk(json.loads(s))
    return out


def main():
    bus = json.loads((SITE / "data" / "bus.json").read_text(encoding="utf-8"))
    raw, st = raw_times(), bus["stations"]
    if not raw:
        sys.exit("멈춤: data/raw/bus_cache에 노선정보 원본이 없다 — build_bus.py부터")
    name = lambda i: (st.get(str(i)) or ["", "", ""])[2]
    half = set()  # 토·일 한쪽만 다니는 노선
    res = {"updated_at": bus["updated_at"][:10], "wd": {}, "we": {}}
    for day in ("wd", "we"):
        for town, in_town in TOWN.items():
            best = {}
            for r in bus["routes"]:
                x = raw.get(str(r["id"]))
                if not x or str(r["type_cd"]) == "50":  # 똑버스는 부르는 버스라 막차 개념이 다르다
                    continue
                names, turn = [name(i) for i in r["stops"]], (r["turn"] or len(r["stops"])) - 1
                for way, seg in (("up", names[:turn + 1]), ("down", names[turn:])):
                    if day == "wd":
                        t = mins(x.get(f"{way}LastTime"))
                    else:
                        cap = way.capitalize()
                        ts = [mins(x.get(f"{d}{cap}LastTime")) for d in ("sat", "sun", "we")]
                        t = None if None in ts else min(ts)
                        if (ts[0] is None) != (ts[1] is None):
                            half.add(r["no"])
                    if t is None or t < 17 * 60:
                        continue
                    for label, word in FROM:
                        if seg and word in seg[0] and any(in_town(n) for n in seg[1:]) and t > best.get(label, (0,))[0]:
                            best[label] = (t, r["no"].split("(")[0])
            res[day][town] = [[a, no, f"{t // 60 % 24:02d}:{t % 60:02d}"] for a, (t, no) in sorted(best.items(), key=lambda kv: kv[1][0])]
    (SITE / "data" / "last.js").write_text("window.LAST = " + json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print("토·일 한쪽만 다녀서 주말에서 뺀 노선:", ", ".join(sorted(half)) or "없음")
    for day in ("wd", "we"):
        for town, rows in res[day].items():
            print(day, town, " / ".join(" ".join(r) for r in rows) or "없음")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()

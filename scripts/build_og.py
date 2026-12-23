"""링크 미리보기 그림 og.png(1200×630)를 scripts/og.html에서 찍는다(2026-10-26).

    python scripts/build_og.py

소식 화면 것은 og-news.png(scripts/og_news.html, 2026-12-23). 날짜는 data/plan.js에서 읽으니 연표를 고치면 다시 돌린다
(안 돌리면 verify_site.py가 커밋을 막는다 — 찍은 값의 지문을 scripts/og_news.key에 적는다).

Playwright + 설치된 Chrome. 글꼴은 jsdelivr의 Pretendard를 받아 쓰므로 인터넷이 필요하다.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_site import load_js, og_key  # noqa: E402

PAGES = [("og.html", "og.png"), ("og_news.html", "og-news.png")]
if "--news" in sys.argv:  # 연표만 고쳤을 때: 다른 화면이 함께 쓰는 og.png는 건드리지 않는다
    PAGES = PAGES[1:]

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    for src, out in PAGES:
        pg.goto((SITE / "scripts" / src).as_uri(), wait_until="networkidle")
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(SITE / out))
    b.close()
(SITE / "scripts" / "og_news.key").write_text(og_key(load_js(SITE / "data" / "plan.js")) + "\n", encoding="utf-8")
print("ok", [out for _, out in PAGES])

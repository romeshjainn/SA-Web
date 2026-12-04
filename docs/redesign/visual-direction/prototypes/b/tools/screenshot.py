"""Screenshots for prototype B ("Instrument").

Run with the isolated venv:
  C:\\Users\\vishwa\\.venvs\\romos-playwright\\Scripts\\python.exe tools/screenshot.py [filter]

Writes JPEG (quality 70, DPR 1) to ../screenshots/<nn>-<screen>-<phone|desktop>-<light|dark>[-variant].jpg
Each shot loads index.html?shot#<hash> from file:// and captures only the design frame.
Also reports console errors and any horizontal overflow inside the phone frame.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)
URL = (ROOT / "index.html").as_uri()

SCREENS = [
    ("01", "unlock"), ("02", "home"), ("03", "search"), ("04", "results"), ("05", "password"), ("06", "money"),
    ("07", "bills"), ("08", "documents"), ("09", "document"), ("10", "form"), ("11", "privacy"), ("12", "settings"),
]

# (nn, screen, extra hash params, suffix, focus selector)
EXTRA = [
    ("02", "home", "state=empty", "empty", None),
    ("02", "home", "state=loading", "loading", None),
    ("02", "home", "state=error", "error", None),
    ("02", "home", "privacy=off", "privacy-off", None),
    ("02", "home", "", "focus", ".row .acts .act-btn"),
    ("04", "results", "state=empty", "empty", None),
    ("04", "results", "state=loading", "loading", None),
    ("04", "results", "state=error", "error", None),
    ("04", "results", "privacy=off", "privacy-off", None),
    ("08", "documents", "state=empty", "empty", None),
    ("08", "documents", "state=loading", "loading", None),
    ("08", "documents", "state=error", "error", None),
    ("08", "documents", "privacy=off", "privacy-off", None),
    ("01", "unlock", "state=error", "error", None),
    ("06", "money", "v=update", "update-all", None),
    ("06", "money", "privacy=off", "privacy-off", None),
    ("07", "bills", "v=markpaid", "markpaid", None),
    ("07", "bills", "v=paid", "undo", None),
    ("07", "bills", "v=card", "card", None),
    ("09", "document", "state=error", "error", None),
    ("10", "form", "state=error", "error", None),
    ("11", "privacy", "v=revealed", "revealed", None),
    ("11", "privacy", "privacy=off", "privacy-off", None),
    ("12", "settings", "v=data", "data", None),
    ("12", "settings", "v=erase", "erase", None),
]


def jobs():
    for nn, screen in SCREENS:
        for vp in ("phone", "desktop"):
            for theme in ("light", "dark"):
                yield nn, screen, vp, theme, "", "", None
    for nn, screen, extra, suffix, focus in EXTRA:
        for vp in ("phone", "desktop"):
            for theme in ("light", "dark"):
                if suffix in ("focus",) and vp == "phone":
                    continue
                yield nn, screen, vp, theme, extra, suffix, focus


def main():
    flt = sys.argv[1] if len(sys.argv) > 1 else ""
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1340, "height": 900}, device_scale_factor=1)
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        first = True
        for nn, screen, vp, theme, extra, suffix, focus in jobs():
            name = f"{nn}-{screen}-{vp}-{theme}{'-' + suffix if suffix else ''}"
            if flt and flt not in name:
                continue
            h = f"screen={screen}&vp={vp}&theme={theme}&privacy=on&state=default"
            if extra:
                for kv in extra.split("&"):
                    k = kv.split("=")[0]
                    h = "&".join(x for x in h.split("&") if not x.startswith(k + "=")) + "&" + kv
            page.goto(f"{URL}?shot#{h}")
            page.reload() if not first else None
            first = False
            try:
                page.wait_for_selector("#frame > *", timeout=5000)
            except Exception:
                problems.append(f"{name}: did not render {errors[:3]}")
                errors.clear()
                continue
            for attempt in range(3):
                try:
                    page.evaluate("""async () => { await Promise.all(['400 14px "IBM Plex Mono"','500 14px "IBM Plex Mono"','600 14px "IBM Plex Mono"','400 14px Archivo','600 14px Archivo','700 14px Archivo'].map(f => document.fonts.load(f))); await document.fonts.ready; }""")
                    break
                except Exception as exc:  # Google Fonts can fail transiently; retry, then continue with fallbacks
                    if attempt == 2:
                        problems.append(f"{name}: fonts {exc}")
                    page.wait_for_timeout(500)
            page.wait_for_timeout(250)
            if focus:
                page.keyboard.press("Tab")
                page.evaluate("(s)=>{const el=document.querySelector(s); el.focus(); el.classList.add('force-focus');}", focus)
            frame = page.locator("#frame")
            if vp == "phone":
                ov = page.evaluate("""() => {
                  const f = document.getElementById('frame'); const out = [];
                  f.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); const fr = f.getBoundingClientRect();
                    if (r.width > 0 && r.right > fr.right + 1 && !el.closest('.scroller') && !el.closest('[style*="overflow-x"]')) out.push(el.className || el.tagName); });
                  const sc = document.getElementById('pscroll'); if (sc && sc.scrollWidth > sc.clientWidth + 1) out.push('pscroll scrollWidth ' + sc.scrollWidth);
                  return out.slice(0, 5); }""")
                if ov:
                    problems.append(f"{name}: overflow {ov}")
            frame.screenshot(path=str(OUT / f"{name}.jpg"), type="jpeg", quality=70)
            if errors:
                problems.append(f"{name}: console {errors[:3]}")
                errors.clear()
            print("shot", name)
        browser.close()
    print("\n".join(problems) if problems else "no problems detected")


if __name__ == "__main__":
    main()

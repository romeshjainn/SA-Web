"""Capture Pocket (direction C) screenshots with the isolated Playwright venv.

Run:  C:\\Users\\vishwa\\.venvs\\romos-playwright\\Scripts\\python.exe tools/screenshot.py [filter]
Writes JPEG (quality 70, DPR 1) of the #device frame to screenshots/, and prints layout problems
(horizontal overflow at 375, elements leaking outside the frame, console errors).
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)
URL = (ROOT / "index.html").as_uri()

SCREENS = ["unlock", "home", "search", "results", "password", "money", "bills",
           "documents", "document", "form", "privacy", "settings"]

shots = []
for i, s in enumerate(SCREENS, 1):
    for vp in ("phone", "desktop"):
        for theme in ("light", "dark"):
            shots.append((f"{i:02d}-{s}-{vp}-{theme}", s, vp, theme, "on", "default"))

VARIANTS = {
    "unlock": ["loading", "error"],
    "home": ["empty", "loading", "error"],
    "search": ["empty"],
    "results": ["empty", "loading", "error"],
    "password": ["loading"],
    "money": ["update", "empty"],
    "bills": ["sheet", "undo", "empty"],
    "documents": ["empty", "loading", "error"],
    "form": ["error"],
    "privacy": ["revealed"],
    "settings": ["data", "erase", "error"],
}
for s, states in VARIANTS.items():
    n = SCREENS.index(s) + 1
    for st in states:
        for vp in ("phone", "desktop"):
            shots.append((f"{n:02d}-{s}-{st}-{vp}-light", s, vp, "light", "on", st))
    # dark variants of the key states on phone
    for st in states[:1]:
        shots.append((f"{n:02d}-{s}-{st}-phone-dark", s, "phone", "dark", "on", st))

for s in ("home", "results", "documents", "privacy", "bills"):
    n = SCREENS.index(s) + 1
    for vp in ("phone", "desktop"):
        shots.append((f"{n:02d}-{s}-privacy-off-{vp}-light", s, vp, "light", "off", "default"))
    shots.append((f"{n:02d}-{s}-privacy-off-phone-dark", s, "phone", "dark", "off", "default"))

flt = sys.argv[1] if len(sys.argv) > 1 else ""
AUDIT = """
() => {
  const dev = document.getElementById('device');
  const r = dev.getBoundingClientRect();
  const issues = [];
  const sc = dev.querySelector('#scroll');
  if (sc && sc.scrollWidth > sc.clientWidth + 1) issues.push('horizontal scroll ' + sc.scrollWidth + '>' + sc.clientWidth);
  dev.querySelectorAll('.pill, .row-title, .f-value, .chip:not(.scroller .chip), .strip, .toast, h1, h2').forEach(el => {
    const b = el.getBoundingClientRect();
    if (b.width === 0) return;
    if (el.closest('.scroller')) return;
    if (b.right > r.right + 0.5 || b.left < r.left - 0.5) issues.push('outside frame: ' + el.className + ' "' + el.textContent.trim().slice(0, 30) + '" ' + Math.round(b.left - r.left) + '..' + Math.round(b.right - r.left));
  });
  dev.querySelectorAll('.strip, .f-actions, .row-trail, .pillrow').forEach(el => {
    const p = el.parentElement.getBoundingClientRect(); const b = el.getBoundingClientRect();
    if (b.right > p.right + 1) issues.push('overflow parent: ' + el.className + ' "' + el.textContent.trim().slice(0, 30) + '" by ' + Math.round(b.right - p.right));
  });
  dev.querySelectorAll('.strip').forEach(st => { const ps = [...st.querySelectorAll('.pill')]; const cvv = ps.find(x => x.textContent.trim() === 'CVV'); if (cvv && ps[0] && Math.abs(cvv.getBoundingClientRect().top - ps[0].getBoundingClientRect().top) > 4) issues.push('CVV wrapped'); });
  return issues.slice(0, 12);
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, s, vp, theme, privacy, state in shots:
        if flt and flt not in name:
            continue
        w, h = (480, 920) if vp == "phone" else (1340, 900)
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, reduced_motion="reduce")
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"{URL}#screen={s}&vp={vp}&theme={theme}&privacy={privacy}&state={state}")
        page.wait_for_function("window.__pocketReady === true")
        page.evaluate("document.fonts.ready")
        page.add_style_tag(content=".viewer{display:none!important}")
        page.wait_for_timeout(250)
        issues = page.evaluate(AUDIT)
        page.locator("#device").screenshot(path=str(OUT / f"{name}.jpg"), type="jpeg", quality=70)
        if issues or errors:
            print(name, "|", "; ".join(issues), "|", "; ".join(errors))
        ctx.close()
    browser.close()
print("done")

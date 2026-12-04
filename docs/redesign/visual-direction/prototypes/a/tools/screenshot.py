"""Capture Direction A "Ledger" screenshots from the file:// prototype.

Run with the isolated venv:
  C:\\Users\\vishwa\\.venvs\\romos-playwright\\Scripts\\python.exe tools\\screenshot.py [filter]

Writes JPEG (quality 70, DPR 1) to ../screenshots/ and prints layout checks
(horizontal overflow, elements wider than the frame, text clipped by the frame).
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
INDEX = (ROOT / "index.html").as_uri()
OUT = ROOT / "screenshots"
OUT.mkdir(exist_ok=True)

SCREENS = [
    ("01", "unlock"), ("02", "home"), ("03", "search"), ("04", "results"), ("05", "password"), ("06", "money"),
    ("07", "bills"), ("08", "documents"), ("09", "preview"), ("10", "form"), ("11", "privacy"), ("12", "settings"),
]

# (nn, screen, variant-name, extra hash params, viewports, themes)
VARIANTS = [
    ("01", "unlock", "error", "state=error", ("phone", "desktop"), ("light",)),
    ("01", "unlock", "loading", "state=loading", ("phone",), ("light",)),
    ("02", "home", "empty", "state=empty", ("phone", "desktop"), ("light", "dark")),
    ("02", "home", "loading", "state=loading", ("phone", "desktop"), ("light",)),
    ("02", "home", "error", "state=error", ("phone", "desktop"), ("light",)),
    ("02", "home", "revealed", "reveal=net&scroll=money-anchor", ("phone", "desktop"), ("light", "dark")),
    ("02", "home", "privacy-off", "privacy=off", ("phone", "desktop"), ("light",)),
    ("02", "home", "focus", "focus=copy", ("phone",), ("light", "dark")),
    ("04", "results", "empty", "state=empty", ("phone", "desktop"), ("light", "dark")),
    ("04", "results", "loading", "state=loading", ("phone", "desktop"), ("light",)),
    ("04", "results", "error", "state=error", ("phone", "desktop"), ("light",)),
    ("04", "results", "revealed", "q=pan&reveal=doc:sample-doc-pan&toast=copy&toastText=Copied%20number%20for%20PAN%20Card", ("phone", "desktop"), ("light", "dark")),
    ("04", "results", "privacy-off", "privacy=off", ("phone",), ("light",)),
    ("06", "money", "balances", "scroll=bank", ("phone", "desktop"), ("light", "dark")),
    ("06", "money", "update-all", "state=update", ("phone", "desktop"), ("light", "dark")),
    ("06", "money", "privacy-off", "privacy=off", ("phone", "desktop"), ("light",)),
    ("06", "money", "loading", "state=loading", ("phone",), ("light",)),
    ("06", "money", "error", "state=error", ("phone",), ("light",)),
    ("07", "bills", "mark-paid-sheet", "state=sheet", ("phone", "desktop"), ("light", "dark")),
    ("07", "bills", "paid-undo", "state=paid", ("phone", "desktop"), ("light",)),
    ("07", "bills", "empty", "state=empty", ("phone",), ("light",)),
    ("08", "documents", "empty", "state=empty", ("phone", "desktop"), ("light", "dark")),
    ("08", "documents", "loading", "state=loading", ("phone", "desktop"), ("light",)),
    ("08", "documents", "error", "state=error", ("phone", "desktop"), ("light",)),
    ("08", "documents", "revealed", "reveal=doc:sample-doc-health-insurance", ("phone", "desktop"), ("light", "dark")),
    ("08", "documents", "privacy-off", "privacy=off", ("phone",), ("light",)),
    ("09", "preview", "revealed", "reveal=doc:sample-doc-passport", ("phone", "desktop"), ("light",)),
    ("10", "form", "error", "state=error", ("phone", "desktop"), ("light", "dark")),
    ("11", "privacy", "revealed", "state=revealed", ("phone", "desktop"), ("light", "dark")),
    ("11", "privacy", "privacy-off", "privacy=off", ("phone", "desktop"), ("light", "dark")),
    ("12", "settings", "erase", "state=erase", ("phone", "desktop"), ("light", "dark")),
    ("12", "settings", "erase-error", "state=erase-error", ("phone", "desktop"), ("light",)),
    ("12", "settings", "erased", "state=erased", ("phone",), ("light",)),
]

CHECK_JS = """
() => {
  const f = document.getElementById('frame');
  const fr = f.getBoundingClientRect();
  const issues = [];
  document.querySelectorAll('#frame .scroll, #frame .list-pane, #frame .detail-pane, #frame .content').forEach(s => {
    if (s.scrollWidth > s.clientWidth + 1) issues.push('h-overflow ' + s.className + ' ' + s.scrollWidth + '>' + s.clientWidth);
  });
  document.querySelectorAll('#frame *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || getComputedStyle(el).visibility === 'hidden') return;
    if (el.closest('.scrollx')) return;
    if (r.right > fr.right + 1 || r.left < fr.left - 1) issues.push('outside-frame ' + el.tagName + '.' + el.className + ' "' + (el.textContent || '').trim().slice(0, 30) + '"');
  });
  document.querySelectorAll('#frame .name, #frame .btn, #frame .title').forEach(el => {
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis') issues.push('clipped ' + el.className + ' "' + el.textContent.trim().slice(0, 30) + '"');
  });
  const small = [];
  if (f.dataset.vp === 'phone') document.querySelectorAll('#frame button, #frame a:not(.name), #frame input').forEach(el => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    if (r.height < 43.5 && !el.closest('.statusbar') && !el.matches('.thumb')) {
      const after = getComputedStyle(el, '::after');
      const hit = parseFloat(after.minHeight) || 0;
      if (hit < 44) small.push(el.tagName + ':' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20) + '=' + Math.round(r.height));
    }
  });
  if (small.length) issues.push('small-targets ' + small.slice(0, 8).join(', '));
  return [...new Set(issues)].slice(0, 15);
}
"""


def shoot(page, name, params, vp):
    page.goto("about:blank")
    page.goto(f"{INDEX}#{params}&shot=1")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(450)
    frame = page.locator("#frame")
    frame.screenshot(path=str(OUT / f"{name}.jpg"), type="jpeg", quality=70)
    issues = page.evaluate(CHECK_JS)
    print(("  ! " if issues else "  ok ") + name + ("\n      " + "\n      ".join(issues) if issues else ""))


def main():
    flt = sys.argv[1] if len(sys.argv) > 1 else ""
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1340, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        page.on("console", lambda m: m.type == "error" and print("    console:", m.text))
        page.on("pageerror", lambda e: print("    pageerror:", e))
        for nn, screen in SCREENS:
            for vp in ("phone", "desktop"):
                for theme in ("light", "dark"):
                    name = f"{nn}-{screen}-{vp}-{theme}"
                    if flt and flt not in name:
                        continue
                    shoot(page, name, f"screen={screen}&vp={vp}&theme={theme}&privacy=on&state=default", vp)
        for nn, screen, variant, extra, vps, themes in VARIANTS:
            for vp in vps:
                for theme in themes:
                    name = f"{nn}-{screen}-{variant}-{vp}-{theme}"
                    if flt and flt not in name:
                        continue
                    base = {"screen": screen, "vp": vp, "theme": theme, "privacy": "on", "state": "default"}
                    for kv in extra.split("&"):
                        k, v = kv.split("=", 1)
                        base[k] = v
                    shoot(page, name, "&".join(f"{k}={v}" for k, v in base.items()), vp)
        browser.close()


if __name__ == "__main__":
    main()

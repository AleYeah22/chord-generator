#!/usr/bin/env python3
"""Build release files into dist/:
  - chord-generator.html : one self-contained file (CSS + JS inlined)
  - chord-generator.zip  : the app folder as-is
Usage: python3 tools/build.py
"""
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
APP_FILES = ["index.html", "css/style.css", *sorted(str(p.relative_to(ROOT)) for p in (ROOT / "js").glob("*.js")), "README.md", "LICENSE"]


def inline_html() -> str:
    html = (ROOT / "index.html").read_text(encoding="utf-8")

    def css(m):
        return "<style>\n" + (ROOT / m.group(1)).read_text(encoding="utf-8") + "\n</style>"

    def js(m):
        code = (ROOT / m.group(1)).read_text(encoding="utf-8")
        if "</script" in code.lower():
            raise SystemExit(f"{m.group(1)} contains </script>; cannot inline safely")
        return f"<script>\n/* {m.group(1)} */\n{code}\n</script>"

    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
    html = re.sub(r'<script src="([^"]+)"></script>', js, html)
    if re.search(r'<script src=|<link rel="stylesheet"', html):
        raise SystemExit("some assets were not inlined")
    return html


def main():
    DIST.mkdir(exist_ok=True)
    single = DIST / "chord-generator.html"
    single.write_text(inline_html(), encoding="utf-8")
    zpath = DIST / "chord-generator.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for f in APP_FILES:
            z.write(ROOT / f, f"chord-generator/{f}")
    print(f"built {single.relative_to(ROOT)} ({single.stat().st_size // 1024} KB)")
    print(f"built {zpath.relative_to(ROOT)} ({zpath.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()

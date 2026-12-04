"""Writes custom_components/family_lists/frontend/family-lists-style.js from the Family Planer designs
(THEMES, taken over unchanged) and Material Design icon paths (Pictogrammers, Apache-2.0).
Run once when designs or icons change: python3 tools/make_style.py /tmp/fp-themes.json /tmp/icon-paths.json"""
import json
import pathlib
import sys

themes = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
icons = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))
out = pathlib.Path(__file__).parents[1] / "custom_components/family_lists/frontend/family-lists-style.js"
body = (pathlib.Path(__file__).parent / "style_body.js").read_text(encoding="utf-8")
head = ("// Family Lists – designs, category styles and icons. One source for the panel, the card and the web page.\n"
        "// Pure data and functions (no DOM). Generated parts: THEMES (same as Family Planer) and ICON_PATHS\n"
        "// (Material Design Icons by Pictogrammers, Apache-2.0) – see tools/make_style.py.\n\n"
        f"export const THEMES = {json.dumps(themes, ensure_ascii=False, indent=1)};\n\n"
        f"export const ICON_PATHS = {json.dumps(icons, separators=(',', ':'))};\n\n")
out.write_text(head + body, encoding="utf-8")
print(out, out.stat().st_size)

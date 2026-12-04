"""Panel and card ship together and are loaded with the version, so updates never mix old and new files."""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parents[1] / "custom_components/family_lists"
FRONT = ROOT / "frontend"


def test_frontend_files_exist():
    for name in ("family-lists-panel.js", "family-lists-card.js", "family-lists-view.js", "family-lists-logic.js"):
        assert (FRONT / name).is_file(), name


def test_card_is_registered_with_version_and_panel_title():
    init = (ROOT / "__init__.py").read_text(encoding="utf-8")
    assert "frontend.add_extra_js_url(hass" in init and "remove_extra_js_url" in init
    assert re.search(r'family-lists-card\.js\?v=\{version\}', init)
    assert 'family-lists-panel.js?v={version}' in init
    assert '"Family Listen" if manager.lang == "de" else "Family Lists"' in init
    assert json.loads((ROOT / "manifest.json").read_text())["version"]


def test_imports_pass_the_version_on():
    for name in ("family-lists-panel.js", "family-lists-card.js", "family-lists-view.js"):
        text = (FRONT / name).read_text(encoding="utf-8")
        for imp in re.findall(r"import\(`\./[^`]+`\)", text):
            assert "new URL(import.meta.url).search" in text and "${" in imp, (name, imp)
        assert not re.search(r"^import .+ from '\./", text, re.MULTILINE), name


def test_no_html_sinks_in_shared_ui():
    for name in ("family-lists-view.js", "family-lists-card.js", "family-lists-panel.js"):
        text = (FRONT / name).read_text(encoding="utf-8")
        assert "innerHTML" not in text and "insertAdjacentHTML" not in text and "outerHTML" not in text, name
        assert "eval(" not in text and "new Function" not in text, name

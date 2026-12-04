"""Which lists are shown where: defaults, order and validation of the settings page."""
import importlib.util
import pathlib

_spec = importlib.util.spec_from_file_location(
    "fl_listsettings", pathlib.Path(__file__).parents[1] / "custom_components/family_lists/listsettings.py")
S = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(S)


def test_defaults():
    assert S.default_mode("microsoft_todo") == "web"
    assert S.default_mode(None) == "web"
    assert S.default_mode("family_planer") == "off"  # Ämtli and reminders of the Family Planer start off
    assert S.default_mode("local_todo", legacy_excluded=True) == "off"


def test_saved_mode_wins_and_bad_values_fall_back():
    st = {"modes": {"todo.a": "ha", "todo.b": "evil"}}
    assert S.mode_of(st, "todo.a", "family_planer") == "ha"
    assert S.mode_of(st, "todo.b", None) == "web"
    assert S.mode_of({}, "todo.c", "family_planer") == "off"


def test_order_saved_first_then_shopping_then_alphabetical():
    labels = {"todo.z": "Zoo", "todo.h": "Hornbach", "todo.e": "Einkaufsliste", "todo.a": "Ämtli", "todo.k": "Kino"}
    assert S.ordered(list(labels), labels, ["todo.k"]) == ["todo.k", "todo.e", "todo.a", "todo.h", "todo.z"]


def test_clean_rejects_unknown_lists_modes_and_sizes():
    known = {"todo.a", "todo.b"}
    out = S.clean({"modes": {"todo.a": "off", "todo.x": "web", "todo.b": "root"}, "order": ["todo.b", "todo.b", "todo.x", 5],
                   "max_categories": "13", "extra": 1}, known)
    D = S.DISPLAY_DEFAULTS
    assert out == {"modes": {"todo.a": "off"}, "order": ["todo.b"], "max_categories": 15, **D}
    assert S.clean(None, known) == {"modes": {}, "order": [], "max_categories": 10, **D}
    assert S.clean({"max_categories": 999}, known)["max_categories"] == 20


def test_display_settings_are_checked():
    assert S.display({}) == S.DISPLAY_DEFAULTS
    good = {"store_order": False, "theme": "planer", "style": "glass", "category_colors": "card", "hide_done_after": -1,
            "device_idle": 30, "web_decoy": False}
    assert S.display(good) == good
    bad = {"store_order": "yes", "theme": "evil", "style": "<b>", "category_colors": "x", "hide_done_after": True}
    assert S.display(bad) == S.DISPLAY_DEFAULTS
    assert S.display({"hide_done_after": 7})["hide_done_after"] == 5


def test_user_prefs_only_known_values():
    assert S.user_prefs({"theme": "space", "style": "glass", "x": 1}) == {"theme": "space", "style": "glass"}
    assert S.user_prefs({"theme": "javascript:"}) == {}
    assert S.user_prefs("nope") == {}

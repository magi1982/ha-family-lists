"""Store order for food lists: detection, order, merging at every limit, protection of manual changes."""
import importlib.util
import pathlib
import sys
import types

ROOT = pathlib.Path(__file__).parents[1] / "custom_components/family_lists"
pkg = types.ModuleType("flpkg")
pkg.__path__ = [str(ROOT)]
sys.modules["flpkg"] = pkg
for name in ("categories", "storeorder"):
    spec = importlib.util.spec_from_file_location(f"flpkg.{name}", ROOT / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[f"flpkg.{name}"] = mod
    spec.loader.exec_module(mod)
C = sys.modules["flpkg.categories"]
S = sys.modules["flpkg.storeorder"]
TODAY = "2026-12-04"
FOOD = ["Tulpen", "Bananen", "Zopf", "Wienerli", "Milch", "Tofu", "Hörnli", "Pelati", "Müesli", "Schoggi",
        "Mineralwasser", "Glace", "Zahnpasta", "Abfallsack", "Katzenfutter"]


def fresh(limit=20):
    return C.new_list("Einkauf", "todo.e", limit)


def test_detection_with_hysteresis():
    assert S.is_food(["Milch", "Brot", "Äpfel"], False)
    assert not S.is_food(["Milch", "Brot"], False)  # too few
    assert not S.is_food(["Hammer", "Dübel", "Farbe", "Milch"], False)  # DIY list
    mixed = ["Milch", "Hammer", "Dübel", "Farbe", "Pinsel"]  # 20 % food
    assert S.is_food(mixed, True) and not S.is_food(mixed, False)
    assert not S.is_food(["Hammer", "Dübel", "Farbe", "Pinsel", "Säge", "Milch"], True)  # < 20 % -> off


def test_full_store_order():
    lst = fresh(20)
    S.organize(lst, FOOD, "de", TODAY)
    names = [c["name"] for c in lst["categories"]]
    assert names == ["Blumen & Pflanzen", "Früchte & Gemüse", "Brot & Backwaren", "Fleisch, Fisch & Wurst",
                     "Käse, Milch & Eier", "Frisch & Fertig", "Teigwaren, Reis & Backen", "Konserven, Saucen & Gewürze",
                     "Frühstück", "Süsses & Snacks", "Getränke", "Tiefkühl", "Drogerie & Hygiene", "Haushalt & Putzen",
                     "Tierbedarf", "Sonstiges"]
    m = C.item_map(lst, FOOD)
    assert m["Glace"] == "frozen" and m["Tulpen"] == "flowers" and m["Pelati"] == "pantry"


def test_english_names():
    lst = fresh(20)
    S.organize(lst, ["Milk", "Bread", "Apple", "Beer"], "en", TODAY)
    assert [c["name"] for c in lst["categories"]] == ["Fruit & vegetables", "Bread & bakery", "Cheese, milk & eggs",
                                                      "Drinks", "Other"]


def test_every_limit_keeps_order_and_limit():
    expected = {15: "Vorrat", 14: "Drogerie & Haushalt", 13: "Frühstück & Süsses", 12: "Kühlregal",
                11: "Früchte, Gemüse & Blumen", 9: "Brot, Fleisch & Wurst"}
    for limit in range(5, 21):
        lst = fresh(limit)
        S.organize(lst, FOOD, "de", TODAY)
        names = [c["name"] for c in lst["categories"]]
        assert len(names) <= limit, (limit, names)
        assert names[-1] == "Sonstiges"
        if limit in expected:
            assert expected[limit] in names, (limit, names)
        assert any(n == "Tiefkühl" for n in names), "frozen always stays its own category"
        # every item still lands in a store category, never in "other"
        m = C.item_map(lst, FOOD)
        assert all(v != "other" for v in m.values()), (limit, m)
        # store walk: frozen after the fresh/pantry groups, drugstore after frozen
        order = [c["kb"] for c in lst["categories"] if c.get("kb")]
        assert order.index("frozen") < order.index("drugstore")


def test_only_needed_merges():
    lst = fresh(10)
    S.organize(lst, ["Milch", "Brot", "Glace", "Bananen"], "de", TODAY)
    assert [c["name"] for c in lst["categories"]] == ["Früchte & Gemüse", "Brot & Backwaren", "Käse, Milch & Eier",
                                                      "Tiefkühl", "Sonstiges"]


def test_learned_and_custom_names_survive():
    lst = fresh(20)
    S.organize(lst, ["Milch", "Brot"], "de", TODAY)
    dairy = next(c for c in lst["categories"] if c["kb"] == "dairy")
    dairy["name"], dairy["custom_name"] = "Molkerei", True
    lst["assignments"][C.normalize("Hafermilch")] = "bakery"  # learned (odd but the user wanted it)
    S.organize(lst, ["Milch", "Brot", "Hafermilch"], "de", TODAY)
    assert next(c for c in lst["categories"] if c["kb"] == "dairy")["name"] == "Molkerei"
    assert C.item_map(lst, ["Hafermilch"])["Hafermilch"] == "bakery"


def test_merge_keeps_learned_items():
    lst = fresh(20)
    S.organize(lst, FOOD, "de", TODAY)
    lst["assignments"][C.normalize("Spezialsauce")] = "pantry"
    lst["max_categories"] = 14
    S.organize(lst, FOOD + ["Spezialsauce"], "de", TODAY)
    target = C.item_map(lst, ["Spezialsauce"])["Spezialsauce"]
    assert next(c for c in lst["categories"] if c["id"] == target)["name"] == "Vorrat"


def test_migration_of_old_spices_category():
    lst = fresh(20)
    lst["categories"] = [{"id": "spices", "name": "Gewürze & Saucen", "icon": "mdi:shaker-outline", "kb": "spices",
                          "keywords": [], "last_used": TODAY},
                         {"id": "other", "name": "Sonstiges", "icon": "x", "kb": None, "keywords": [], "last_used": None}]
    S.organize(lst, ["Pfeffer", "Pelati"], "de", TODAY)
    kbs = [c.get("kb") for c in lst["categories"]]
    assert kbs.count("pantry") == 1 and "spices" not in kbs


def test_non_store_categories_after_store_walk():
    lst = fresh(20)
    C.optimize(lst, ["Hammer", "Milch", "Brot"], "de", TODAY)
    S.organize(lst, ["Hammer", "Milch", "Brot"], "de", TODAY)
    assert [c["kb"] for c in lst["categories"]] == ["bakery", "dairy", "tools", None]


def test_preview_does_not_change_the_list():
    lst = fresh(20)
    S.organize(lst, ["Milch", "Brot"], "de", TODAY)
    lst["categories"].reverse()
    snap = repr(lst)
    before, after, work = S.preview(lst, ["Milch", "Brot"], "de", TODAY, reset_names=False)
    assert repr(lst) == snap and before != after and after[-1] == "Sonstiges" and work["custom"] is False


def test_mark_custom():
    old = [{"id": "a", "name": "A", "icon": "mdi:x"}, {"id": "b", "name": "B", "icon": "mdi:y"}]
    same = [dict(c) for c in old]
    assert not S.mark_custom(old, same)
    moved = [dict(old[1]), dict(old[0])]
    assert S.mark_custom(old, moved)
    renamed = [dict(old[0], name="Neu"), dict(old[1])]
    assert S.mark_custom(old, renamed) and renamed[0]["custom_name"] is True

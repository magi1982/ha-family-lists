"""Store order for food lists (no Home Assistant imports, unit-testable).

Food lists show their categories like a typical Swiss supermarket: fresh first, heavy in the middle, cold late.
If the category limit is low, neighbouring store categories are merged in a fixed order, so the walk through
the shop stays logical. Categories the user renamed keep their name; lists with hand-made changes are only
reordered on request (preview first).
"""
from __future__ import annotations

import copy
from typing import Any

from . import categories as cats

# store walk: (key, German name, English name, icon)
STORE: list[tuple[str, str, str, str]] = [
    ("flowers", "Blumen & Pflanzen", "Flowers & plants", "mdi:flower-tulip"),
    ("produce", "Früchte & Gemüse", "Fruit & vegetables", "mdi:fruit-watermelon"),
    ("bakery", "Brot & Backwaren", "Bread & bakery", "mdi:baguette"),
    ("meat", "Fleisch, Fisch & Wurst", "Meat, fish & cold cuts", "mdi:food-steak"),
    ("dairy", "Käse, Milch & Eier", "Cheese, milk & eggs", "mdi:cheese"),
    ("chilled", "Frisch & Fertig", "Fresh & ready", "mdi:fridge-outline"),
    ("pasta", "Teigwaren, Reis & Backen", "Pasta, rice & baking", "mdi:pasta"),
    ("pantry", "Konserven, Saucen & Gewürze", "Tins, sauces & spices", "mdi:shaker-outline"),
    ("breakfast", "Frühstück", "Breakfast", "mdi:coffee"),
    ("sweets", "Süsses & Snacks", "Sweets & snacks", "mdi:candy"),
    ("drinks", "Getränke", "Drinks", "mdi:bottle-soda-classic-outline"),
    ("frozen", "Tiefkühl", "Frozen", "mdi:snowflake"),
    ("drugstore", "Drogerie & Hygiene", "Toiletries", "mdi:lotion-outline"),
    ("household", "Haushalt & Putzen", "Household & cleaning", "mdi:spray-bottle"),
    ("pets", "Tierbedarf", "Pets", "mdi:paw"),
]
ORDER = [s[0] for s in STORE]
STORE_KEYS = set(ORDER)
FOOD_KEYS = set(ORDER[:12])
BY_KEY = {s[0]: s for s in STORE}
# old knowledge keys of earlier versions
MIGRATE = {"spices": "pantry"}

# merges in the order they are applied when the limit is too low: (keys, German name, English name, icon)
MERGES: list[tuple[tuple[str, ...], str, str, str]] = [
    (("pasta", "pantry"), "Vorrat", "Pantry", "mdi:pasta"),
    (("drugstore", "household"), "Drogerie & Haushalt", "Toiletries & household", "mdi:spray-bottle"),
    (("breakfast", "sweets"), "Frühstück & Süsses", "Breakfast & sweets", "mdi:coffee"),
    (("dairy", "chilled"), "Kühlregal", "Chilled", "mdi:fridge-outline"),
    (("flowers", "produce"), "Früchte, Gemüse & Blumen", "Fruit, vegetables & flowers", "mdi:fruit-watermelon"),
    (("drugstore", "household", "pets"), "Drogerie, Haushalt & Tier", "Toiletries, household & pets", "mdi:spray-bottle"),
    (("bakery", "meat"), "Brot, Fleisch & Wurst", "Bread, meat & cold cuts", "mdi:baguette"),
    (("pasta", "pantry", "drinks"), "Vorrat & Getränke", "Pantry & drinks", "mdi:bottle-soda-classic-outline"),
    (("flowers", "produce", "bakery", "meat"), "Frisch: Gemüse, Brot & Fleisch", "Fresh: produce, bread & meat",
     "mdi:fruit-watermelon"),
    (("pasta", "pantry", "breakfast", "sweets", "drinks"), "Vorrat, Süsses & Getränke", "Pantry, sweets & drinks",
     "mdi:pasta"),
    (("flowers", "produce", "bakery", "meat", "dairy", "chilled"), "Frisch & Kühlregal", "Fresh & chilled",
     "mdi:fruit-watermelon"),
]
MERGE_NAMES = {frozenset(m[0]): m for m in MERGES}
FOOD_ON, FOOD_OFF, FOOD_MIN = 0.4, 0.2, 3


def is_food(items: list[str], was_food: bool) -> bool:
    """Food list detection with hysteresis (on at 40 % of the known items, off below 20 %)."""
    keys = [cats.kb_lookup(i) for i in items]
    known = [k for k in keys if k]
    if len(known) < FOOD_MIN:
        return was_food
    ratio = sum(1 for k in known if k in FOOD_KEYS) / len(known)
    return ratio >= FOOD_OFF if was_food else ratio >= FOOD_ON


def plan_groups(present: set[str], budget: int) -> list[tuple[str, ...]]:
    """Groups of store keys (in store order) so that at most `budget` groups exist.

    Merges are applied in the fixed order of MERGES, only when they really join two present groups.
    """
    present = {k for k in present if k in STORE_KEYS}
    group_of: dict[str, tuple[str, ...]] = {k: (k,) for k in ORDER}

    def count() -> int:
        return len({group_of[k] for k in present})

    for keys, *_ in MERGES:
        if count() <= budget:
            break
        joined = {group_of[k] for k in keys if k in present}
        if len(joined) < 2:
            continue
        new = tuple(k for k in ORDER if k in keys or any(k in g for g in {group_of[x] for x in keys}))
        for k in new:
            group_of[k] = new
    seen: set[tuple[str, ...]] = set()
    out: list[tuple[str, ...]] = []
    for k in ORDER:
        g = group_of[k]
        if k in present and g not in seen:
            seen.add(g)
            out.append(g)
    return out


def group_name(group: tuple[str, ...], lang: str) -> tuple[str, str]:
    if len(group) == 1:
        s = BY_KEY[group[0]]
        return (s[1] if lang == "de" else s[2]), s[3]
    m = MERGE_NAMES.get(frozenset(group))
    if m:
        return (m[1] if lang == "de" else m[2]), m[3]
    names = [BY_KEY[k][1 if lang == "de" else 2] for k in group]
    return " · ".join(names)[:40], BY_KEY[group[0]][3]


def _store_keys_of(cat: dict[str, Any]) -> list[str]:
    keys = [MIGRATE.get(k, k) for k in ([cat.get("kb")] + list(cat.get("kb_keys") or [])) if k]
    return [k for k in dict.fromkeys(keys) if k in STORE_KEYS]


def migrate(lst: dict[str, Any]) -> None:
    """Old knowledge keys (e.g. 'spices') become their new store key; duplicates are merged."""
    for cat in lst["categories"]:
        if cat.get("kb") in MIGRATE:
            cat["kb"] = MIGRATE[cat["kb"]]
        if cat.get("kb_keys"):
            cat["kb_keys"] = list(dict.fromkeys(MIGRATE.get(k, k) for k in cat["kb_keys"]))
    seen: dict[str, str] = {}
    for cat in list(lst["categories"]):
        k = cat.get("kb")
        if k in STORE_KEYS and not cat.get("kb_keys"):
            if k in seen:
                _fold(lst, cat["id"], seen[k])
            else:
                seen[k] = cat["id"]


def _fold(lst: dict[str, Any], src: str, dst: str) -> None:
    lst["categories"] = [c for c in lst["categories"] if c["id"] != src]
    lst["assignments"] = {k: (dst if v == src else v) for k, v in lst["assignments"].items()}


def organize(lst: dict[str, Any], items: list[str], lang: str, today: str) -> bool:
    """Build/merge/order the store categories of a food list. Returns True if something changed.

    Learned assignments and custom keywords stay. Renamed categories (custom_name) keep their name,
    categories with custom_icon keep their icon. Non-store categories go after the store walk, 'other' last.
    """
    before = repr([lst["categories"], lst["assignments"]])
    migrate(lst)
    cats.ensure_other(lst, lang)
    limit = cats.clamp_max(lst.get("max_categories"))
    store = [c for c in lst["categories"] if c["id"] != cats.OTHER and _store_keys_of(c)]
    nonstore = [c for c in lst["categories"] if c["id"] != cats.OTHER and not _store_keys_of(c)]
    other = next(c for c in lst["categories"] if c["id"] == cats.OTHER)

    present: set[str] = set()
    for c in store:
        present.update(_store_keys_of(c))
    for name in items:
        cid = cats.categorize(lst, name)
        if cid and any(c["id"] == cid for c in nonstore):
            continue  # learned or custom keyword wins
        text = cats.normalize(name)
        learned = lst["assignments"].get(text)
        if learned and any(c["id"] == learned for c in store):
            present.update(_store_keys_of(next(c for c in store if c["id"] == learned)))
            continue
        key = MIGRATE.get(cats.kb_lookup(name) or "", cats.kb_lookup(name) or "")
        if key in STORE_KEYS:
            present.add(key)

    budget = max(1, limit - 1 - len(nonstore))
    groups = plan_groups(present, budget)
    new_store: list[dict[str, Any]] = []
    used_ids: set[str] = set()
    for group in groups:
        # reuse the existing category that covers most of this group (keeps id, custom name, icon, colour)
        best = max(store, key=lambda c: (len(set(_store_keys_of(c)) & set(group)), c.get("kb") == group[0]),
                   default=None)
        if best is not None and not set(_store_keys_of(best)) & set(group):
            best = None
        if best is not None and best["id"] in used_ids:
            best = None
        name, icon = group_name(group, lang)
        if best is None:
            cid = group[0]
            while any(c["id"] == cid for c in lst["categories"] + new_store):
                cid = f"{group[0]}_{len(new_store)}"
            cat: dict[str, Any] = {"id": cid, "name": name, "icon": icon, "kb": group[0], "keywords": [], "last_used": today}
        else:
            cat = dict(best)
            if not cat.get("custom_name"):
                cat["name"] = name
            if not cat.get("custom_icon"):
                cat["icon"] = icon
            cat["kb"] = group[0]
        cat["kb_keys"] = list(group) if len(group) > 1 else []
        used_ids.add(str(cat["id"]))
        new_store.append(cat)
    # categories of the store that were merged away: their learned items move to the new group
    for old in store:
        if old["id"] in used_ids:
            continue
        keys = set(_store_keys_of(old))
        target = next((c for c in new_store if keys & set([c["kb"]] + c["kb_keys"])), None)
        _fold(lst, old["id"], target["id"] if target else cats.OTHER)
    lst["categories"] = new_store + nonstore + [other]
    return repr([lst["categories"], lst["assignments"]]) != before


def preview(lst: dict[str, Any], items: list[str], lang: str, today: str, reset_names: bool) -> tuple[list[str], list[str], dict[str, Any]]:
    """Names before and after applying the store order, plus the resulting list (not saved)."""
    work = copy.deepcopy(lst)
    if reset_names:
        for c in work["categories"]:
            c.pop("custom_name", None)
            c.pop("custom_icon", None)
    before = [c["name"] for c in lst["categories"]]
    organize(work, items, lang, today)
    work["custom"] = False
    return before, [c["name"] for c in work["categories"]], work


def mark_custom(old: list[dict[str, Any]], new: list[dict[str, Any]]) -> bool:
    """After a manual edit: flag renamed/re-iconed categories; return True if order or names changed."""
    prev = {c["id"]: c for c in old}
    changed = [c["id"] for c in old] != [c["id"] for c in new]
    for c in new:
        p = prev.get(c["id"])
        if p is None:
            changed = True
            continue
        if c.get("name") != p.get("name"):
            c["custom_name"] = True
            changed = True
        if c.get("icon") != p.get("icon"):
            c["custom_icon"] = True
            changed = True
        if c.get("color") != p.get("color"):
            changed = True
    return changed


def state(lst: dict[str, Any]) -> dict[str, Any]:
    return {"food": bool(lst.get("food")), "custom": bool(lst.get("custom"))}

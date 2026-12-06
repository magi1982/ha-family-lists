"""Which lists are shown where, and in which order (no Home Assistant imports, unit-testable).

Mode per list:  "off" = not used · "ha" = panel only · "web" = panel and web page.
"""
from __future__ import annotations

import unicodedata
from typing import Any

MODES = ("off", "ha", "web")
DEFAULT_MODE = "web"
# lists that other integrations manage for their own purpose start switched off
OFF_PLATFORMS = frozenset({"family_planer"})
FIRST_WORDS = ("einkauf", "shopping", "grocer", "migros", "coop", "lidl", "aldi")
MAX_CHOICES = (5, 10, 15, 20)
THEMES = ("ha", "light", "dark", "rainbow", "space")
THEME_DEFAULTS = (*THEMES, "planer")  # planer = same design as the Family Planer
STYLES = ("standard", "transparent", "glass")
CAT_COLORS = ("off", "icon", "card")
HIDE_AFTER = (0, 3, 5, 10, -1)  # seconds; -1 = never (done items stay in place, struck through)
DEVICE_IDLE = (0, 7, 30, 90, 180, 365)  # days a paired phone may stay unused (0 = never)
DISPLAY_DEFAULTS = {"store_order": True, "theme": "ha", "style": "standard", "category_colors": "icon",
                    "hide_done_after": 5, "device_idle": 90, "web_decoy": True}


def display(settings: dict[str, Any]) -> dict[str, Any]:
    """Display settings with defaults; every value checked against its fixed list."""
    s = settings or {}
    return {
        "store_order": s.get("store_order") if isinstance(s.get("store_order"), bool) else True,
        "theme": s.get("theme") if s.get("theme") in THEME_DEFAULTS else "ha",
        "style": s.get("style") if s.get("style") in STYLES else "standard",
        "category_colors": s.get("category_colors") if s.get("category_colors") in CAT_COLORS else "icon",
        "hide_done_after": s.get("hide_done_after") if s.get("hide_done_after") in HIDE_AFTER
        and not isinstance(s.get("hide_done_after"), bool) else 5,
        "device_idle": s.get("device_idle") if s.get("device_idle") in DEVICE_IDLE
        and not isinstance(s.get("device_idle"), bool) else 90,
        "web_decoy": s.get("web_decoy") if isinstance(s.get("web_decoy"), bool) else True,
    }


def user_prefs(data: Any) -> dict[str, Any]:
    """Design choice of one Home Assistant user (theme/style); unknown values are dropped."""
    d = data if isinstance(data, dict) else {}
    out = {}
    if d.get("theme") in THEME_DEFAULTS:
        out["theme"] = d["theme"]
    if d.get("style") in STYLES:
        out["style"] = d["style"]
    return out


def default_mode(platform: str | None, legacy_excluded: bool = False) -> str:
    if legacy_excluded or (platform or "") in OFF_PLATFORMS:
        return "off"
    return DEFAULT_MODE


def mode_of(settings: dict[str, Any], entity: str, platform: str | None, legacy_excluded: bool = False) -> str:
    mode = (settings.get("modes") or {}).get(entity)
    return mode if mode in MODES else default_mode(platform, legacy_excluded)


def ordered(entities: list[str], labels: dict[str, str], order: list[str]) -> list[str]:
    """Saved order first; new lists after it – shopping lists first, then alphabetical."""
    pos = {e: i for i, e in enumerate(order)}

    def key(entity: str) -> tuple[Any, ...]:
        if entity in pos:
            return (0, pos[entity], "")
        label = unicodedata.normalize("NFD", labels.get(entity, entity).casefold())
        label = "".join(c for c in label if not unicodedata.combining(c))
        shop = any(w in label for w in FIRST_WORDS)
        return (1, 0 if shop else 1, label)

    return sorted(entities, key=key)


def clean(data: Any, known: set[str]) -> dict[str, Any]:
    """Validate settings sent from the panel: only known lists, only known modes, bounded sizes."""
    data = data if isinstance(data, dict) else {}
    modes_in = data.get("modes") if isinstance(data.get("modes"), dict) else {}
    modes = {e: m for e, m in modes_in.items() if e in known and m in MODES}
    order_in = data.get("order") if isinstance(data.get("order"), list) else []
    order: list[str] = []
    for e in order_in:
        if e in known and e not in order:
            order.append(e)
    try:
        maxc = int(data.get("max_categories"))
    except (TypeError, ValueError):
        maxc = 10
    if maxc not in MAX_CHOICES:
        maxc = min(MAX_CHOICES, key=lambda c: abs(c - maxc))
    return {"modes": modes, "order": order[:500], "max_categories": maxc, **display(data)}

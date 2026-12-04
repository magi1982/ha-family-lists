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


def default_mode(platform: str | None, legacy_excluded: bool = False) -> str:
    if legacy_excluded or (platform or "") in OFF_PLATFORMS:
        return "off"
    return DEFAULT_MODE


def mode_of(settings: dict, entity: str, platform: str | None, legacy_excluded: bool = False) -> str:
    mode = (settings.get("modes") or {}).get(entity)
    return mode if mode in MODES else default_mode(platform, legacy_excluded)


def ordered(entities: list[str], labels: dict[str, str], order: list[str]) -> list[str]:
    """Saved order first; new lists after it – shopping lists first, then alphabetical."""
    pos = {e: i for i, e in enumerate(order)}

    def key(entity: str) -> tuple:
        if entity in pos:
            return (0, pos[entity], "")
        label = unicodedata.normalize("NFD", labels.get(entity, entity).casefold())
        label = "".join(c for c in label if not unicodedata.combining(c))
        shop = any(w in label for w in FIRST_WORDS)
        return (1, 0 if shop else 1, label)

    return sorted(entities, key=key)


def clean(data: Any, known: set[str]) -> dict:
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
    return {"modes": modes, "order": order[:500], "max_categories": maxc}

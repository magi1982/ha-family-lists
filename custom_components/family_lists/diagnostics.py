"""Diagnostics: counts and settings only – no keys, no tokens, no URL, no list contents."""
from __future__ import annotations

from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.core import HomeAssistant

from . import FamilyListsConfigEntry
from .const import (
    CONF_CF_CLIENT_ID,
    CONF_EXCLUDED,
    CONF_PAIR_USERS,
    CONF_WEB_URL,
    SECRET_OPTIONS,
)

# pair_users holds Home Assistant user ids: only the count goes into the file
REDACT = {*SECRET_OPTIONS, CONF_CF_CLIENT_ID, CONF_WEB_URL, CONF_EXCLUDED, CONF_PAIR_USERS}


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: FamilyListsConfigEntry) -> dict[str, Any]:
    manager = entry.runtime_data
    return {
        "options": async_redact_data(dict(entry.options), REDACT),
        "lists": len(manager.entities()),
        "excluded": len(manager.excluded),
        "pair_users": len(entry.options.get(CONF_PAIR_USERS) or []),
        "categories_per_list": [len(lst.get("categories", [])) for lst in manager.data["lists"].values()],
        "web_ids": {"lists": len(manager.ids.lists), "items": len(manager.ids.items)},
        "sync": {**manager.sync.status(), "items_updated": manager.sync.applied_total} if manager.sync else {},
    }

"""A Home Assistant with two fake to-do lists; the panel and card registration is replaced (no frontend package)."""

from __future__ import annotations

from collections.abc import Generator
from typing import Any
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.family_lists.const import (
    CONF_EXCLUDED,
    CONF_INTERVAL,
    CONF_MAX_CATEGORIES,
    CONF_WEB_ENABLED,
    DOMAIN,
)

ITEMS: dict[str, list[dict[str, Any]]] = {
    "todo.einkauf": [
        {"uid": "u1", "summary": "Milch", "status": "needs_action"},
        {"uid": "u2", "summary": "Äpfel", "status": "needs_action"},
        {"uid": "u3", "summary": "Brot", "status": "completed"},
    ],
    "todo.baumarkt": [{"uid": "b1", "summary": "Schrauben", "status": "needs_action"}],
}


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: Any) -> None:
    """Load the integration from custom_components."""


@pytest.fixture(autouse=True)
def no_frontend_package(hass: HomeAssistant) -> None:
    """The test environment has no frontend package: count frontend and panel_custom as set up."""
    hass.config.components.update({"frontend", "panel_custom"})


@pytest.fixture(autouse=True)
def frontend() -> Generator[dict[str, MagicMock]]:
    with (
        patch("homeassistant.components.panel_custom.async_register_panel", AsyncMock()) as panel,
        patch("homeassistant.components.frontend.add_extra_js_url") as add_js,
        patch("homeassistant.components.frontend.async_remove_panel") as remove_panel,
        patch("homeassistant.components.frontend.remove_extra_js_url") as remove_js,
    ):
        yield {"panel": panel, "add_js": add_js, "remove_panel": remove_panel, "remove_js": remove_js}


@pytest.fixture
def todo_calls(hass: HomeAssistant) -> list[ServiceCall]:
    """Two to-do lists answered by fake services (no real to-do integration needed)."""
    calls: list[ServiceCall] = []
    hass.states.async_set("todo.einkauf", "2", {"friendly_name": "Einkauf"})
    hass.states.async_set("todo.baumarkt", "1", {"friendly_name": "Baumarkt", "icon": "mdi:hammer"})

    async def get_items(call: ServiceCall) -> dict[str, Any]:
        ids = call.data["entity_id"]
        ids = ids if isinstance(ids, list) else [ids]
        return {e: {"items": ITEMS.get(e, [])} for e in ids}

    async def update_item(call: ServiceCall) -> None:
        calls.append(call)

    hass.services.async_register("todo", "get_items", get_items, supports_response=SupportsResponse.ONLY)
    hass.services.async_register("todo", "update_item", update_item)
    return calls


@pytest.fixture
async def http(hass: HomeAssistant) -> None:
    assert await async_setup_component(hass, "http", {})


@pytest.fixture
def entry(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Family Lists",
        unique_id=DOMAIN,
        options={CONF_EXCLUDED: [], CONF_MAX_CATEGORIES: 10, CONF_WEB_ENABLED: False, CONF_INTERVAL: 60},
    )
    entry.add_to_hass(hass)
    return entry


@pytest.fixture
async def loaded(
    hass: HomeAssistant, http: None, frontend: dict[str, MagicMock], todo_calls: list[ServiceCall], entry: MockConfigEntry
) -> MockConfigEntry:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry

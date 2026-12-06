"""The panel API (websocket commands)."""

from __future__ import annotations

from typing import Any
from unittest.mock import AsyncMock, patch

from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.family_lists import protocol
from custom_components.family_lists.const import (
    CONF_KEY_REQ,
    CONF_KEY_RES,
    CONF_WEB_ENABLED,
    CONF_WEB_URL,
)
from custom_components.family_lists.sync import SyncError


async def _send(client: Any, msg: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(msg)
    return await client.receive_json()


async def test_subscribe_and_actions(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    client = await hass_ws_client(hass)
    await loaded.runtime_data.async_refresh_all()
    res = await _send(client, {"type": "family_lists/subscribe"})
    assert res["success"]
    event = await client.receive_json()
    assert event["event"]["admin"] is True
    lists = event["event"]["lists"]
    other = lists[0]["categories"][-1]["id"]
    for msg in (
        {"type": "family_lists/assign", "list_id": "todo.einkauf", "item": "Milch", "category_id": other},
        {"type": "family_lists/categories", "list_id": "todo.einkauf", "categories": [{"name": "Obst", "icon": "mdi:apple"}]},
        {"type": "family_lists/store_order", "list_id": "todo.einkauf"},
        {"type": "family_lists/user_prefs", "theme": "dark"},
        {"type": "family_lists/hide_done", "list_id": "todo.einkauf", "uids": ["u3"]},
        {"type": "family_lists/optimize", "list_id": "todo.einkauf"},
        {"type": "family_lists/settings", "modes": {"todo.baumarkt": "ha"}, "order": [], "max_categories": 10},
    ):
        await client.send_json_auto_id(msg)
        while True:  # skip subscription events
            reply = await client.receive_json()
            if reply.get("type") == "result":
                break
        assert reply["success"], (msg, reply)


async def test_unknown_list(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    client = await hass_ws_client(hass)
    for msg in (
        {"type": "family_lists/assign", "list_id": "todo.nope", "item": "x", "category_id": "other"},
        {"type": "family_lists/categories", "list_id": "todo.nope", "categories": []},
        {"type": "family_lists/store_order", "list_id": "todo.nope"},
        {"type": "family_lists/hide_done", "list_id": "todo.nope", "uids": ["a"]},
        {"type": "family_lists/optimize", "list_id": "todo.nope"},
    ):
        reply = await _send(client, msg)
        assert not reply["success"]


async def test_web_commands_without_web_page(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    client = await hass_ws_client(hass)
    for msg in ({"type": "family_lists/sync_now"}, {"type": "family_lists/pair", "name": "Phone"}, {"type": "family_lists/devices"}):
        reply = await _send(client, msg)
        assert reply["error"]["code"] == "not_found"


async def test_web_commands(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    hass.config_entries.async_update_entry(
        loaded,
        options={**loaded.options, CONF_WEB_ENABLED: True, CONF_WEB_URL: "https://lists.example.org",
                 CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key()},
    )
    await hass.async_block_till_done()
    sync = loaded.runtime_data.sync
    client = await hass_ws_client(hass)
    with patch.object(type(sync), "async_run", AsyncMock()):
        reply = await _send(client, {"type": "family_lists/sync_now"})
    assert reply["success"]
    device = {"id": protocol.new_id(), "name": "Phone", "created": 1, "seen": 2}
    with patch.object(type(sync), "async_auth", AsyncMock(return_value=[device])):
        reply = await _send(client, {"type": "family_lists/devices", "remove": []})
        assert reply["result"]["devices"] == [device]
    with patch.object(type(sync), "async_new_pairing", AsyncMock(return_value={"url": "https://lists.example.org/#c=1", "code": "123456"})):
        reply = await _send(client, {"type": "family_lists/pair", "name": "Phone"})
        assert reply["result"]["qr"]
    with patch.object(type(sync), "async_new_pairing", AsyncMock(side_effect=SyncError("network"))):
        reply = await _send(client, {"type": "family_lists/pair", "name": "Phone"})
        assert reply["error"]["code"] == "sync_failed"
    with patch.object(type(sync), "async_auth", AsyncMock(side_effect=SyncError("network"))):
        reply = await _send(client, {"type": "family_lists/devices", "remove": "all"})
        assert reply["error"]["code"] == "sync_failed"


async def test_not_loaded(hass: HomeAssistant, hass_ws_client: Any, loaded: MockConfigEntry) -> None:
    assert await hass.config_entries.async_unload(loaded.entry_id)
    client = await hass_ws_client(hass)
    for msg in ({"type": "family_lists/subscribe"}, {"type": "family_lists/user_prefs"},
                {"type": "family_lists/settings", "modes": {}, "order": [], "max_categories": 10}):
        reply = await _send(client, msg)
        assert not reply["success"]

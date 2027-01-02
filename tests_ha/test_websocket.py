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
    CONF_PAIR_USERS,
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
    assert event["event"]["can_pair"] is True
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


async def test_pair_needs_admin(
    hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any, hass_admin_user: Any
) -> None:
    hass.config_entries.async_update_entry(
        loaded,
        options={**loaded.options, CONF_WEB_ENABLED: True, CONF_WEB_URL: "https://lists.example.org",
                 CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key()},
    )
    await hass.async_block_till_done()
    hass_admin_user.groups = []  # a normal family member
    client = await hass_ws_client(hass)
    sync = loaded.runtime_data.sync
    with patch.object(type(sync), "async_new_pairing", AsyncMock()) as new_pairing:
        reply = await _send(client, {"type": "family_lists/pair", "name": "Phone"})
    assert reply["error"]["code"] == "unauthorized"
    new_pairing.assert_not_called()


async def test_cooldown_for_optimize_and_sync_now(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    hass.config_entries.async_update_entry(
        loaded,
        options={**loaded.options, CONF_WEB_ENABLED: True, CONF_WEB_URL: "https://lists.example.org",
                 CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key()},
    )
    await hass.async_block_till_done()
    manager = loaded.runtime_data
    client = await hass_ws_client(hass)

    async def result(msg: dict[str, Any]) -> dict[str, Any]:
        await client.send_json_auto_id(msg)
        while True:  # skip subscription events
            reply = await client.receive_json()
            if reply.get("type") == "result":
                return reply

    with patch.object(type(manager.sync), "async_run", AsyncMock()):
        assert (await result({"type": "family_lists/sync_now"}))["success"]
        assert (await result({"type": "family_lists/sync_now"}))["error"]["code"] == "cooldown"
        assert (await result({"type": "family_lists/optimize", "list_id": "todo.einkauf"}))["success"]
        assert (await result({"type": "family_lists/optimize", "list_id": "todo.einkauf"}))["error"]["code"] == "cooldown"
        assert (await result({"type": "family_lists/optimize", "list_id": "todo.baumarkt"}))["success"], "per list"
        manager._last_action = {k: v - 31 for k, v in manager._last_action.items()}  # 31 seconds later
        assert (await result({"type": "family_lists/sync_now"}))["success"]
        assert (await result({"type": "family_lists/optimize", "list_id": "todo.einkauf"}))["success"]
    await hass.async_block_till_done()


def test_allow_cooldown() -> None:
    from custom_components.family_lists.manager import FamilyLists

    manager = FamilyLists.__new__(FamilyLists)
    manager._last_action = {}
    assert manager.allow("a", 30)
    assert not manager.allow("a", 30)
    assert manager.allow("b", 30)
    manager._last_action["a"] -= 31
    assert manager.allow("a", 30)


async def _web_on(hass: HomeAssistant, entry: MockConfigEntry, **extra: Any) -> None:
    hass.config_entries.async_update_entry(
        entry,
        options={**entry.options, CONF_WEB_ENABLED: True, CONF_WEB_URL: "https://lists.example.org",
                 CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key(), **extra},
    )
    await hass.async_block_till_done()


async def _can_pair(client: Any) -> bool:
    res = await _send(client, {"type": "family_lists/subscribe"})
    assert res["success"]
    event = await client.receive_json()
    return bool(event["event"]["can_pair"])


async def test_pair_allowed_for_chosen_user(
    hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any, hass_admin_user: Any
) -> None:
    """The family tablet (no admin) may pair when an admin chose it; removing devices stays admin-only."""
    hass_admin_user.groups = []  # the tablet user
    await _web_on(hass, loaded, **{CONF_PAIR_USERS: [hass_admin_user.id]})
    client = await hass_ws_client(hass)
    assert await _can_pair(client) is True
    sync = loaded.runtime_data.sync
    pairing = {"url": "https://lists.example.org/#c=1", "code": "123456", "exp": 1}
    with patch.object(type(sync), "async_new_pairing", AsyncMock(return_value=pairing)):
        reply = await _send(client, {"type": "family_lists/pair", "name": "Kid"})
    assert reply["success"] and reply["result"]["code"] == "123456" and reply["result"]["qr"]
    with patch.object(type(sync), "async_auth", AsyncMock()) as auth:
        reply = await _send(client, {"type": "family_lists/devices", "remove": "all"})
    assert reply["error"]["code"] == "unauthorized"
    auth.assert_not_called()


async def test_pair_other_users_not_allowed(
    hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any, hass_admin_user: Any
) -> None:
    hass_admin_user.groups = []
    await _web_on(hass, loaded, **{CONF_PAIR_USERS: ["someone-else", 42]})
    client = await hass_ws_client(hass)
    assert await _can_pair(client) is False
    sync = loaded.runtime_data.sync
    with patch.object(type(sync), "async_new_pairing", AsyncMock()) as new_pairing:
        reply = await _send(client, {"type": "family_lists/pair", "name": "Kid"})
    assert reply["error"]["code"] == "unauthorized"
    new_pairing.assert_not_called()


async def test_admin_can_pair_without_list(hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any) -> None:
    await _web_on(hass, loaded)
    client = await hass_ws_client(hass)
    assert await _can_pair(client) is True
    sync = loaded.runtime_data.sync
    pairing = {"url": "https://lists.example.org/#c=1", "code": "654321", "exp": 1}
    with patch.object(type(sync), "async_new_pairing", AsyncMock(return_value=pairing)):
        reply = await _send(client, {"type": "family_lists/pair", "name": "Tablet"})
    assert reply["success"] and reply["result"]["code"] == "654321"


async def test_list_rights_of_home_assistant(
    hass: HomeAssistant, loaded: MockConfigEntry, hass_ws_client: Any, hass_read_only_access_token: str, hass_read_only_user: Any
) -> None:
    """A user who may only read cannot sort; a user without the list does not even see it."""
    client = await hass_ws_client(hass, hass_read_only_access_token)
    for msg in ({"type": "family_lists/optimize"}, {"type": "family_lists/assign", "item": "Milch", "category_id": "other"},
                {"type": "family_lists/categories", "categories": []}, {"type": "family_lists/store_order"},
                {"type": "family_lists/hide_done", "uids": ["u3"]}):
        res = await _send(client, {**msg, "list_id": "todo.einkauf"})
        assert not res["success"] and res["error"]["code"] == "unauthorized", msg
    hass_read_only_user.mock_policy({"entities": {"entity_ids": {"todo.baumarkt": {"read": True}}}})
    assert (await _send(client, {"type": "family_lists/subscribe"}))["success"]
    event = (await client.receive_json())["event"]
    assert [row["id"] for row in event["lists"]] == ["todo.baumarkt"]
    assert [row["id"] for row in event["settings"]["lists"]] == ["todo.baumarkt"]

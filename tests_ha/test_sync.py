"""The web sync: rounds, ticked items coming back, errors, reauthentication and the HTTP layer."""

from __future__ import annotations

import json
from typing import Any
from unittest.mock import AsyncMock, patch

import aiohttp
from homeassistant.core import HomeAssistant, ServiceCall
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker

from custom_components.family_lists import protocol
from custom_components.family_lists.const import (
    CONF_CF_CLIENT_ID,
    CONF_CF_CLIENT_SECRET,
    CONF_KEY_REQ,
    CONF_KEY_RES,
    CONF_WEB_ENABLED,
    CONF_WEB_URL,
    DOMAIN,
)
from custom_components.family_lists.sync import (
    PATH_AUTH,
    PATH_CHANGES,
    PATH_LISTS,
    SyncError,
    web_config,
)

from .conftest import ITEMS

URL = "https://lists.example.org"


async def _web(hass: HomeAssistant, entry: MockConfigEntry, **extra: Any) -> Any:
    hass.config_entries.async_update_entry(
        entry,
        options={**entry.options, CONF_WEB_ENABLED: True, CONF_WEB_URL: URL,
                 CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key(), **extra},
    )
    await hass.async_block_till_done()
    return entry.runtime_data.sync


def test_web_config_checks_everything() -> None:
    keys = {CONF_KEY_REQ: protocol.new_key(), CONF_KEY_RES: protocol.new_key()}
    assert web_config({}) is None
    assert web_config({CONF_WEB_ENABLED: True, CONF_WEB_URL: "nope", **keys}) is None
    assert web_config({CONF_WEB_ENABLED: True, CONF_WEB_URL: URL, CONF_CF_CLIENT_ID: "x", **keys}) is None
    assert web_config({CONF_WEB_ENABLED: True, CONF_WEB_URL: URL}) is None
    assert web_config({CONF_WEB_ENABLED: True, CONF_WEB_URL: URL, "interval": "x", **keys}) is not None


async def test_round_uploads_and_applies_ticks(hass: HomeAssistant, loaded: MockConfigEntry, todo_calls: list[ServiceCall]) -> None:
    sync = await _web(hass, loaded)
    manager = loaded.runtime_data
    await manager.async_web_lists()
    snapshot = protocol.build_snapshot(await manager.async_web_lists(), manager.ids)
    item_id = next(i["id"] for lst in snapshot["lists"] for i in lst["items"])
    answers = {
        PATH_AUTH: json.dumps({"v": 1, "devices": []}).encode(),
        PATH_LISTS: b'{"v":1,"rev":1}',
        PATH_CHANGES: json.dumps({"v": 1, "done": [item_id], "undone": []}).encode(),
    }

    async def fake(method: str, path: str, body: bytes) -> bytes:
        return answers[path]

    with patch.object(sync, "_request", side_effect=fake):
        await sync.async_run()
    assert sync.state == "ok"
    assert todo_calls and todo_calls[0].data["status"] in ("completed", "needs_action")
    assert sync.applied_total >= 0


async def test_errors_and_recovery(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    sync = await _web(hass, loaded)
    for exc in (SyncError("timeout"), protocol.ProtocolError("schema"), RuntimeError("boom")):
        with patch.object(sync, "_round", AsyncMock(side_effect=exc)):
            await sync.async_run()
        assert sync.state == "error"
    with patch.object(sync, "_round", AsyncMock(return_value=0)):
        await sync.async_run()
    assert sync.state == "ok" and sync.last_error is None


async def test_access_token_refused_starts_reauth(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    sync = await _web(hass, loaded, **{CONF_CF_CLIENT_ID: "id", CONF_CF_CLIENT_SECRET: "secret"})
    assert sync.access_mode
    with patch.object(sync, "_round", AsyncMock(side_effect=SyncError("http_403"))):
        await sync.async_run()
        await sync.async_run()
    await hass.async_block_till_done()
    flows = [f for f in hass.config_entries.flow.async_progress() if f["handler"] == DOMAIN]
    assert len(flows) == 1 and flows[0]["context"]["source"] == "reauth"
    try:
        await sync.async_auth()
    except SyncError as err:
        assert str(err) == "access_mode"


async def test_http_layer(hass: HomeAssistant, loaded: MockConfigEntry, aioclient_mock: AiohttpClientMocker) -> None:
    sync = await _web(hass, loaded, **{CONF_CF_CLIENT_ID: "id", CONF_CF_CLIENT_SECRET: "secret"})
    with patch("custom_components.family_lists.sync.protocol.verify_response"):
        aioclient_mock.get(URL + PATH_CHANGES, text='{"v":1,"done":[],"undone":[]}')
        assert await sync._request("GET", PATH_CHANGES, b"") == b'{"v":1,"done":[],"undone":[]}'
        aioclient_mock.clear_requests()
        for kwargs, code in (({"status": 302}, "redirect"), ({"status": 500}, "http_500"),
                             ({"exc": TimeoutError()}, "timeout"), ({"exc": aiohttp.ClientError()}, "network")):
            aioclient_mock.clear_requests()
            aioclient_mock.put(URL + PATH_LISTS, **kwargs)
            try:
                await sync._request("PUT", PATH_LISTS, b"{}")
            except SyncError as err:
                assert str(err) == code
            else:
                raise AssertionError(code)
    aioclient_mock.clear_requests()
    aioclient_mock.get(URL + PATH_CHANGES, text="{}")
    try:
        await sync._request("GET", PATH_CHANGES, b"")  # unsigned answer
    except SyncError as err:
        assert str(err).startswith("response_")


async def test_pairing_and_devices(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    sync = await _web(hass, loaded)
    with patch.object(sync, "_request", AsyncMock(return_value=b'{"v":1,"devices":[]}')):
        res = await sync.async_new_pairing("Phone")
        assert res["url"].startswith(URL)
        assert await sync.async_auth(remove="all") == []
    with patch.object(sync, "_request", AsyncMock(return_value=b"nonsense")):
        try:
            await sync.async_auth()
        except SyncError as err:
            assert str(err).startswith("response_")


async def test_switching_off_empties_the_page(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    await _web(hass, loaded)
    sent: list[tuple[str, dict[str, Any]]] = []

    async def fake(_hass: HomeAssistant, _cfg: dict[str, Any], method: str, path: str, body: bytes) -> bytes:
        sent.append((path, json.loads(body)))
        return b'{"v":1,"rev":2}' if path == PATH_LISTS else b'{"v":1,"devices":[]}'

    with patch("custom_components.family_lists.sync.signed_request", side_effect=fake):
        hass.config_entries.async_update_entry(loaded, options={**loaded.options, "interval": 120})
        await hass.async_block_till_done()
        assert not sent  # the same page: nothing is removed
        hass.config_entries.async_update_entry(loaded, options={**loaded.options, CONF_WEB_ENABLED: False})
        await hass.async_block_till_done()
    assert [p for p, _ in sent] == [PATH_LISTS, PATH_AUTH]
    assert sent[0][1]["lists"] == [] and sent[1][1]["remove"] == "all"
    assert loaded.runtime_data.sync.cfg is None


async def test_remove_empties_the_page_and_survives_errors(hass: HomeAssistant, loaded: MockConfigEntry, caplog: Any) -> None:
    await _web(hass, loaded)
    with patch("custom_components.family_lists.sync.signed_request", side_effect=SyncError("network")) as req:
        assert await hass.config_entries.async_remove(loaded.entry_id)
        await hass.async_block_till_done()
    assert req.call_count == 1 and "Could not empty the web page (network)" in caplog.text


async def test_list_without_answer_keeps_ticks(hass: HomeAssistant, loaded: MockConfigEntry, todo_calls: list[ServiceCall]) -> None:
    """After a restart a list can be unavailable for a moment: no upload (the page would drop the ticks), ids stay."""
    sync = await _web(hass, loaded)
    manager = loaded.runtime_data
    await manager.async_save_settings({**manager.settings, "modes": {"todo.einkauf": "web", "todo.baumarkt": "web"}, "order": [], "max_categories": 10})
    protocol.build_snapshot(await manager.async_web_lists(), manager.ids)
    web_id = manager.ids.items["todo.einkauf|u1"]
    hass.states.async_set("todo.einkauf", "unavailable")
    paths: list[str] = []

    async def fake(method: str, path: str, body: bytes) -> bytes:
        paths.append(path)
        return {PATH_AUTH: b'{"v":1,"devices":[]}', PATH_LISTS: b'{"v":1,"rev":1}',
                PATH_CHANGES: json.dumps({"v": 1, "done": [web_id], "undone": []}).encode()}[path]

    with patch.object(sync, "_request", side_effect=fake):
        await sync.async_run()
        assert PATH_LISTS not in paths and not todo_calls
        assert manager.ids.items["todo.einkauf|u1"] == web_id
        sync._missing["todo.einkauf"] -= 1000  # still gone after the grace time: show the other lists
        await sync.async_run()
        assert PATH_LISTS in paths and manager.ids.items["todo.einkauf|u1"] == web_id
        hass.states.async_set("todo.einkauf", "2", {"friendly_name": "Einkauf"})
        await sync.async_run()
    assert todo_calls and todo_calls[0].data["item"] == "u1" and not sync._missing


async def test_each_list_has_its_own_waiting_time(hass: HomeAssistant, loaded: MockConfigEntry, todo_calls: list[ServiceCall]) -> None:
    """One list is gone for good: another one that fails for a moment still keeps its ticks. A tick is done only once."""
    sync = await _web(hass, loaded)
    manager = loaded.runtime_data
    await manager.async_save_settings({**manager.settings, "modes": {"todo.einkauf": "web", "todo.baumarkt": "web"}, "order": [], "max_categories": 10})
    protocol.build_snapshot(await manager.async_web_lists(), manager.ids)
    web_id = manager.ids.items["todo.einkauf|u1"]
    paths: list[str] = []

    async def fake(method: str, path: str, body: bytes) -> bytes:
        paths.append(path)
        return {PATH_AUTH: b'{"v":1,"devices":[]}', PATH_LISTS: b'{"v":1,"rev":1}',
                PATH_CHANGES: json.dumps({"v": 1, "done": ticks, "undone": []}).encode()}[path]

    ticks = [web_id]
    hass.states.async_set("todo.baumarkt", "unavailable")
    with patch.object(sync, "_request", side_effect=fake):
        await sync.async_run()  # waits for baumarkt, but applies the tick
        await sync.async_run()  # the page reports it again
        assert PATH_LISTS not in paths and len(todo_calls) == 1
        ticks.clear()  # taken back on the phone: the page sends nothing for it any more
        hass.states.async_set("todo.baumarkt", "1")  # even when the list is back right now
        with patch.dict(ITEMS, {"todo.einkauf": [{"uid": "u1", "summary": "Milch", "status": "completed"}]}):
            await sync.async_run()
            assert PATH_LISTS not in paths
        hass.states.async_set("todo.baumarkt", "unavailable")
        await sync.async_run()
        assert [c.data["status"] for c in todo_calls] == ["completed", "needs_action"] and not sync._applied
        ticks.append(web_id)
        sync._missing["todo.baumarkt"] -= 1000
        hass.states.async_set("todo.einkauf", "unavailable")
        await sync.async_run()
        assert PATH_LISTS not in paths


async def test_nothing_is_uploaded_after_the_removal(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    """A round that is still running must not fill the page again."""
    import asyncio

    sync = await _web(hass, loaded)
    go, sent = asyncio.Event(), []

    async def slow() -> list[dict[str, Any]]:
        await go.wait()
        return []

    async def fake(_hass: HomeAssistant, _cfg: dict[str, Any], method: str, path: str, body: bytes) -> bytes:
        sent.append((path, json.loads(body) if body else None))
        return b'{"v":1,"rev":2}' if path == PATH_LISTS else b'{"v":1,"devices":[]}'

    with patch("custom_components.family_lists.sync.signed_request", side_effect=fake), patch.object(
        loaded.runtime_data, "async_web_lists", side_effect=slow
    ):
        running = hass.async_create_task(sync.async_run())
        await asyncio.sleep(0)
        removal = hass.async_create_task(hass.config_entries.async_remove(loaded.entry_id))
        await asyncio.sleep(0)
        go.set()
        await asyncio.gather(running, removal)
    lists = [body for path, body in sent if path == PATH_LISTS]
    assert len(lists) == 1 and lists[0]["lists"] == []

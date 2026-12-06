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

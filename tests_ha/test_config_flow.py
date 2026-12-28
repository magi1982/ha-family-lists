"""Setup, options (lists, web page, pairing, keys) and renewing the Cloudflare Access token."""

from __future__ import annotations

from typing import Any
from unittest.mock import patch

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.family_lists import protocol
from custom_components.family_lists.const import (
    CONF_AI_TASK,
    CONF_CF_CLIENT_ID,
    CONF_CF_CLIENT_SECRET,
    CONF_INTERVAL,
    CONF_KEY_REQ,
    CONF_KEY_RES,
    CONF_PAIR_USERS,
    CONF_WEB_ENABLED,
    CONF_WEB_URL,
    DOMAIN,
)

URL = "https://lists.example.org"


async def test_user_creates_the_entry(hass: HomeAssistant) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    with patch("custom_components.family_lists.async_setup_entry", return_value=True):
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["options"][CONF_WEB_ENABLED] is False


async def test_only_one_entry(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.ABORT


async def _menu(hass: HomeAssistant, entry: MockConfigEntry, step: str) -> dict[str, Any]:
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.MENU
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": step})
    return result


async def test_options_ai_task(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    result = await _menu(hass, entry, "lists")
    result = await hass.config_entries.options.async_configure(result["flow_id"], {CONF_AI_TASK: "ai_task.helper"})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_AI_TASK] == "ai_task.helper"
    result = await _menu(hass, entry, "lists")
    result = await hass.config_entries.options.async_configure(result["flow_id"], {})
    assert CONF_AI_TASK not in entry.options


async def test_web_page_on_creates_keys(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    result = await _menu(hass, entry, "web")
    assert result["step_id"] == "web"
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_WEB_ENABLED: True, CONF_WEB_URL: URL, CONF_INTERVAL: 60}
    )
    assert result["step_id"] == "show_keys"
    keys = result["description_placeholders"]
    result = await hass.config_entries.options.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_KEY_REQ] == keys["key_request"]
    assert protocol.valid_key(entry.options[CONF_KEY_RES])
    # second time: keys exist, no keys step
    result = await _menu(hass, entry, "web")
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_WEB_ENABLED: True, CONF_WEB_URL: URL, CONF_INTERVAL: 90}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_INTERVAL] == 90


async def test_web_page_errors(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    result = await _menu(hass, entry, "web")
    flow = result["flow_id"]
    result = await hass.config_entries.options.async_configure(flow, {CONF_WEB_ENABLED: True, CONF_INTERVAL: 60})
    assert result["errors"] == {CONF_WEB_URL: "required"}
    result = await hass.config_entries.options.async_configure(flow, {CONF_WEB_ENABLED: True, CONF_WEB_URL: "http://x", CONF_INTERVAL: 60})
    assert result["errors"] == {CONF_WEB_URL: "invalid_url"}
    result = await hass.config_entries.options.async_configure(
        flow, {CONF_WEB_ENABLED: False, CONF_WEB_URL: URL, CONF_CF_CLIENT_ID: "id", CONF_INTERVAL: 60}
    )
    assert result["errors"] == {CONF_CF_CLIENT_SECRET: "required"}
    result = await hass.config_entries.options.async_configure(
        flow, {CONF_WEB_ENABLED: False, CONF_WEB_URL: URL, CONF_CF_CLIENT_SECRET: "s", CONF_INTERVAL: 60}
    )
    assert result["errors"] == {CONF_CF_CLIENT_ID: "required"}
    result = await hass.config_entries.options.async_configure(
        flow, {CONF_WEB_ENABLED: False, CONF_WEB_URL: URL, CONF_CF_CLIENT_ID: "i" * 201, CONF_CF_CLIENT_SECRET: "s", CONF_INTERVAL: 60}
    )
    assert result["errors"] == {"base": "too_long"}
    result = await hass.config_entries.options.async_configure(
        flow, {CONF_WEB_ENABLED: False, CONF_WEB_URL: URL, CONF_CF_CLIENT_ID: "id", CONF_CF_CLIENT_SECRET: "s", "clear_token": True, CONF_INTERVAL: 60}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_CF_CLIENT_ID] == ""


async def test_pairing_allowed_for(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    tablet = await hass.auth.async_create_user("Tablet")
    kid = await hass.auth.async_create_user("Kid")
    gone = await hass.auth.async_create_user("Old tablet")
    await hass.auth.async_update_user(gone, is_active=False)
    system = await hass.auth.async_create_system_user("Helper")
    result = await _menu(hass, entry, "pairing")
    assert result["step_id"] == "pairing"
    offered = {o["value"] for o in result["data_schema"].schema[CONF_PAIR_USERS].config["options"]}
    assert {tablet.id, kid.id} <= offered
    assert gone.id not in offered and system.id not in offered  # only active people
    result = await hass.config_entries.options.async_configure(result["flow_id"], {CONF_PAIR_USERS: [tablet.id]})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options[CONF_PAIR_USERS] == [tablet.id]
    # the form shows the stored choice; empty = admins only
    result = await _menu(hass, entry, "pairing")
    key = next(k for k in result["data_schema"].schema if k == CONF_PAIR_USERS)
    assert key.description == {"suggested_value": [tablet.id]}
    result = await hass.config_entries.options.async_configure(result["flow_id"], {})
    assert entry.options[CONF_PAIR_USERS] == []


async def test_pairing_allowed_for_is_checked_on_the_server(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    users = [await hass.auth.async_create_user(f"Tablet {i}") for i in range(21)]
    result = await _menu(hass, entry, "pairing")
    flow = hass.config_entries.options._progress[result["flow_id"]]
    for bad in (["not-a-user"], [123], ["x" * 65], "abc", [users[0].id, ""]):
        result = await flow.async_step_pairing({CONF_PAIR_USERS: bad})
        assert result["errors"] == {CONF_PAIR_USERS: "unknown_user"}, bad
    result = await flow.async_step_pairing({CONF_PAIR_USERS: [u.id for u in users]})
    assert result["errors"] == {CONF_PAIR_USERS: "too_many"}
    assert CONF_PAIR_USERS not in entry.options


async def test_new_keys(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    result = await _menu(hass, entry, "keys")
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"confirm": False})
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "keys_unchanged"
    result = await _menu(hass, entry, "keys")
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"confirm": True})
    assert result["step_id"] == "show_keys"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {})
    assert protocol.valid_key(entry.options[CONF_KEY_REQ])


async def test_reauth(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    hass.config_entries.async_update_entry(entry, options={**entry.options, CONF_CF_CLIENT_ID: "old", CONF_CF_CLIENT_SECRET: "old"})
    result = await entry.start_reauth_flow(hass)
    assert result["step_id"] == "reauth_confirm"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_CF_CLIENT_ID: " ", CONF_CF_CLIENT_SECRET: " "})
    assert result["errors"] == {CONF_CF_CLIENT_ID: "required", CONF_CF_CLIENT_SECRET: "required"}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_CF_CLIENT_ID: "x" * 201, CONF_CF_CLIENT_SECRET: "s"})
    assert result["errors"] == {"base": "too_long"}
    with patch("custom_components.family_lists.async_setup_entry", return_value=True):
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_CF_CLIENT_ID: "new", CONF_CF_CLIENT_SECRET: "secret"})
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "reauth_successful"
    assert entry.options[CONF_CF_CLIENT_ID] == "new"
    assert entry.options[CONF_CF_CLIENT_SECRET] == "secret"

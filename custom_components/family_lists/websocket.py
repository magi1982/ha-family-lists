"""Websocket API for the panel. Ticking items off uses the normal to-do services of Home Assistant."""
from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .manager import FamilyLists

ENTITY = vol.All(str, vol.Length(min=6, max=255), vol.Match(r"^todo\.[a-z0-9_]+$"))
CAT_ID = vol.All(str, vol.Length(min=1, max=24), vol.Match(r"^[a-z0-9_]+$"))


def _manager(hass: HomeAssistant) -> FamilyLists | None:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry.runtime_data
    return None


@callback
def async_register(hass: HomeAssistant) -> None:
    for handler in (ws_subscribe, ws_optimize, ws_assign, ws_categories, ws_sync_now, ws_settings):
        websocket_api.async_register_command(hass, handler)


@websocket_api.websocket_command({vol.Required("type"): "family_lists/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "not loaded")
        return

    @callback
    def forward() -> None:
        connection.send_message(websocket_api.event_message(
            msg["id"], {**manager.snapshot(), "admin": bool(connection.user and connection.user.is_admin)}))

    connection.subscriptions[msg["id"]] = manager.add_listener(forward)
    connection.send_result(msg["id"])
    forward()


@websocket_api.websocket_command({vol.Required("type"): "family_lists/optimize", vol.Required("list_id"): ENTITY})
@websocket_api.async_response
async def ws_optimize(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    try:
        if manager is None:
            raise KeyError
        connection.send_result(msg["id"], {"started": await manager.async_optimize(msg["list_id"])})
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list")


@websocket_api.websocket_command({vol.Required("type"): "family_lists/assign", vol.Required("list_id"): ENTITY,
                                  vol.Required("item"): vol.All(str, vol.Length(min=1, max=255)),
                                  vol.Required("category_id"): CAT_ID})
@websocket_api.async_response
async def ws_assign(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    try:
        if manager is None:
            raise KeyError
        await manager.async_assign(msg["list_id"], msg["item"], msg["category_id"])
        connection.send_result(msg["id"])
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list or category")


@websocket_api.websocket_command({
    vol.Required("type"): "family_lists/categories", vol.Required("list_id"): ENTITY,
    vol.Required("categories"): vol.All([{vol.Optional("id"): vol.Any(None, CAT_ID),
                                         vol.Required("name"): vol.All(str, vol.Length(max=40)),
                                         vol.Optional("icon"): vol.All(str, vol.Length(max=64))}],
                                        vol.Length(max=25))})
@websocket_api.async_response
async def ws_categories(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    try:
        if manager is None:
            raise KeyError
        await manager.async_set_categories(msg["list_id"], msg["categories"])
        connection.send_result(msg["id"])
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list")


@websocket_api.websocket_command({vol.Required("type"): "family_lists/sync_now"})
@websocket_api.async_response
async def ws_sync_now(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    if manager is None or manager.sync is None or manager.sync.cfg is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "web sync off")
        return
    await manager.sync.async_run()
    connection.send_result(msg["id"], manager.sync.status())


@websocket_api.websocket_command({
    vol.Required("type"): "family_lists/settings",
    vol.Required("modes"): vol.All({ENTITY: vol.In(["off", "ha", "web"])}, vol.Length(max=500)),
    vol.Required("order"): vol.All([ENTITY], vol.Length(max=500)),
    vol.Required("max_categories"): vol.In([5, 10, 15, 20])})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Which lists are shown where and in which order. Admins only."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "not loaded")
        return
    await manager.async_save_settings({k: msg[k] for k in ("modes", "order", "max_categories")})
    connection.send_result(msg["id"])

"""Websocket API for the panel. Ticking items off uses the normal to-do services of Home Assistant."""
from __future__ import annotations

from typing import Any, cast

import voluptuous as vol
from homeassistant.auth.permissions.const import (
    CAT_ENTITIES,
    POLICY_CONTROL,
    POLICY_READ,
)
from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import Unauthorized

from . import listsettings, qrcodegen
from .const import DOMAIN
from .manager import FamilyLists
from .protocol import COLORS, MAX_DEVICE_NAME, is_id
from .sync import SyncError, WebSync

ENTITY = vol.All(str, vol.Length(min=6, max=255), vol.Match(r"^todo\.[a-z0-9_]+$"))
ERR_COOLDOWN = "cooldown"  # optimise / sync now again too soon (see ACTION_COOLDOWN)
CAT_ID = vol.All(str, vol.Length(min=1, max=24), vol.Match(r"^[a-z0-9_]+$"))


def _manager(hass: HomeAssistant) -> FamilyLists | None:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return cast(FamilyLists, entry.runtime_data)
    return None


@callback
def async_register(hass: HomeAssistant) -> None:
    for handler in (ws_subscribe, ws_optimize, ws_assign, ws_categories, ws_sync_now, ws_settings, ws_store_order,
                    ws_user_prefs, ws_pair, ws_devices, ws_hide_done):
        websocket_api.async_register_command(hass, handler)


def _may(connection: websocket_api.ActiveConnection, entity: str, policy: str) -> bool:
    """The rights that Home Assistant gives this user for the list (normal users may see and change every list)."""
    return bool(connection.user and connection.user.permissions.check_entity(entity, policy))


def _need(connection: websocket_api.ActiveConnection, entity: str) -> None:
    """Every user may sort lists, like in the to-do app. Only a user who may not change the list is refused."""
    if not _may(connection, entity, POLICY_CONTROL):
        raise Unauthorized(perm_category=CAT_ENTITIES, entity_id=entity, permission=POLICY_CONTROL)


@websocket_api.websocket_command({vol.Required("type"): "family_lists/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "not loaded")
        return

    @callback
    def forward() -> None:
        snap = manager.snapshot()
        snap["lists"] = [row for row in snap["lists"] if _may(connection, row["id"], POLICY_READ)]
        snap["settings"] = {**snap["settings"], "lists": [row for row in snap["settings"]["lists"] if _may(connection, row["id"], POLICY_READ)]}
        connection.send_message(websocket_api.event_message(
            msg["id"], {**snap, "admin": bool(connection.user and connection.user.is_admin),
                        "can_pair": manager.can_pair(connection.user),
                        "user_prefs": manager.user_prefs(connection.user.id if connection.user else None)}))

    connection.subscriptions[msg["id"]] = manager.add_listener(forward)
    connection.send_result(msg["id"])
    forward()


@websocket_api.websocket_command({vol.Required("type"): "family_lists/optimize", vol.Required("list_id"): ENTITY})
@websocket_api.async_response
async def ws_optimize(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    _need(connection, msg["list_id"])
    manager = _manager(hass)
    try:
        if manager is None or msg["list_id"] not in manager.entities():
            raise KeyError
        if not manager.allow(f"optimize:{msg['list_id']}"):
            connection.send_error(msg["id"], ERR_COOLDOWN, "please wait")
            return
        connection.send_result(msg["id"], {"started": await manager.async_optimize(msg["list_id"])})
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list")


@websocket_api.websocket_command({vol.Required("type"): "family_lists/assign", vol.Required("list_id"): ENTITY,
                                  vol.Required("item"): vol.All(str, vol.Length(min=1, max=255)),
                                  vol.Required("category_id"): CAT_ID})
@websocket_api.async_response
async def ws_assign(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    _need(connection, msg["list_id"])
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
                                         vol.Optional("icon"): vol.All(str, vol.Length(max=64)),
                                         vol.Optional("color"): vol.Any(None, "", vol.In(list(COLORS)))}],
                                        vol.Length(max=25))})
@websocket_api.async_response
async def ws_categories(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    _need(connection, msg["list_id"])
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
    if not manager.allow("sync_now"):
        connection.send_error(msg["id"], ERR_COOLDOWN, "please wait")
        return
    await manager.sync.async_run()
    connection.send_result(msg["id"], manager.sync.status())


@websocket_api.websocket_command({
    vol.Required("type"): "family_lists/settings",
    vol.Required("modes"): vol.All({ENTITY: vol.In(["off", "ha", "web"])}, vol.Length(max=500)),
    vol.Required("order"): vol.All([ENTITY], vol.Length(max=500)),
    vol.Required("max_categories"): vol.In([5, 10, 15, 20]),
    vol.Optional("store_order"): bool,
    vol.Optional("theme"): vol.In(list(listsettings.THEME_DEFAULTS)),
    vol.Optional("style"): vol.In(list(listsettings.STYLES)),
    vol.Optional("category_colors"): vol.In(list(listsettings.CAT_COLORS)),
    vol.Optional("hide_done_after"): vol.In(list(listsettings.HIDE_AFTER)),
    vol.Optional("device_idle"): vol.In(list(listsettings.DEVICE_IDLE)),
    vol.Optional("web_decoy"): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Which lists are shown where and in which order. Admins only."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "not loaded")
        return
    keys = ("modes", "order", "max_categories", "store_order", "theme", "style", "category_colors", "hide_done_after",
            "device_idle", "web_decoy")
    current = listsettings.display(manager.settings)
    await manager.async_save_settings({**current, **{k: msg[k] for k in keys if k in msg}})
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "family_lists/store_order", vol.Required("list_id"): ENTITY,
                                  vol.Optional("apply", default=False): bool,
                                  vol.Optional("reset_names", default=False): bool})
@websocket_api.async_response
async def ws_store_order(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Preview (apply=false) or apply the store order to one list."""
    _need(connection, msg["list_id"])
    manager = _manager(hass)
    try:
        if manager is None:
            raise KeyError
        connection.send_result(msg["id"], await manager.async_store_order(msg["list_id"], msg["apply"], msg["reset_names"]))
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list")


@websocket_api.websocket_command({vol.Required("type"): "family_lists/user_prefs",
                                  vol.Optional("theme"): vol.Any(None, vol.In(list(listsettings.THEME_DEFAULTS))),
                                  vol.Optional("style"): vol.Any(None, vol.In(list(listsettings.STYLES)))})
@websocket_api.async_response
async def ws_user_prefs(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The design a person chose with the picker (per Home Assistant user). Empty = back to the default."""
    manager = _manager(hass)
    if manager is None or connection.user is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "not loaded")
        return
    await manager.async_set_user_prefs(connection.user.id, {k: msg.get(k) for k in ("theme", "style")})
    connection.send_result(msg["id"])


def _qr(text: str) -> list[str]:
    """QR code as rows of "1"/"0" (made here in Home Assistant – no online QR service)."""
    code = qrcodegen.QrCode.encode_text(text, qrcodegen.QrCode.Ecc.MEDIUM)
    n = code.get_size()
    return ["".join("1" if code.get_module(x, y) else "0" for x in range(n)) for y in range(n)]


def _web(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> WebSync | None:
    manager = _manager(hass)
    if manager is None or manager.sync is None or manager.sync.cfg is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "web sync off")
        return None
    if manager.sync.access_mode:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_SUPPORTED, "cloudflare access")
        return None
    return manager.sync


@websocket_api.websocket_command({vol.Required("type"): "family_lists/pair",
                                  vol.Required("name"): vol.All(str, vol.Strip, vol.Length(min=1, max=MAX_DEVICE_NAME))})
@websocket_api.async_response
async def ws_pair(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """New one-time code for pairing a phone. A paired device can read every shared list for a long time, so only
    admins and the users an admin chose in the options ("Pairing allowed for", e.g. the family tablet) may do it.
    Removing devices stays admin-only (ws_devices).

    Only the HMAC of the code leaves the house.
    """
    manager = _manager(hass)
    if manager is not None and not manager.can_pair(connection.user):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "pairing not allowed for this user")
        return
    sync = _web(hass, connection, msg)
    if sync is None:
        return
    try:
        res = await sync.async_new_pairing(msg["name"])
    except SyncError as err:
        connection.send_error(msg["id"], "sync_failed", str(err))
        return
    connection.send_result(msg["id"], {**res, "qr": _qr(res["url"])})


@websocket_api.websocket_command({vol.Required("type"): "family_lists/devices",
                                  vol.Optional("remove", default=[]): vol.Any("all", vol.All([str], vol.Length(max=100)))})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_devices(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Paired devices (from the web page) and removing them. Admins only."""
    sync = _web(hass, connection, msg)
    if sync is None:
        return
    remove = msg["remove"] if msg["remove"] == "all" else [i for i in msg["remove"] if is_id(i)]
    try:
        connection.send_result(msg["id"], {"devices": await sync.async_auth(remove=remove)})
    except SyncError as err:
        connection.send_error(msg["id"], "sync_failed", str(err))


@websocket_api.websocket_command({vol.Required("type"): "family_lists/hide_done", vol.Required("list_id"): ENTITY,
                                  vol.Required("uids"): vol.All([vol.All(str, vol.Length(min=1, max=255))],
                                                                vol.Length(max=2000))})
@websocket_api.async_response
async def ws_hide_done(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Hide done items that the list could not delete (some lists, e.g. Alexa, keep completed items)."""
    _need(connection, msg["list_id"])
    manager = _manager(hass)
    try:
        if manager is None:
            raise KeyError
        connection.send_result(msg["id"], {"hidden": await manager.async_hide_done(msg["list_id"], msg["uids"])})
    except KeyError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "unknown list")

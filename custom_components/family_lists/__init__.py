"""Family Lists: smart, self-sorting to-do and shopping lists for Home Assistant, with an optional secure web page."""
from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from . import websocket
from .const import DOMAIN, PANEL_COMPONENT, PANEL_URL, STATIC_URL, STORAGE_VERSION
from .manager import FamilyLists
from .sync import WebSync, async_clear_web, web_config

PLATFORMS = [Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type FamilyListsConfigEntry = ConfigEntry[FamilyLists]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    websocket.async_register(hass)
    return True


async def _register_frontend(hass: HomeAssistant, manager: FamilyLists) -> None:
    root = hass.data.setdefault(DOMAIN, {})
    if not root.get("static"):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "frontend"), False)])
        root["static"] = True
    version = await hass.async_add_executor_job(_manifest_version)
    if root.get("card_url") is None:
        # dashboard card: loaded in every dashboard, no manual resource; the version keeps browsers from using old files
        root["card_url"] = card_url(version)
        frontend.add_extra_js_url(hass, root["card_url"])
    title = "Family Listen" if manager.lang == "de" else "Family Lists"
    await panel_custom.async_register_panel(
        hass, frontend_url_path=PANEL_URL, webcomponent_name=PANEL_COMPONENT,
        module_url=f"{STATIC_URL}/family-lists-panel.js?v={version}", sidebar_title=title,
        sidebar_icon="mdi:format-list-checks", require_admin=False, config={}, embed_iframe=False)


def card_url(version: str) -> str:
    return f"{STATIC_URL}/family-lists-card.js?v={version}"


def _manifest_version() -> str:
    import json
    return str(json.loads((Path(__file__).parent / "manifest.json").read_text(encoding="utf-8"))["version"])


async def async_setup_entry(hass: HomeAssistant, entry: FamilyListsConfigEntry) -> bool:
    manager = FamilyLists(hass, entry)
    await manager.async_load()
    sync = WebSync(hass, manager, dict(entry.options))
    manager.sync = sync
    entry.runtime_data = manager
    await _register_frontend(hass, manager)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    manager.async_start()
    sync.start()
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: FamilyListsConfigEntry) -> None:
    if entry.runtime_data.sync is not None:
        await entry.runtime_data.sync.async_close(dict(entry.options))
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: FamilyListsConfigEntry) -> bool:
    manager = entry.runtime_data
    if manager.sync is not None:
        await manager.sync.async_stop()
    ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    await manager.async_stop()
    frontend.async_remove_panel(hass, PANEL_URL)
    if url := hass.data.get(DOMAIN, {}).pop("card_url", None):
        frontend.remove_extra_js_url(hass, url)
    return ok


async def async_remove_entry(hass: HomeAssistant, entry: FamilyListsConfigEntry) -> None:
    """Delete the stored lists, categories and devices when the user deletes the integration. Also empties the web page."""
    if cfg := web_config(dict(entry.options)):
        await async_clear_web(hass, cfg)
    await Store(hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}").async_remove()

"""Diagnostic sensor: state of the web sync (off / waiting / ok / error)."""
from __future__ import annotations

from typing import TYPE_CHECKING, Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN, NAME

if TYPE_CHECKING:
    from . import FamilyListsConfigEntry
    from .sync import WebSync

STATES = ["off", "waiting", "ok", "error"]

# Push only: the sensor shows the state that the web sync reports; it never polls.
PARALLEL_UPDATES = 0


async def async_setup_entry(hass: HomeAssistant, entry: FamilyListsConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback) -> None:
    async_add_entities([WebSyncSensor(entry)])


class WebSyncSensor(SensorEntity):
    _attr_has_entity_name = True
    _unrecorded_attributes = frozenset({"last_success", "items_updated"})  # change every minute
    _attr_translation_key = "web_sync"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATES
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_should_poll = False

    def __init__(self, entry: FamilyListsConfigEntry) -> None:
        self._entry = entry
        self._attr_unique_id = f"{entry.entry_id}_web_sync"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, entry.entry_id)}, name=NAME,
                                            entry_type=DeviceEntryType.SERVICE, manufacturer="magibuilds")

    @property
    def _sync(self) -> WebSync:
        sync = self._entry.runtime_data.sync
        if sync is None:  # set before the platforms are loaded
            raise RuntimeError("web sync not set up")
        return sync

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._sync.add_listener(self.async_write_ha_state))

    @property
    def native_value(self) -> str:
        return self._sync.state

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        st = self._sync.status()
        return {"last_success": st["last_success"], "last_error": st["last_error"],
                "items_updated": self._sync.applied_total}

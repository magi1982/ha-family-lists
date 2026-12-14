"""Start and stop, sorting lists into categories, the panel API, the sensor and diagnostics."""

from __future__ import annotations

from datetime import timedelta
from typing import Any
from unittest.mock import MagicMock

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from custom_components.family_lists.const import CONF_AI_TASK, CONF_WEB_URL
from custom_components.family_lists.diagnostics import (
    async_get_config_entry_diagnostics,
)


async def test_setup_registers_panel_and_card(hass: HomeAssistant, loaded: MockConfigEntry, frontend: dict[str, MagicMock]) -> None:
    assert loaded.state is ConfigEntryState.LOADED
    frontend["panel"].assert_awaited()
    frontend["add_js"].assert_called_once()
    assert await hass.config_entries.async_unload(loaded.entry_id)
    await hass.async_block_till_done()
    frontend["remove_panel"].assert_called_once()
    frontend["remove_js"].assert_called_once()


async def test_german_title(hass: HomeAssistant, http: None, frontend: dict[str, MagicMock], todo_calls: list[ServiceCall], entry: MockConfigEntry) -> None:
    hass.config.language = "de"
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert frontend["panel"].await_args.kwargs["sidebar_title"] == "Family Listen"


async def test_lists_are_sorted_into_categories(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    await manager.async_refresh_all()
    snap = manager.snapshot()
    names = {lst["id"]: lst for lst in snap["lists"]}
    assert set(names) == {"todo.einkauf", "todo.baumarkt"}
    assert names["todo.einkauf"]["map"]  # every item has a category
    assert names["todo.baumarkt"]["icon"] == "mdi:hammer"
    assert snap["settings"]["lists"]
    # a changed list is sorted again after a short wait
    hass.states.async_set("todo.einkauf", "3", {"friendly_name": "Einkauf"})
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=30))
    await hass.async_block_till_done()


async def test_assign_categories_store_order_and_hide(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    await manager.async_refresh("todo.einkauf")
    lst = manager.data["lists"]["todo.einkauf"]
    other = lst["categories"][-1]["id"]
    await manager.async_assign("todo.einkauf", "Milch", other)
    assert manager.maps["todo.einkauf"]["Milch"] == other
    await manager.async_set_categories(
        "todo.einkauf", [{"id": None, "name": "Kühlregal", "icon": "mdi:fridge", "color": "ice"}, {"id": other, "name": "x"}]
    )
    assert lst["categories"][0]["name"] == "Kühlregal"
    res = await manager.async_store_order("todo.einkauf", apply=False, reset_names=False)
    assert "before" in res and "after" in res
    await manager.async_store_order("todo.einkauf", apply=True, reset_names=True)
    assert await manager.async_hide_done("todo.einkauf", ["u3", "u3", ""]) == 1
    assert manager.hidden_done("todo.einkauf") == ["u3"]
    for call in (manager.async_assign("todo.nope", "x", other), manager.async_set_categories("todo.nope", [])):
        try:
            await call
        except KeyError:
            pass
        else:
            raise AssertionError("unknown list must raise")


async def test_optimize_with_ai(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    async def generate(call: ServiceCall) -> dict[str, Any]:
        return {"data": {"Milch": "Milchprodukte", "Äpfel": "Obst"}}

    hass.services.async_register("ai_task", "generate_data", generate, supports_response=SupportsResponse.ONLY)
    hass.states.async_set("ai_task.helper", "unknown")
    hass.config_entries.async_update_entry(loaded, options={**loaded.options, CONF_AI_TASK: "ai_task.helper"})
    await hass.async_block_till_done()
    manager = loaded.runtime_data
    assert await manager.async_optimize("todo.einkauf") is True
    await hass.async_block_till_done()
    assert manager.snapshot()["lists"][0]["opt_result"]["ok"] is True


async def test_settings_and_user_prefs(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    await manager.async_save_settings({"modes": {"todo.baumarkt": "off"}, "order": ["todo.einkauf"], "max_categories": 5})
    await hass.async_block_till_done()
    assert manager.entities() == ["todo.einkauf"]
    await manager.async_set_user_prefs("user1", {"theme": "dark", "style": "glass"})
    assert manager.user_prefs("user1")
    await manager.async_set_user_prefs("user1", {})
    assert manager.user_prefs("user1") == {}


async def test_values_survive_a_reload(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    await manager.async_refresh("todo.einkauf")
    before = manager.data["lists"]["todo.einkauf"]["categories"]
    assert await hass.config_entries.async_reload(loaded.entry_id)
    await hass.async_block_till_done()
    assert loaded.runtime_data.data["lists"]["todo.einkauf"]["categories"] == before


async def test_sensor_and_diagnostics(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    state = next(s for s in hass.states.async_all("sensor") if s.entity_id.endswith("web_sync") or "sync" in s.entity_id)
    assert state.state == "off"
    hass.config_entries.async_update_entry(loaded, options={**loaded.options, CONF_WEB_URL: "https://lists.example.org"})
    await hass.async_block_till_done()
    diag = await async_get_config_entry_diagnostics(hass, loaded)
    assert diag["options"][CONF_WEB_URL] == "**REDACTED**"
    assert diag["lists"] == 2


async def test_diagnostics_hide_user_ids(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    hass.config_entries.async_update_entry(loaded, options={**loaded.options, "pair_users": ["user-id-a", "user-id-b"]})
    await hass.async_block_till_done()
    diag = await async_get_config_entry_diagnostics(hass, loaded)
    assert diag["options"]["pair_users"] == "**REDACTED**"
    assert diag["pair_users"] == 2
    assert "user-id-a" not in str(diag)


async def test_remove_deletes_stored_data(hass: HomeAssistant, loaded: MockConfigEntry, hass_storage: dict[str, Any]) -> None:
    key = f"family_lists.{loaded.entry_id}"
    await loaded.runtime_data.async_save()
    assert key in hass_storage
    assert await hass.config_entries.async_remove(loaded.entry_id)
    await hass.async_block_till_done()
    assert key not in hass_storage


async def test_unreadable_lists(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    hass.states.async_set("todo.baumarkt", "unavailable")
    assert await manager.async_items("todo.baumarkt") is None
    assert (await manager.async_refresh("todo.baumarkt"))["assigned"] == 0

    async def broken(call: ServiceCall) -> dict[str, Any]:
        raise RuntimeError("slow cloud")

    hass.services.async_register("todo", "get_items", broken, supports_response=SupportsResponse.ONLY)
    hass.states.async_set("todo.baumarkt", "1")
    assert await manager.async_items("todo.baumarkt") == [{"uid": "b1", "summary": "Schrauben", "status": "needs_action"}]  # last good answer
    manager.forget_items_cache("todo.baumarkt")
    assert await manager.async_items("todo.baumarkt") is None


async def test_ai_problems_are_ignored(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    lst = manager._list("todo.einkauf")
    assert await manager._ai(lst, ["Milch"], "todo.einkauf") == {}  # no AI task set

    async def broken(call: ServiceCall) -> dict[str, Any]:
        raise RuntimeError("no quota")

    hass.services.async_register("ai_task", "generate_data", broken, supports_response=SupportsResponse.ONLY)
    hass.states.async_set("ai_task.helper", "unknown")
    hass.config_entries.async_update_entry(loaded, options={**loaded.options, CONF_AI_TASK: "ai_task.helper"})
    await hass.async_block_till_done()
    manager = loaded.runtime_data
    assert await manager._ai(manager._list("todo.einkauf"), ["Milch"], "todo.einkauf") == {}


async def test_optimize_busy_and_failing(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    from unittest.mock import AsyncMock, patch

    manager = loaded.runtime_data
    manager._busy.add("todo.einkauf")
    assert await manager.async_optimize("todo.einkauf") is False
    manager._busy.clear()
    with patch.object(type(manager), "async_refresh", AsyncMock(side_effect=RuntimeError)):
        assert await manager.async_optimize("todo.einkauf") is True
        await hass.async_block_till_done()
    assert manager._opt_result["todo.einkauf"]["ok"] is False
    try:
        await manager.async_optimize("todo.nope")
    except KeyError:
        pass


async def test_list_events(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    hass.states.async_set("todo.neu", "0", {"friendly_name": "Neu"})  # a list appears
    hass.states.async_remove("todo.neu")  # and goes again
    await manager.async_save_settings({"modes": {"todo.baumarkt": "off"}, "order": [], "max_categories": 10})
    hass.states.async_set("todo.baumarkt", "5")  # switched-off lists are not sorted
    hass.states.async_set("todo.einkauf", "4")
    hass.states.async_set("todo.einkauf", "5")  # a second change restarts the wait
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=30))
    await hass.async_block_till_done()
    assert not manager._timers


async def test_user_prefs_are_bounded_and_planer_theme(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    manager = loaded.runtime_data
    for i in range(105):
        await manager.async_set_user_prefs(f"user{i}", {"theme": "dark"})
    assert len(manager.data["users"]) == 100
    assert manager.planer_theme() is None
    planer = MockConfigEntry(domain="family_planer")
    planer.add_to_hass(hass)
    planer.runtime_data = MagicMock(theme=MagicMock(return_value=("space", "glass")))
    assert manager.planer_theme() == ["space", "glass"]
    planer.runtime_data.theme.side_effect = RuntimeError
    assert manager.planer_theme() is None


async def test_source_of_a_list(hass: HomeAssistant, loaded: MockConfigEntry) -> None:
    from homeassistant.helpers import entity_registry as er

    manager = loaded.runtime_data
    assert manager.source("todo.einkauf") == {"domain": "", "name": ""}
    reg = er.async_get(hass)
    reg.async_get_or_create("todo", "not_loaded_integration", "x1", suggested_object_id="fremd")
    assert manager.source("todo.fremd")["domain"] == "not_loaded_integration"

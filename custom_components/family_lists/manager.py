"""Runtime of Family Lists: watches every to-do list, keeps the categories, feeds the panel and the web sync."""
from __future__ import annotations

import asyncio
import json
import logging
import re
import secrets
import time
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, cast

from homeassistant.auth.models import User
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_loaded_integration
from homeassistant.util import dt as dt_util

from . import categories as cats
from . import listsettings, storeorder
from .const import (
    ACTION_COOLDOWN,
    AI_MAX_ITEMS,
    AI_TIMEOUT,
    CONF_AI_TASK,
    CONF_EXCLUDED,
    CONF_MAX_CATEGORIES,
    CONF_PAIR_USERS,
    DEFAULT_MAX_CATEGORIES,
    DOMAIN,
    LIST_READ_TIMEOUT,
    MAX_PAIR_USERS,
    STORAGE_VERSION,
)
from .protocol import COLORS, IdMap, clean_text, list_label

if TYPE_CHECKING:
    from .sync import WebSync

_LOGGER = logging.getLogger(__name__)
ITEMS_CACHE_SECONDS = 600
DEBOUNCE = 2


class FamilyLists:
    """One instance per config entry (the integration allows a single entry)."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, f"{DOMAIN}.{entry.entry_id}")
        self.data: dict[str, Any] = {"lists": {}, "ids": {}, "settings": {}, "users": {}}
        self.ids = IdMap()
        self.maps: dict[str, dict[str, str]] = {}
        self._items: dict[str, tuple[datetime, list[dict[str, Any]]]] = {}
        self._timers: dict[str, Callable[[], None]] = {}
        self._listeners: list[Callable[[], None]] = []
        self._unsub: Callable[[], None] | None = None
        self._ai_last: dict[str, datetime] = {}
        self._busy: set[str] = set()
        self._opt_result: dict[str, dict[str, Any]] = {}
        self._last_action: dict[str, float] = {}
        self.sync: WebSync | None = None  # set by __init__

    def allow(self, key: str, every: float = ACTION_COOLDOWN) -> bool:
        """Cooldown for actions every user may start: true at most once in `every` seconds per key."""
        now = time.monotonic()
        last = self._last_action.get(key)
        if last is not None and now - last < every:
            return False
        self._last_action[key] = now
        return True

    # ------------------------------------------------------------------ settings
    @property
    def lang(self) -> str:
        return "de" if str(self.hass.config.language or "").lower().startswith("de") else "en"

    @property
    def excluded(self) -> set[str]:
        return {e for e in self.entry.options.get(CONF_EXCLUDED, []) if isinstance(e, str)}

    @property
    def pair_users(self) -> set[str]:
        """Users that may pair phones besides admins (option "Pairing allowed for")."""
        raw = self.entry.options.get(CONF_PAIR_USERS, [])
        return {u for u in raw[:MAX_PAIR_USERS] if isinstance(u, str) and u} if isinstance(raw, list) else set()

    def can_pair(self, user: User | None) -> bool:
        """Admins always; other users only when an admin chose them in the options."""
        return bool(user and (user.is_admin or user.id in self.pair_users))

    @property
    def settings(self) -> dict[str, Any]:
        return cast(dict[str, Any], self.data.setdefault("settings", {}))

    @property
    def max_categories(self) -> int:
        stored = self.settings.get("max_categories")
        return cats.clamp_max(stored if stored else self.entry.options.get(CONF_MAX_CATEGORIES, DEFAULT_MAX_CATEGORIES))

    def _platform(self, entity: str) -> str | None:
        ent = er.async_get(self.hass).async_get(entity)
        return ent.platform if ent else None

    def source(self, entity: str) -> dict[str, Any]:
        """Where a list comes from: integration domain (for the official brand icon) and its name."""
        domain = self._platform(entity) or ""
        if not re.fullmatch(r"[a-z0-9_]{1,64}", domain):
            return {"domain": "", "name": ""}
        try:
            name = async_get_loaded_integration(self.hass, domain).name
        except Exception:  # noqa: BLE001 - unknown or custom integration: show the domain
            name = domain
        return {"domain": domain, "name": str(name)[:60]}

    def mode(self, entity: str) -> str:
        """off / ha (panel) / web (panel + web page). Lists of the Family Planer start switched off."""
        return listsettings.mode_of(self.settings, entity, self._platform(entity), entity in self.excluded)

    def all_entities(self) -> list[str]:
        """Every to-do list in Home Assistant, in the chosen order."""
        ents = list(self.hass.states.async_entity_ids("todo"))
        return listsettings.ordered(ents, {e: self.label(e) for e in ents}, self.settings.get("order") or [])

    def entities(self) -> list[str]:
        """Lists shown in the panel (mode ha or web), in the chosen order. New lists follow the default mode."""
        return [e for e in self.all_entities() if self.mode(e) != "off"]

    def web_entities(self) -> list[str]:
        return [e for e in self.all_entities() if self.mode(e) == "web"]

    async def async_save_settings(self, data: dict[str, Any]) -> None:
        """Settings from the panel (admins only, checked in the websocket handler)."""
        known = set(self.hass.states.async_entity_ids("todo"))
        clean = listsettings.clean(data, known)
        # keep modes of lists that are unavailable right now
        modes = {e: m for e, m in (self.settings.get("modes") or {}).items() if e not in known}
        modes.update(clean["modes"])
        self.data["settings"] = {"modes": modes, **{k: v for k, v in clean.items() if k != "modes"}}
        for lst in self.data["lists"].values():
            lst["max_categories"] = clean["max_categories"]
        self.changed()
        for entity in self.entities():
            self.hass.async_create_task(self.async_refresh(entity))
        if self.sync is not None:
            self.sync.schedule(1)

    def _list(self, entity: str) -> dict[str, Any]:
        lst = self.data["lists"].get(entity)
        if lst is None:
            lst = cats.new_list(entity, entity, self.max_categories)
            self.data["lists"][entity] = lst
        lst["max_categories"] = self.max_categories
        return cast(dict[str, Any], lst)

    # ------------------------------------------------------------------ lifecycle
    async def async_load(self) -> None:
        stored = await self._store.async_load()
        if isinstance(stored, dict):
            lists = stored.get("lists")
            self.data["lists"] = lists if isinstance(lists, dict) else {}
            settings = stored.get("settings")
            self.data["settings"] = settings if isinstance(settings, dict) else {}
            users = stored.get("users")
            self.data["users"] = users if isinstance(users, dict) else {}
            self.ids = IdMap.load(stored.get("ids"))

    @callback
    def async_start(self) -> None:
        self._unsub = self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._on_state, event_filter=self._is_todo)
        self.hass.async_create_task(self.async_refresh_all())

    async def async_stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()
        self._listeners.clear()
        await self.async_save()

    async def async_save(self) -> None:
        self.data["ids"] = self.ids.dump()
        await self._store.async_save(self.data)

    @callback
    def schedule_save(self) -> None:
        self.data["ids"] = self.ids.dump()
        self._store.async_delay_save(lambda: self.data, 5)

    # ------------------------------------------------------------------ listeners (panel)
    @callback
    def add_listener(self, cb: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(cb)

        @callback
        def remove() -> None:
            if cb in self._listeners:
                self._listeners.remove(cb)
        return remove

    @callback
    def changed(self, save: bool = True) -> None:
        if save:
            self.schedule_save()
        for cb in list(self._listeners):
            cb()

    # ------------------------------------------------------------------ watching the lists
    @staticmethod
    @callback
    def _is_todo(event_data: EventStateChangedData) -> bool:
        return str(event_data.get("entity_id", "")).startswith("todo.")

    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        entity = event.data.get("entity_id")
        if not entity:
            return
        if event.data.get("new_state") is None or event.data.get("old_state") is None:
            self.changed(save=False)  # a list appeared or disappeared
        if self.mode(entity) == "off":
            return
        if cancel := self._timers.pop(entity, None):
            cancel()

        @callback
        def run(_now: datetime, entity: str = entity) -> None:
            self._timers.pop(entity, None)
            self.hass.async_create_task(self.async_refresh(entity))

        self._timers[entity] = async_call_later(self.hass, DEBOUNCE, run)

    async def async_items(self, entity: str, max_age: int = 0) -> list[dict[str, Any]] | None:
        """Items of a list (open and done). None if the list cannot be read right now."""
        st = self.hass.states.get(entity)
        if st is None or st.state in ("unavailable", "unknown"):
            return None
        cached = self._items.get(entity)
        if max_age and cached and (dt_util.utcnow() - cached[0]).total_seconds() < max_age:
            return cached[1]
        try:
            async with asyncio.timeout(LIST_READ_TIMEOUT):
                res = await self.hass.services.async_call(
                    "todo", "get_items", {"entity_id": entity, "status": ["needs_action", "completed"]},
                    blocking=True, return_response=True)
        except Exception as err:  # noqa: BLE001 - a slow cloud list must never block anything
            _LOGGER.debug("Cannot read %s: %s", entity, type(err).__name__)
            return cached[1] if cached else None
        resp = cast(dict[str, Any], res or {})
        found = resp.get(entity) if isinstance(resp.get(entity), dict) else {}
        raw = found.get("items") if isinstance(found, dict) else None
        items = [i for i in (raw if isinstance(raw, list) else []) if isinstance(i, dict)]
        self._items[entity] = (dt_util.utcnow(), items)
        return items

    async def async_refresh_all(self) -> None:
        for entity in self.entities():
            await self.async_refresh(entity)

    async def async_refresh(self, entity: str, use_ai: bool = False) -> dict[str, Any]:
        """Sort the open items of one list into categories (keywords, learned moves, optional AI)."""
        items = await self.async_items(entity)
        lst = self._list(entity)
        if items is None:
            self.changed(save=False)
            return {"created": [], "removed": [], "assigned": 0}
        names = [i["summary"] for i in items if i.get("summary")]
        open_names = [i["summary"] for i in items if i.get("summary") and i.get("status") == "needs_action"]
        before = json.dumps([lst["categories"], lst["assignments"]], sort_keys=True)
        ai: dict[str, str] = {}
        leftovers = cats.leftovers(lst, open_names)
        if use_ai and leftovers:
            last = self._ai_last.get(entity)
            if last is None or dt_util.utcnow() - last > timedelta(seconds=60):
                self._ai_last[entity] = dt_util.utcnow()
                ai = await self._ai(lst, leftovers, entity)
        today = dt_util.now().date().isoformat()
        result = cats.optimize(lst, open_names, self.lang, today, ai)
        if listsettings.display(self.settings)["store_order"]:
            lst["food"] = storeorder.is_food(open_names, bool(lst.get("food")))
            if lst["food"] and not lst.get("custom"):
                storeorder.organize(lst, open_names, self.lang, today)
        new_map = cats.item_map(lst, names)
        changed = json.dumps([lst["categories"], lst["assignments"]], sort_keys=True) != before
        if changed or new_map != self.maps.get(entity):
            self.maps[entity] = new_map
            self.changed(save=changed)
        if self.sync is not None:
            self.sync.schedule()
        return {"created": result.created, "removed": result.removed, "assigned": result.assigned}

    async def _ai(self, lst: dict[str, Any], names: list[str], entity: str) -> dict[str, str]:
        ai_entity = self.entry.options.get(CONF_AI_TASK)
        if not ai_entity or self.hass.states.get(ai_entity) is None:
            return {}
        prompt_list = {**lst, "name": self.label(entity)}
        try:
            async with asyncio.timeout(AI_TIMEOUT):
                res = await self.hass.services.async_call(
                    "ai_task", "generate_data",
                    {"task_name": "Family Lists categories", "entity_id": ai_entity,
                     "instructions": cats.ai_prompt(prompt_list, names[:AI_MAX_ITEMS], self.lang)},
                    blocking=True, return_response=True)
        except Exception as err:  # noqa: BLE001 - AI is optional, keywords always work
            _LOGGER.warning("AI categorisation skipped: %s", type(err).__name__)
            return {}
        # AI output is only ever used as category names (cleaned, length-limited, category limit applies)
        return {k: clean_text(v, 40) for k, v in cats.parse_ai((res or {}).get("data")).items()}

    # ------------------------------------------------------------------ panel actions
    def label(self, entity: str) -> str:
        st = self.hass.states.get(entity)
        name = st.attributes.get("friendly_name") if st else None
        return list_label(name or entity.split(".", 1)[-1].replace("_", " ").title())

    async def async_optimize(self, entity: str) -> bool:
        if entity not in self.entities():
            raise KeyError(entity)
        if entity in self._busy:
            return False
        self._busy.add(entity)
        self.changed(save=False)
        self.hass.async_create_task(self._optimize_bg(entity))
        return True

    async def _optimize_bg(self, entity: str) -> None:
        res: dict[str, Any] = {"created": [], "removed": [], "assigned": 0, "ok": False}
        try:
            res = {**await self.async_refresh(entity, use_ai=True), "ok": True}
        except Exception as err:  # noqa: BLE001 - never leave the button spinning
            _LOGGER.warning("Optimising %s failed: %s", entity, type(err).__name__)
        finally:
            self._busy.discard(entity)
            self._opt_result[entity] = {"created": res["created"][:20], "removed": res["removed"][:20],
                                        "ok": res["ok"], "at": dt_util.utcnow().isoformat()}
            self.changed(save=False)

    async def async_set_categories(self, entity: str, categories: list[dict[str, Any]]) -> None:
        """Rename / reorder / delete / add categories. 'other' always stays last."""
        if entity not in self.entities():
            raise KeyError(entity)
        lst = self._list(entity)
        before = [dict(c) for c in lst["categories"]]
        old = {c["id"]: c for c in lst["categories"]}
        today = dt_util.now().date().isoformat()
        new = []
        for spec in categories:
            cid = spec.get("id")
            if cid is not None and cid not in old:
                cid = None  # ids are assigned here
            cat = old.get(cid) or {"id": cid or ("c" + secrets.token_hex(3)), "kb": None, "keywords": [],
                                   "last_used": today}
            cat = {**cat, "name": clean_text(spec.get("name") or cat.get("name"), 40) or "?",
                   "icon": _icon(spec.get("icon"), cat.get("icon") or "mdi:tag-outline")}
            color = spec.get("color")
            if color in COLORS:
                cat["color"] = color
            elif color == "" or color is None:
                cat.pop("color", None)
            if cat["id"] != cats.OTHER:
                new.append(cat)
        other = old.get(cats.OTHER) or {"id": cats.OTHER, "name": cats.other_name(self.lang),
                                       "icon": "mdi:dots-horizontal-circle-outline", "kb": None, "keywords": [],
                                       "last_used": None}
        lst["categories"] = new[: self.max_categories - 1] + [other]
        if storeorder.mark_custom(before, lst["categories"]):
            lst["custom"] = True
        keep = {c["id"] for c in lst["categories"]}
        lst["assignments"] = {k: v for k, v in lst["assignments"].items() if v in keep}
        self.changed()
        await self.async_refresh(entity)

    async def async_assign(self, entity: str, item: str, category_id: str) -> None:
        """Move an item to another category; the list remembers it."""
        if entity not in self.entities():
            raise KeyError(entity)
        lst = self._list(entity)
        if not any(c["id"] == category_id for c in lst["categories"]):
            raise KeyError(category_id)
        lst["assignments"][cats.normalize(item)] = category_id
        self.maps.setdefault(entity, {})[item] = category_id
        self.changed()
        if self.sync is not None:
            self.sync.schedule()

    async def async_store_order(self, entity: str, apply: bool, reset_names: bool) -> dict[str, Any]:
        """Preview or apply the store order for one list (button in the categories dialog)."""
        if entity not in self.entities():
            raise KeyError(entity)
        items = await self.async_items(entity) or []
        open_names = [i["summary"] for i in items if i.get("summary") and i.get("status") == "needs_action"]
        lst = self._list(entity)
        before, after, work = storeorder.preview(lst, open_names, self.lang, dt_util.now().date().isoformat(),
                                                 reset_names)
        if apply:
            work["food"] = True
            self.data["lists"][entity] = work
            self.maps[entity] = cats.item_map(work, [i["summary"] for i in items if i.get("summary")])
            self.changed()
            if self.sync is not None:
                self.sync.schedule()
        return {"before": before, "after": after}

    # ------------------------------------------------------------------ design per user
    def user_prefs(self, user_id: str | None) -> dict[str, str]:
        return listsettings.user_prefs(self.data["users"].get(user_id or "", {}))

    async def async_set_user_prefs(self, user_id: str, prefs: dict[str, Any]) -> None:
        users = self.data["users"]
        clean = listsettings.user_prefs(prefs)
        if clean:
            users[user_id] = clean
        else:
            users.pop(user_id, None)
        if len(users) > 100:  # bounded: oldest entries go
            for key in list(users)[: len(users) - 100]:
                users.pop(key, None)
        self.changed()

    def planer_theme(self) -> list[str] | None:
        """Design and style of the Family Planer, if it is installed and loaded."""
        for entry in self.hass.config_entries.async_entries("family_planer"):
            planner = getattr(entry, "runtime_data", None)
            if planner is None or not hasattr(planner, "theme"):
                continue
            try:
                name, style = planner.theme()
            except Exception:  # noqa: BLE001 - another integration; never break because of it
                return None
            return [name if name in listsettings.THEMES else "ha", style if style in listsettings.STYLES else "standard"]
        return None

    # ------------------------------------------------------------------ views
    def snapshot(self) -> dict[str, Any]:
        out = []
        for entity in self.entities():
            lst = self._list(entity)
            if not lst["categories"]:
                cats.ensure_other(lst, self.lang)
            st = self.hass.states.get(entity)
            out.append({
                "id": entity, "name": self.label(entity), "source": self.source(entity),
                "icon": (st.attributes.get("icon") if st else None) or "mdi:format-list-checks",
                "available": bool(st and st.state not in ("unavailable", "unknown")),
                "open": int(st.state) if st and st.state.isdigit() else None,
                "categories": [{"id": c["id"], "name": c["name"], "icon": c.get("icon"), "kb": c.get("kb"),
                                "color": c.get("color")} for c in lst["categories"]],
                "food": bool(lst.get("food")), "custom": bool(lst.get("custom")),
                "hidden_done": self.hidden_done(entity),
                "map": self.maps.get(entity, {}), "max_categories": self.max_categories,
                "busy": entity in self._busy, "opt_result": self._opt_result.get(entity),
            })
        return {"lists": out, "lang": self.lang,
                "sync": self.sync.status() if self.sync is not None else {"state": "off"},
                "settings": self.settings_view()}

    def settings_view(self) -> dict[str, Any]:
        rows = []
        for entity in self.all_entities():
            st = self.hass.states.get(entity)
            try:
                open_items = int(st.state) if st else None
            except (TypeError, ValueError):
                open_items = None
            rows.append({"id": entity, "name": self.label(entity), "mode": self.mode(entity), "open": open_items,
                         "source": self.source(entity),
                         "icon": (st.attributes.get("icon") if st else None) or "mdi:format-list-checks",
                         "managed": (self._platform(entity) or "") in listsettings.OFF_PLATFORMS})
        return {"lists": rows, "max_categories": self.max_categories, **listsettings.display(self.settings),
                "planer": self.planer_theme(),
                "web_ready": bool(self.sync is not None and self.sync.cfg is not None),
                "web_mode": None if self.sync is None or self.sync.cfg is None else
                ("access" if self.sync.access_mode else "device")}

    async def async_web_lists(self) -> list[dict[str, Any]]:
        """Everything the web may see: shared lists with their items and categories."""
        out = []
        for entity in self.web_entities():
            items = await self.async_items(entity, max_age=ITEMS_CACHE_SECONDS)
            if items is None:
                continue  # unavailable lists are skipped, never emptied
            lst = self._list(entity)
            if entity not in self.maps:
                self.maps[entity] = cats.item_map(lst, [i["summary"] for i in items if i.get("summary")])
            out.append({"entity": entity, "name": self.label(entity),
                        "categories": [{"id": c["id"], "name": c["name"], "kb": c.get("kb"), "color": c.get("color")}
                                       for c in lst["categories"]],
                        "items": [i for i in items if not (i.get("status") == "completed"
                                                          and i.get("uid") in hidden)]
                        if (hidden := set(self.hidden_done(entity))) else items,
                        "map": self.maps[entity]})
        return out

    # ------------------------------------------------------------------ hidden done items
    def hidden_done(self, entity: str) -> list[str]:
        """Done items the list could not delete (e.g. Alexa keeps them): shown nowhere, pruned when gone."""
        lst = self._list(entity)
        hidden = [u for u in lst.get("hidden_done", []) if isinstance(u, str)]
        cached = self._items.get(entity)
        if cached is not None and hidden:
            done = {i.get("uid") for i in cached[1] if i.get("status") == "completed"}
            kept = [u for u in hidden if u in done]
            if len(kept) != len(hidden):
                lst["hidden_done"] = kept
                self.schedule_save()
            hidden = kept
        return hidden

    async def async_hide_done(self, entity: str, uids: list[str]) -> int:
        if entity not in self.entities():
            raise KeyError(entity)
        lst = self._list(entity)
        cur = list(lst.get("hidden_done", []))
        for u in uids:
            if isinstance(u, str) and 0 < len(u) <= 255 and u not in cur:
                cur.append(u)
        lst["hidden_done"] = cur[-2000:]
        self.changed()
        if self.sync is not None:
            self.sync.schedule(1)
        return len(lst["hidden_done"])

    def forget_items_cache(self, entity: str) -> None:
        self._items.pop(entity, None)


def _icon(value: object, default: str) -> str:
    text = str(value or "")
    if text.startswith("mdi:") and len(text) <= 64 and all(c.isalnum() or c in "-:" for c in text):
        return text
    return default

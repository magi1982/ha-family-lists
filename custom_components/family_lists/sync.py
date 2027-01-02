"""Web sync: Home Assistant pushes the lists to the own Cloudflare page and fetches the ticks.

Only outgoing HTTPS requests. Every answer is verified (signature, size, schema) before anything is used, and
the only thing that can change in the house is the done/not-done status of an item we published ourselves.
"""
from __future__ import annotations

import asyncio
import json
import logging
import time
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any

import aiohttp
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.util import dt as dt_util

from . import listsettings, protocol
from .const import (
    CONF_CF_CLIENT_ID,
    CONF_CF_CLIENT_SECRET,
    CONF_INTERVAL,
    CONF_KEY_REQ,
    CONF_KEY_RES,
    CONF_WEB_ENABLED,
    CONF_WEB_URL,
    DEFAULT_INTERVAL,
    FULL_UPLOAD_EVERY,
    HTTP_TIMEOUT,
    MAX_INTERVAL,
    MIN_INTERVAL,
    MISSING_GRACE,
    STOP_TIMEOUT,
)

if TYPE_CHECKING:
    from .manager import FamilyLists

_LOGGER = logging.getLogger(__name__)
PATH_LISTS = "/api/sync/lists"
PATH_CHANGES = "/api/sync/changes"
PATH_AUTH = "/api/sync/auth"


AUTH_ERRORS = ("http_401", "http_403", "redirect")  # Cloudflare Access refuses the service token


class SyncError(Exception):
    """A sync step failed; the message is a short code, never content."""


def web_config(options: dict[str, Any]) -> dict[str, Any] | None:
    """Validated web settings, or None when the sync is off or incomplete."""
    if not options.get(CONF_WEB_ENABLED):
        return None
    try:
        url = protocol.normalize_url(options.get(CONF_WEB_URL))
    except ValueError:
        return None
    cid, secret = str(options.get(CONF_CF_CLIENT_ID) or ""), str(options.get(CONF_CF_CLIENT_SECRET) or "")
    kreq, kres = options.get(CONF_KEY_REQ), options.get(CONF_KEY_RES)
    if bool(cid) != bool(secret):  # Access service token: both or none (none = sign-in with device codes)
        return None
    if not (protocol.valid_key(kreq) and protocol.valid_key(kres)) or kreq == kres:
        return None
    try:
        interval = int(options.get(CONF_INTERVAL, DEFAULT_INTERVAL))
    except (TypeError, ValueError):
        interval = DEFAULT_INTERVAL
    return {"url": url, "client_id": cid, "client_secret": secret, "key_req": kreq, "key_res": kres,
            "interval": max(MIN_INTERVAL, min(MAX_INTERVAL, interval))}


async def signed_request(hass: HomeAssistant, cfg: dict[str, Any], method: str, path: str, body: bytes) -> bytes:
    """One signed request to the web page; the answer is checked before it is returned. Raises SyncError."""
    headers = protocol.sign_request(cfg["key_req"], method, path, body)
    nonce = headers["X-FL-Nonce"]
    headers["Accept"] = "application/json"
    if cfg["client_id"]:  # only with Cloudflare Access in front
        headers.update({"CF-Access-Client-Id": cfg["client_id"], "CF-Access-Client-Secret": cfg["client_secret"]})
    if body:
        headers["Content-Type"] = "application/json"
    session = async_get_clientsession(hass)  # TLS certificates are always verified
    try:
        async with session.request(method, cfg["url"] + path, data=body or None, headers=headers,
                                   allow_redirects=False,
                                   timeout=aiohttp.ClientTimeout(total=HTTP_TIMEOUT)) as resp:
            status, resp_headers = resp.status, dict(resp.headers)
            buf = bytearray()
            async for chunk in resp.content.iter_chunked(8192):
                buf += chunk
                if len(buf) > protocol.MAX_RESPONSE_BYTES:
                    raise SyncError("too_large")  # stop reading at once
            data = bytes(buf)
    except TimeoutError as err:
        raise SyncError("timeout") from err
    except aiohttp.ClientError as err:
        raise SyncError("network") from err
    if len(data) > protocol.MAX_RESPONSE_BYTES:
        raise SyncError("too_large")
    if status in (301, 302, 303, 307, 308):
        raise SyncError("redirect")  # e.g. an Access login page: never followed
    if status != 200:
        raise SyncError(f"http_{status}")
    try:
        protocol.verify_response(cfg["key_res"], nonce, resp_headers, status, data)
    except protocol.ProtocolError as err:
        raise SyncError(f"response_{err}") from err
    return data


async def async_clear_web(hass: HomeAssistant, cfg: dict[str, Any]) -> bool:
    """Web sync switched off, moved or deleted: empty the page and sign out every phone. Best effort, never raises."""
    empty = json.dumps(protocol.build_snapshot([], protocol.IdMap()), separators=(",", ":")).encode()
    disp = listsettings.display({})
    auth = json.dumps(protocol.build_auth(disp["device_idle"], None, "all", disp["web_decoy"]), separators=(",", ":")).encode()
    try:
        protocol.parse_ack(await signed_request(hass, cfg, "PUT", PATH_LISTS, empty))
        if not cfg["client_id"]:  # with Cloudflare Access there are no paired phones
            protocol.parse_devices(await signed_request(hass, cfg, "PUT", PATH_AUTH, auth))
    except (SyncError, protocol.ProtocolError) as err:
        _LOGGER.warning("Could not empty the web page (%s). The last lists stay there until you delete the page", err)
        return False
    return True


class WebSync:
    def __init__(self, hass: HomeAssistant, manager: FamilyLists, options: dict[str, Any]) -> None:
        self.hass = hass
        self.manager = manager
        self.cfg = web_config(options)
        self._lock = asyncio.Lock()
        self._unsub_interval: Callable[[], None] | None = None
        self._unsub_soon: Callable[[], None] | None = None
        self._listeners: list[Callable[[], None]] = []
        self._last_hash = ""
        self._last_upload = 0.0
        self._missing: dict[str, float] = {}  # list that does not answer -> since when
        self._applied: dict[str, str] = {}  # ticks that are done here but not yet uploaded: do each one only once
        self.state = "off" if self.cfg is None else "waiting"
        self._reauth_started = False
        self.last_success: datetime | None = None
        self.last_error: str | None = None
        self.applied_total = 0
        self._failures = 0

    # ------------------------------------------------------------------ lifecycle
    @callback
    def start(self) -> None:
        if self.cfg is None:
            return
        self._unsub_interval = async_track_time_interval(
            self.hass, self._tick, timedelta(seconds=self.cfg["interval"]), name="family_lists web sync")
        self.schedule(10)

    @callback
    def stop(self) -> None:
        for unsub in (self._unsub_interval, self._unsub_soon):
            if unsub:
                unsub()
        self._unsub_interval = self._unsub_soon = None

    async def async_stop(self) -> None:
        """Before an unload: nothing is sent any more, and a request that is on its way is finished."""
        self.stop()
        self.cfg = None
        try:
            async with asyncio.timeout(STOP_TIMEOUT), self._lock:
                pass
        except TimeoutError:
            _LOGGER.debug("A sync round did not end in time")

    @callback
    def add_listener(self, cb: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(cb)

        @callback
        def remove() -> None:
            if cb in self._listeners:
                self._listeners.remove(cb)
        return remove

    async def async_close(self, options: dict[str, Any]) -> None:
        """Before a reload: if the page is no longer used with the new options, leave nothing behind there."""
        new = web_config(options)
        if self.cfg is None or (new is not None and new["url"] == self.cfg["url"]):
            return
        self.stop()
        async with self._lock:  # a running round must not upload again afterwards
            cfg, self.cfg = self.cfg, None
            await async_clear_web(self.hass, cfg)

    def status(self) -> dict[str, Any]:
        return {"state": self.state, "last_success": self.last_success.isoformat() if self.last_success else None,
                "last_error": self.last_error}

    @callback
    def _notify(self) -> None:
        for cb in list(self._listeners):
            cb()
        self.manager.changed(save=False)

    @callback
    def schedule(self, delay: float = 3) -> None:
        """Run soon (debounced), e.g. after a list changed."""
        if self.cfg is None:
            return
        if self._unsub_soon:
            self._unsub_soon()

        @callback
        def run(_now: datetime) -> None:
            self._unsub_soon = None
            self.hass.async_create_task(self.async_run())

        self._unsub_soon = async_call_later(self.hass, delay, run)

    @callback
    def _tick(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_run())

    # ------------------------------------------------------------------ one round
    async def async_run(self) -> None:
        if self.cfg is None or self._lock.locked():
            return
        async with self._lock:
            try:
                applied = await self._round()
            except SyncError as err:
                if self.cfg is not None:  # None: stopped in the middle of a round
                    self._fail(str(err))
                return
            except protocol.ProtocolError as err:
                self._fail(f"answer_{err}")
                return
            except Exception as err:  # noqa: BLE001 - the sync must never break Home Assistant
                self._fail(type(err).__name__)
                return
            if self._failures:
                _LOGGER.info("Web sync works again after %s failed attempts", self._failures)
            self.state, self.last_error, self._failures = "ok", None, 0
            self._reauth_started = False
            self.last_success = dt_util.utcnow()
            self._notify()
        if applied:
            self.schedule(3)  # upload the new state so the page shows it

    def _fail(self, code: str) -> None:
        self._failures += 1
        if code in AUTH_ERRORS and self.access_mode and not self._reauth_started:
            # the Cloudflare Access service token was revoked or expired: ask the user for a new one
            self._reauth_started = True
            self.manager.entry.async_start_reauth(self.hass)
        self.state, self.last_error = "error", code
        if self._failures in (1, 10) or self._failures % 60 == 0:
            _LOGGER.warning("Web sync failed (%s), attempt %s", code, self._failures)
        self._notify()

    async def _round(self) -> int:
        disp = listsettings.display(self.manager.settings)
        if not self.access_mode and getattr(self, "_sent_auth", None) != (disp["device_idle"], disp["web_decoy"]):
            try:
                await self.async_auth()  # page settings (decoy page, idle limit) changed in Home Assistant
            except SyncError as err:
                _LOGGER.debug("Could not send the page settings: %s", err)
        lists = await self.manager.async_web_lists()
        missing = set(self.manager.web_entities()) - {lst["entity"] for lst in lists}
        snapshot = protocol.build_snapshot(lists, self.manager.ids, ui=listsettings.display(self.manager.settings), keep=missing)
        digest = protocol.snapshot_hash(snapshot)
        self.manager.schedule_save()  # new ids must survive a restart
        # A list that does not answer (e.g. right after a restart): the page would drop the ticks made on the phone.
        # So keep the old page for a while; after that, show the other lists without it. Each list has its own time.
        now = time.time()
        self._missing = {entity: self._missing.get(entity, now) for entity in missing}
        wait = any(now - since < MISSING_GRACE for since in self._missing.values())
        if not wait and self._applied:  # taken back on the phone since the last round? Do that first, an upload would forget it
            done, undone = protocol.parse_changes(await self._request("GET", PATH_CHANGES, b""))
            wait = not self._applied.keys() <= done | undone
        if wait:
            _LOGGER.debug("%s shared lists do not answer, no upload for now", len(missing))
        elif digest != self._last_hash or time.time() - self._last_upload > FULL_UPLOAD_EVERY:
            body = json.dumps(snapshot, separators=(",", ":"), ensure_ascii=False).encode()
            protocol.parse_ack(await self._request("PUT", PATH_LISTS, body))
            self._last_hash, self._last_upload = digest, time.time()
            self._applied = {}
        done, undone = protocol.parse_changes(await self._request("GET", PATH_CHANGES, b""))
        # Without an upload the page reports the same tick again. It must not undo a later change in Home Assistant.
        asked = {**dict.fromkeys(done, "completed"), **dict.fromkeys(undone, "needs_action")}
        # A tick that is gone again was taken back on the phone. The page sends nothing for it, its copy is still the old one.
        opposite = {"completed": "needs_action", "needs_action": "completed"}
        back = {i: opposite[status] for i, status in self._applied.items() if i not in asked}
        self._applied = {i: status for i, status in self._applied.items() if i in back or asked.get(i) == status}
        done = (done - set(self._applied)) | {i for i, status in back.items() if status == "completed"}
        undone = (undone - set(self._applied)) | {i for i, status in back.items() if status == "needs_action"}
        if not done and not undone:
            return 0
        current: dict[str, dict[str, str]] = {}
        for entity in {e for e, _u in (self.manager.ids.lookup(i) or (None, None) for i in done | undone) if e}:
            items = await self.manager.async_items(entity)
            if items is not None:
                current[entity] = {i["uid"]: str(i.get("status")) for i in items if isinstance(i.get("uid"), str)}
        actions = protocol.plan_actions(done, undone, self.manager.ids, current, set(self.manager.web_entities()))
        failed: set[tuple[str, str]] = set()
        for act in actions:
            try:
                await self.hass.services.async_call(
                    "todo", "update_item", {"item": act.uid, "status": act.status},
                    target={"entity_id": act.entity}, blocking=True)
            except Exception as err:  # noqa: BLE001 - one failing list must not stop the others
                _LOGGER.debug("Could not update an item of %s: %s", act.entity, type(err).__name__)
                failed.add((act.entity, act.uid))
                continue
            self.manager.forget_items_cache(act.entity)
            self.applied_total += 1
        for web_id in done | undone:
            hit = self.manager.ids.lookup(web_id)
            if hit is not None and hit[0] in current and hit not in failed:
                if web_id in back:
                    self._applied.pop(web_id, None)
                else:
                    self._applied[web_id] = asked[web_id]
        if actions:
            self._last_hash = ""  # force upload of the new state
        return len(actions)

    @property
    def access_mode(self) -> bool:
        return bool(self.cfg and self.cfg["client_id"])

    async def async_auth(self, pair: dict[str, Any] | None = None, remove: list[str] | str | None = None) -> list[dict[str, Any]]:
        """Send a pairing code (as HMAC) and/or remove devices; returns the paired devices. Raises SyncError."""
        if self.cfg is None:
            raise SyncError("off")
        if self.access_mode:
            raise SyncError("access_mode")
        disp = listsettings.display(self.manager.settings)
        body = json.dumps(protocol.build_auth(disp["device_idle"], pair, remove, disp["web_decoy"]),
                          separators=(",", ":"), ensure_ascii=False).encode()
        self._sent_auth = (disp["device_idle"], disp["web_decoy"])
        try:
            return protocol.parse_devices(await self._request("PUT", PATH_AUTH, body))
        except protocol.ProtocolError as err:
            raise SyncError(f"response_{err}") from err

    async def async_new_pairing(self, name: str) -> dict[str, Any]:
        """Make a one-time code (10 min) and send only its HMAC to the web page. Returns code, link and expiry."""
        if self.cfg is None:
            raise SyncError("off")
        code = protocol.new_pair_code()
        exp = int(time.time()) + protocol.PAIR_TTL
        await self.async_auth(pair={"h": protocol.pair_hash(self.cfg["key_req"], code), "exp": exp,
                                    "name": protocol.device_name(name)})
        return {"code": code, "url": f"{self.cfg['url']}/#pair={code}", "exp": exp}

    async def _request(self, method: str, path: str, body: bytes) -> bytes:
        if self.cfg is None:
            raise SyncError("off")
        return await signed_request(self.hass, self.cfg, method, path, body)

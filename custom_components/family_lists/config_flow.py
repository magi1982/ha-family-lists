"""Config and options flow for Family Lists.

Options (menu):
  lists -> AI task (which lists are shown where is chosen in the panel: Lists -> Settings)
  web   -> secure web page on Cloudflare: on/off, address, Access service token, interval
  pairing -> Home Assistant users that may pair phones besides admins (e.g. the family tablet)
  keys  -> create new signing keys (shown once)
"""
from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from . import protocol
from .const import (
    CONF_AI_TASK,
    CONF_CF_CLIENT_ID,
    CONF_CF_CLIENT_SECRET,
    CONF_EXCLUDED,
    CONF_INTERVAL,
    CONF_KEY_REQ,
    CONF_KEY_RES,
    CONF_MAX_CATEGORIES,
    CONF_PAIR_USERS,
    CONF_WEB_ENABLED,
    CONF_WEB_URL,
    DEFAULT_INTERVAL,
    DEFAULT_MAX_CATEGORIES,
    DOMAIN,
    MAX_INTERVAL,
    MAX_PAIR_USERS,
    MAX_USER_ID,
    MIN_INTERVAL,
    NAME,
)

AI_SELECTOR = selector.EntitySelector(selector.EntitySelectorConfig(domain="ai_task"))
INTERVAL_SELECTOR = selector.NumberSelector(selector.NumberSelectorConfig(
    min=MIN_INTERVAL, max=MAX_INTERVAL, step=10, unit_of_measurement="s", mode=selector.NumberSelectorMode.BOX))
URL_SELECTOR = selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.URL))
TEXT_SELECTOR = selector.TextSelector()
SECRET_SELECTOR = selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD))


class FamilyListsConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={}, options={
                CONF_EXCLUDED: [], CONF_MAX_CATEGORIES: DEFAULT_MAX_CATEGORIES, CONF_WEB_ENABLED: False,
                CONF_INTERVAL: DEFAULT_INTERVAL})
        return self.async_show_form(step_id="user")

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """The Cloudflare Access service token stopped working (401/403 or a login redirect)."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        entry = self._get_reauth_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            cid = str(user_input.get(CONF_CF_CLIENT_ID) or "").strip()
            secret = str(user_input.get(CONF_CF_CLIENT_SECRET) or "").strip()
            if not cid:
                errors[CONF_CF_CLIENT_ID] = "required"
            if not secret:
                errors[CONF_CF_CLIENT_SECRET] = "required"
            if len(cid) > 200 or len(secret) > 200:
                errors["base"] = "too_long"
            if not errors:
                return self.async_update_reload_and_abort(
                    entry, options={**entry.options, CONF_CF_CLIENT_ID: cid, CONF_CF_CLIENT_SECRET: secret})
        schema = vol.Schema({
            vol.Required(CONF_CF_CLIENT_ID, description={"suggested_value": entry.options.get(CONF_CF_CLIENT_ID, "")}):
                TEXT_SELECTOR,
            vol.Required(CONF_CF_CLIENT_SECRET): SECRET_SELECTOR,
        })
        return self.async_show_form(step_id="reauth_confirm", data_schema=schema, errors=errors)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return FamilyListsOptionsFlow()


class FamilyListsOptionsFlow(OptionsFlow):
    def __init__(self) -> None:
        self._pending: dict[str, Any] = {}

    def _opts(self) -> dict[str, Any]:
        return dict(self.config_entry.options)

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["lists", "web", "pairing", "keys"])

    async def async_step_lists(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Only the AI task. Which lists are shown where is chosen in the panel (Lists → Settings)."""
        opts = self._opts()
        if user_input is not None:
            if user_input.get(CONF_AI_TASK):
                opts[CONF_AI_TASK] = user_input[CONF_AI_TASK]
            else:
                opts.pop(CONF_AI_TASK, None)
            return self.async_create_entry(data=opts)
        schema = vol.Schema({
            vol.Optional(CONF_AI_TASK, description={"suggested_value": opts.get(CONF_AI_TASK)}): AI_SELECTOR,
        })
        return self.async_show_form(step_id="lists", data_schema=schema)

    async def async_step_web(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        opts = self._opts()
        errors: dict[str, str] = {}
        if user_input is not None:
            enabled = bool(user_input.get(CONF_WEB_ENABLED))
            url = str(user_input.get(CONF_WEB_URL) or "").strip()
            cid = str(user_input.get(CONF_CF_CLIENT_ID) or "").strip()
            secret = str(user_input.get(CONF_CF_CLIENT_SECRET) or "").strip() or opts.get(CONF_CF_CLIENT_SECRET, "")
            if url:
                try:
                    url = protocol.normalize_url(url)
                except ValueError:
                    errors[CONF_WEB_URL] = "invalid_url"
            if enabled and not url and CONF_WEB_URL not in errors:
                errors[CONF_WEB_URL] = "required"
            if user_input.get("clear_token"):
                cid, secret = "", ""
            # Cloudflare Access service token is optional (only with Access in front): both or none
            if cid and not secret:
                errors[CONF_CF_CLIENT_SECRET] = "required"
            if secret and not cid:
                errors[CONF_CF_CLIENT_ID] = "required"
            if len(cid) > 200 or len(secret) > 200:
                errors["base"] = "too_long"
            if not errors:
                opts.update({CONF_WEB_ENABLED: enabled, CONF_WEB_URL: url, CONF_CF_CLIENT_ID: cid,
                             CONF_CF_CLIENT_SECRET: secret,
                             CONF_INTERVAL: int(user_input.get(CONF_INTERVAL, DEFAULT_INTERVAL))})
                if enabled and not (protocol.valid_key(opts.get(CONF_KEY_REQ))
                                    and protocol.valid_key(opts.get(CONF_KEY_RES))):
                    opts[CONF_KEY_REQ], opts[CONF_KEY_RES] = protocol.new_key(), protocol.new_key()
                    self._pending = opts
                    return await self.async_step_show_keys()
                return self.async_create_entry(data=opts)
        cur = user_input or opts
        schema = vol.Schema({
            vol.Required(CONF_WEB_ENABLED, default=bool(cur.get(CONF_WEB_ENABLED, False))): selector.BooleanSelector(),
            vol.Optional(CONF_WEB_URL, description={"suggested_value": cur.get(CONF_WEB_URL, "")}): URL_SELECTOR,
            vol.Optional(CONF_CF_CLIENT_ID, description={"suggested_value": cur.get(CONF_CF_CLIENT_ID, "")}): TEXT_SELECTOR,
            vol.Optional(CONF_CF_CLIENT_SECRET): SECRET_SELECTOR,  # never shown again; empty keeps the stored one
            vol.Optional("clear_token", default=False): selector.BooleanSelector(),
            vol.Required(CONF_INTERVAL, default=int(cur.get(CONF_INTERVAL, DEFAULT_INTERVAL))): INTERVAL_SELECTOR,
        })
        return self.async_show_form(step_id="web", data_schema=schema, errors=errors)

    async def _pair_candidates(self) -> dict[str, str]:
        """Active people only: no system users (e.g. Supervisor), no deactivated users. Id -> name."""
        users = await self.hass.auth.async_get_users()
        return {u.id: u.name or u.id for u in users if u.is_active and not u.system_generated}

    async def async_step_pairing(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Who may create pairing codes besides admins. Stored as user ids; empty = admins only."""
        opts = self._opts()
        candidates = await self._pair_candidates()
        errors: dict[str, str] = {}
        if user_input is not None:
            chosen = user_input.get(CONF_PAIR_USERS) or []
            if not isinstance(chosen, list) or not all(
                    isinstance(u, str) and 0 < len(u) <= MAX_USER_ID and u in candidates for u in chosen):
                errors[CONF_PAIR_USERS] = "unknown_user"
            elif len(set(chosen)) > MAX_PAIR_USERS:
                errors[CONF_PAIR_USERS] = "too_many"
            else:
                opts[CONF_PAIR_USERS] = sorted(set(chosen))
                return self.async_create_entry(data=opts)
        stored = [u for u in opts.get(CONF_PAIR_USERS, []) if u in candidates]
        users = selector.SelectSelector(selector.SelectSelectorConfig(
            options=[selector.SelectOptionDict(value=uid, label=name)
                     for uid, name in sorted(candidates.items(), key=lambda x: x[1].casefold())],
            multiple=True, mode=selector.SelectSelectorMode.LIST))
        # suggested_value (not default), so removing every user really means "admins only"
        schema = vol.Schema({vol.Optional(CONF_PAIR_USERS, description={"suggested_value": stored}): users})
        return self.async_show_form(step_id="pairing", data_schema=schema, errors=errors)

    async def async_step_keys(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            if not user_input.get("confirm"):
                return self.async_abort(reason="keys_unchanged")
            opts = self._opts()
            opts[CONF_KEY_REQ], opts[CONF_KEY_RES] = protocol.new_key(), protocol.new_key()
            self._pending = opts
            return await self.async_step_show_keys()
        return self.async_show_form(step_id="keys", data_schema=vol.Schema({
            vol.Required("confirm", default=False): selector.BooleanSelector()}))

    async def async_step_show_keys(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Shown once: the two keys must be stored as Worker secrets (KEY_REQUEST, KEY_RESPONSE)."""
        if user_input is not None:
            return self.async_create_entry(data=self._pending)
        return self.async_show_form(step_id="show_keys", description_placeholders={
            "key_request": self._pending[CONF_KEY_REQ], "key_response": self._pending[CONF_KEY_RES]})

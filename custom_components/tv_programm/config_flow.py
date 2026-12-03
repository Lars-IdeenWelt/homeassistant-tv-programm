"""Config-Flow: URL eingeben, dann Sender auswählen."""
from __future__ import annotations

import logging
from typing import Any

import aiohttp
import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.const import CONF_NAME
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .const import CONF_CHANNELS, CONF_URL, DEFAULT_NAME, DEFAULT_URL, DOMAIN
from .coordinator import async_fetch
from .xmltv import Channel, parse_channels

_LOGGER = logging.getLogger(__name__)


async def _load_channels(hass: HomeAssistant, url: str) -> dict[str, Channel]:
    data = await async_fetch(hass, url)
    return await hass.async_add_executor_job(parse_channels, data)


def _channel_schema(channels: dict[str, Channel], default: list[str]) -> vol.Schema:
    options = [
        SelectOptionDict(value=c.id, label=f"{c.name} ({c.id})" if c.name != c.id else c.id)
        for c in sorted(channels.values(), key=lambda c: c.name.casefold())
    ]
    return vol.Schema(
        {
            vol.Required(CONF_CHANNELS, default=default): SelectSelector(
                SelectSelectorConfig(
                    options=options,
                    multiple=True,
                    mode=SelectSelectorMode.DROPDOWN,
                    sort=False,
                )
            )
        }
    )


class TvProgrammConfigFlow(ConfigFlow, domain=DOMAIN):
    """Einrichtung der TV-Programm-Integration."""

    VERSION = 1

    def __init__(self) -> None:
        self._data: dict[str, Any] = {}
        self._channels: dict[str, Channel] = {}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            url = user_input[CONF_URL].strip()
            await self.async_set_unique_id(url)
            self._abort_if_unique_id_configured()
            try:
                self._channels = await _load_channels(self.hass, url)
            except (aiohttp.ClientError, TimeoutError):
                errors["base"] = "cannot_connect"
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Fehler beim Lesen der XMLTV-Datei")
                errors["base"] = "invalid_xmltv"
            else:
                if not self._channels:
                    errors["base"] = "no_channels"
                else:
                    self._data = {CONF_NAME: user_input[CONF_NAME], CONF_URL: url}
                    return await self.async_step_channels()

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_NAME, default=DEFAULT_NAME): str,
                    vol.Required(CONF_URL, default=DEFAULT_URL): TextSelector(
                        TextSelectorConfig(type=TextSelectorType.URL)
                    ),
                }
            ),
            errors=errors,
        )

    async def async_step_channels(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None and user_input.get(CONF_CHANNELS):
            return self.async_create_entry(
                title=self._data[CONF_NAME],
                data=self._data,
                options={CONF_CHANNELS: user_input[CONF_CHANNELS]},
            )
        if user_input is not None:
            errors["base"] = "no_selection"
        return self.async_show_form(
            step_id="channels",
            data_schema=_channel_schema(self._channels, []),
            errors=errors,
            description_placeholders={"count": str(len(self._channels))},
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return TvProgrammOptionsFlow()


class TvProgrammOptionsFlow(OptionsFlow):
    """Senderauswahl nachträglich ändern."""

    def __init__(self) -> None:
        self._channels: dict[str, Channel] = {}

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None and user_input.get(CONF_CHANNELS):
            return self.async_create_entry(data={CONF_CHANNELS: user_input[CONF_CHANNELS]})
        if user_input is not None:
            errors["base"] = "no_selection"

        if not self._channels:
            try:
                self._channels = await _load_channels(
                    self.hass, self.config_entry.data[CONF_URL]
                )
            except Exception:  # noqa: BLE001
                return self.async_abort(reason="cannot_connect")

        current = [
            c for c in self.config_entry.options.get(CONF_CHANNELS, []) if c in self._channels
        ]
        return self.async_show_form(
            step_id="init",
            data_schema=_channel_schema(self._channels, current),
            errors=errors,
        )

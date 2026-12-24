"""DataUpdateCoordinator: lädt und parst die XMLTV-Datei."""
from __future__ import annotations

import asyncio
import logging

import aiohttp

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .const import CONF_CHANNELS, CONF_URL, DOMAIN, KEEP_FUTURE, KEEP_PAST, UPDATE_INTERVAL
from .xmltv import Guide, decompress, parse_guide

_LOGGER = logging.getLogger(__name__)


async def async_fetch(hass: HomeAssistant, url: str) -> bytes:
    """Lädt die (ggf. gzip-komprimierte) XMLTV-Datei."""
    session = async_get_clientsession(hass)
    async with asyncio.timeout(180):
        async with session.get(url, headers={"Accept-Encoding": "gzip"}) as resp:
            resp.raise_for_status()
            raw = await resp.read()
    return await hass.async_add_executor_job(decompress, raw)


class TvProgrammCoordinator(DataUpdateCoordinator[Guide]):
    """Hält das geparste Programm vor."""

    config_entry: ConfigEntry

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=UPDATE_INTERVAL,
        )

    @property
    def channel_ids(self) -> list[str]:
        opts = self.config_entry.options
        return list(opts.get(CONF_CHANNELS, self.config_entry.data.get(CONF_CHANNELS, [])))

    async def _async_update_data(self) -> Guide:
        url = self.config_entry.data[CONF_URL]
        try:
            data = await async_fetch(self.hass, url)
        except (aiohttp.ClientError, TimeoutError) as err:
            raise UpdateFailed(f"EPG konnte nicht geladen werden: {err}") from err

        wanted = set(self.channel_ids)
        try:
            guide = await self.hass.async_add_executor_job(
                parse_guide, data, wanted, dt_util.utcnow(), KEEP_PAST, KEEP_FUTURE
            )
        except Exception as err:  # noqa: BLE001 - kaputtes XML soll nicht crashen
            raise UpdateFailed(f"EPG konnte nicht gelesen werden: {err}") from err

        _LOGGER.debug(
            "EPG geladen: %d Sender, %d Sendungen",
            len(guide.channels),
            sum(len(p) for p in guide.programmes.values()),
        )
        return guide

"""Ein Sensor pro Sender: Zustand = aktuelle Sendung."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from . import TvProgrammConfigEntry
from .const import ATTR_MAX_ITEMS, ATTR_WINDOW, DESC_MAX_LEN, DOMAIN
from .coordinator import TvProgrammCoordinator
from .xmltv import Programme


async def async_setup_entry(
    hass: HomeAssistant,
    entry: TvProgrammConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(
        TvChannelSensor(coordinator, cid, idx)
        for idx, cid in enumerate(coordinator.channel_ids)
    )


def _short(text: str | None) -> str | None:
    if text and len(text) > DESC_MAX_LEN:
        return text[: DESC_MAX_LEN - 1].rstrip() + "…"
    return text


def _as_dict(prog: Programme, now: datetime | None = None) -> dict[str, Any]:
    data: dict[str, Any] = {
        "title": prog.title,
        "start": dt_util.as_local(prog.start).isoformat(),
        "end": dt_util.as_local(prog.stop).isoformat(),
    }
    for key, value in (
        ("subtitle", prog.subtitle),
        ("description", _short(prog.description)),
        ("category", prog.category),
        ("episode", prog.episode),
        ("image", prog.image),
    ):
        if value:
            data[key] = value
    if now is not None:
        total = (prog.stop - prog.start).total_seconds()
        done = (now - prog.start).total_seconds()
        data["progress"] = round(max(0.0, min(1.0, done / total)) * 100) if total > 0 else 0
    return data


class TvChannelSensor(CoordinatorEntity[TvProgrammCoordinator], SensorEntity):
    """Aktuelle Sendung eines Senders."""

    _attr_has_entity_name = True
    _attr_icon = "mdi:television-classic"
    # Das Programm gehört nicht in die Recorder-Datenbank
    _unrecorded_attributes = frozenset(
        {"now", "next", "programme", "logo", "channel_id", "order"}
    )

    def __init__(self, coordinator: TvProgrammCoordinator, channel_id: str, order: int) -> None:
        super().__init__(coordinator)
        self._channel_id = channel_id
        self._order = order
        entry = coordinator.config_entry
        self._attr_unique_id = f"{entry.entry_id}_{channel_id}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name=entry.title,
            entry_type=DeviceEntryType.SERVICE,
            manufacturer="XMLTV",
        )
        self._attr_native_value: str | None = None
        self._attr_extra_state_attributes = {}

    @property
    def name(self) -> str:
        channel = self.coordinator.data.channels.get(self._channel_id) if self.coordinator.data else None
        return channel.name if channel else self._channel_id

    @property
    def entity_picture(self) -> str | None:
        channel = self.coordinator.data.channels.get(self._channel_id) if self.coordinator.data else None
        return channel.logo if channel else None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        # Jede Minute neu berechnen, damit "jetzt" und Fortschritt stimmen
        self.async_on_remove(
            async_track_time_change(self.hass, self._minute_tick, second=0)
        )
        self._recalculate()

    @callback
    def _minute_tick(self, _now: datetime) -> None:
        self._recalculate()
        self.async_write_ha_state()

    @callback
    def _handle_coordinator_update(self) -> None:
        self._recalculate()
        super()._handle_coordinator_update()

    @callback
    def _recalculate(self) -> None:
        now = dt_util.utcnow()
        guide = self.coordinator.data
        items = guide.programmes.get(self._channel_id, []) if guide else []
        channel = guide.channels.get(self._channel_id) if guide else None

        current: Programme | None = None
        upcoming: list[Programme] = []
        limit = now + ATTR_WINDOW
        for prog in items:
            if prog.stop <= now:
                continue
            if prog.start > limit:
                break
            if prog.start <= now < prog.stop:
                current = prog
            upcoming.append(prog)
            if len(upcoming) >= ATTR_MAX_ITEMS:
                break

        nxt = next((p for p in upcoming if p.start >= now and p is not current), None)

        self._attr_native_value = current.title if current else None
        self._attr_extra_state_attributes = {
            "channel_id": self._channel_id,
            "channel": channel.name if channel else self._channel_id,
            "logo": channel.logo if channel else None,
            "order": self._order,
            "now": _as_dict(current, now) if current else None,
            "next": _as_dict(nxt) if nxt else None,
            "programme": [_as_dict(p) for p in upcoming],
            "tv_programm": True,
        }

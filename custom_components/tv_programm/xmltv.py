"""Reiner XMLTV-Parser ohne Home-Assistant-Abhängigkeiten."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
import gzip
import io
import xml.etree.ElementTree as ET


@dataclass(slots=True)
class Programme:
    """Eine Sendung."""

    channel: str
    start: datetime
    stop: datetime
    title: str
    subtitle: str | None = None
    description: str | None = None
    category: str | None = None
    image: str | None = None
    episode: str | None = None


@dataclass(slots=True)
class Channel:
    """Ein Sender."""

    id: str
    name: str
    logo: str | None = None


@dataclass(slots=True)
class Guide:
    """Geparstes Programm."""

    channels: dict[str, Channel] = field(default_factory=dict)
    programmes: dict[str, list[Programme]] = field(default_factory=dict)


def decompress(raw: bytes) -> bytes:
    """Entpackt gzip-Daten falls nötig."""
    if raw[:2] == b"\x1f\x8b":
        return gzip.decompress(raw)
    return raw


def parse_time(value: str) -> datetime:
    """Parst eine XMLTV-Zeit wie '20261203201500 +0100'."""
    value = value.strip()
    parts = value.split()
    stamp = parts[0][:14].ljust(14, "0")
    dt = datetime.strptime(stamp, "%Y%m%d%H%M%S")
    tz = timezone.utc
    if len(parts) > 1:
        off = parts[1]
        sign = -1 if off.startswith("-") else 1
        off = off.lstrip("+-")
        tz = timezone(sign * timedelta(hours=int(off[:2]), minutes=int(off[2:4] or 0)))
    return dt.replace(tzinfo=tz)


def _text(elem: ET.Element, tag: str) -> str | None:
    """Erster Text eines Kindelements, bevorzugt deutsch."""
    found = elem.findall(tag)
    if not found:
        return None
    for child in found:
        if child.get("lang", "").lower().startswith("de") and child.text:
            return child.text.strip()
    for child in found:
        if child.text:
            return child.text.strip()
    return None


def _episode(elem: ET.Element) -> str | None:
    for ep in elem.findall("episode-num"):
        if ep.get("system") == "onscreen" and ep.text:
            return ep.text.strip()
    for ep in elem.findall("episode-num"):
        if ep.get("system") == "xmltv_ns" and ep.text:
            try:
                season, episode, _ = (ep.text.split(".") + ["", ""])[:3]
                parts = []
                if season.strip():
                    parts.append(f"S{int(season.split('/')[0]) + 1:02d}")
                if episode.strip():
                    parts.append(f"E{int(episode.split('/')[0]) + 1:02d}")
                return "".join(parts) or None
            except ValueError:
                return None
    return None


def parse_channels(data: bytes) -> dict[str, Channel]:
    """Liest nur die Senderliste (bricht bei der ersten Sendung ab)."""
    channels: dict[str, Channel] = {}
    for _, elem in ET.iterparse(io.BytesIO(data), events=("end",)):
        if elem.tag == "channel":
            cid = elem.get("id")
            if cid:
                icon = elem.find("icon")
                channels[cid] = Channel(
                    id=cid,
                    name=_text(elem, "display-name") or cid,
                    logo=icon.get("src") if icon is not None else None,
                )
            elem.clear()
        elif elem.tag == "programme" and channels:
            break
    return channels


def parse_guide(
    data: bytes,
    wanted: set[str] | None,
    now: datetime,
    keep_past: timedelta,
    keep_future: timedelta,
) -> Guide:
    """Parst Sender und Sendungen für die gewünschten Sender."""
    guide = Guide()
    lower = now - keep_past
    upper = now + keep_future
    for _, elem in ET.iterparse(io.BytesIO(data), events=("end",)):
        tag = elem.tag
        if tag == "channel":
            cid = elem.get("id")
            if cid and (wanted is None or cid in wanted):
                icon = elem.find("icon")
                guide.channels[cid] = Channel(
                    id=cid,
                    name=_text(elem, "display-name") or cid,
                    logo=icon.get("src") if icon is not None else None,
                )
            elem.clear()
        elif tag == "programme":
            cid = elem.get("channel")
            if cid and (wanted is None or cid in wanted):
                try:
                    start = parse_time(elem.get("start", ""))
                    stop_raw = elem.get("stop")
                    stop = parse_time(stop_raw) if stop_raw else None
                except (ValueError, IndexError):
                    elem.clear()
                    continue
                if (stop or start) >= lower and start <= upper:
                    icon = elem.find("icon")
                    guide.programmes.setdefault(cid, []).append(
                        Programme(
                            channel=cid,
                            start=start,
                            stop=stop or start,  # wird unten korrigiert
                            title=_text(elem, "title") or "Unbekannt",
                            subtitle=_text(elem, "sub-title"),
                            description=_text(elem, "desc"),
                            category=_text(elem, "category"),
                            image=icon.get("src") if icon is not None else None,
                            episode=_episode(elem),
                        )
                    )
            elem.clear()

    for cid, items in guide.programmes.items():
        items.sort(key=lambda p: p.start)
        # Fehlende/kaputte Endzeiten mit dem Beginn der nächsten Sendung füllen
        for idx, prog in enumerate(items):
            if prog.stop <= prog.start:
                if idx + 1 < len(items):
                    prog.stop = items[idx + 1].start
                else:
                    prog.stop = prog.start + timedelta(minutes=30)
        # Überlappende Duplikate entfernen
        deduped: list[Programme] = []
        for prog in items:
            if deduped and prog.start == deduped[-1].start:
                continue
            deduped.append(prog)
        guide.programmes[cid] = deduped
        if cid not in guide.channels:
            guide.channels[cid] = Channel(id=cid, name=cid)
    return guide

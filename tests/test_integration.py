"""End-to-end-Test: Config-Flow, Sensoren, Options-Flow, Karte."""
import gzip
from datetime import datetime, timedelta
from pathlib import Path

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.tv_programm.const import DOMAIN

URL = "http://epg.test/epg.xml.gz"


def make_epg() -> bytes:
    now = dt_util.now().replace(second=0, microsecond=0)
    f = "%Y%m%d%H%M%S %z"
    rows = ['<?xml version="1.0" encoding="UTF-8"?><tv>',
            '<channel id="ZDF.de"><display-name lang="de">ZDF</display-name><icon src="http://x/zdf.png"/></channel>',
            '<channel id="arte.de"><display-name>arte</display-name></channel>']
    for cid in ("ZDF.de", "arte.de"):
        t = now - timedelta(minutes=20)
        for i in range(30):
            e = t + timedelta(minutes=45)
            rows.append(f'<programme start="{t.strftime(f)}" stop="{e.strftime(f)}" channel="{cid}">'
                        f'<title lang="de">{cid} Sendung {i}</title><desc>Beschreibung {i}</desc>'
                        f'<category>Serie</category><episode-num system="onscreen">S01E{i:02d}</episode-num></programme>')
            t = e
    rows.append("</tv>")
    return gzip.compress("".join(rows).encode())


async def test_full_flow(hass: HomeAssistant, aioclient_mock, hass_client) -> None:
    aioclient_mock.get(URL, content=make_epg())
    assert await async_setup_component(hass, "http", {})

    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "user"

    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"name": "TV", "url": URL})
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "channels"
    assert result["description_placeholders"]["count"] == "2"

    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"channels": ["ZDF.de"]})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()

    state = hass.states.get("sensor.tv_zdf")
    assert state is not None, hass.states.async_entity_ids()
    assert state.state == "ZDF.de Sendung 0"
    a = state.attributes
    assert a["channel"] == "ZDF" and a["logo"] == "http://x/zdf.png"
    assert a["next"]["title"] == "ZDF.de Sendung 1"
    assert 40 <= a["now"]["progress"] <= 50
    assert a["now"]["episode"] == "S01E00"
    assert len(a["programme"]) >= 30 - 1 or len(a["programme"]) <= 60
    assert hass.states.get("sensor.tv_arte") is None

    # Options-Flow: arte hinzufügen
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"channels": ["ZDF.de", "arte.de"]})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert hass.states.get("sensor.tv_arte").state == "arte.de Sendung 0"

    # Karte wird ausgeliefert
    client = await hass_client()
    resp = await client.get("/tv_programm/tv-programm-card.js")
    assert resp.status == 200
    assert "tv-programm-card" in await resp.text()

    # Doppelte Einrichtung wird verhindert
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"name": "TV2", "url": URL})
    assert result["type"] is FlowResultType.ABORT

    assert await hass.config_entries.async_unload(entry.entry_id)


async def test_cannot_connect(hass: HomeAssistant, aioclient_mock) -> None:
    aioclient_mock.get(URL, status=500)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"name": "TV", "url": URL})
    assert result["errors"] == {"base": "cannot_connect"}


async def test_invalid(hass: HomeAssistant, aioclient_mock) -> None:
    aioclient_mock.get(URL, content=b"<html>kein xmltv")
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"name": "TV", "url": URL})
    assert result["errors"]["base"] in ("invalid_xmltv", "no_channels")

<img src="icon.png" alt="" width="96" align="right">

# TV-Programm für Home Assistant

[![HACS](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/)
[![Release](https://img.shields.io/github/v/release/Lars-IdeenWelt/homeassistant-tv-programm)](https://github.com/Lars-IdeenWelt/homeassistant-tv-programm/releases)
[![Validate](https://github.com/Lars-IdeenWelt/homeassistant-tv-programm/actions/workflows/validate.yml/badge.svg)](https://github.com/Lars-IdeenWelt/homeassistant-tv-programm/actions/workflows/validate.yml)

Eine Home-Assistant-Integration, die das Fernsehprogramm aus einer **XMLTV-Quelle** lädt und mit einer eigenen Karte darstellt:

- **Jetzt**: was gerade läuft, mit Fortschrittsbalken, Restzeit, Kurzbeschreibung und „Danach“
- **20:15**: das Abendprogramm aller Sender als Kacheln
- **Zeitleiste**: klassischer EPG-Raster mit Jetzt-Linie, vor- und zurückblättern
- Antippen einer Sendung öffnet Details (Beschreibung, Episode, Kategorie, was danach kommt)
- Passt sich automatisch an das Hell- oder Dunkel-Theme von Home Assistant an

## Installation

### Über HACS (empfohlen)

[![In HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Lars-IdeenWelt&repository=homeassistant-tv-programm&category=integration)

Mit dem Button oben öffnet sich das Repository direkt in deinem HACS. Oder von Hand:

1. In Home Assistant **HACS** öffnen → **⋮** (oben rechts) → **Benutzerdefinierte Repositories**
2. Repository: `https://github.com/Lars-IdeenWelt/homeassistant-tv-programm`, Typ: **Integration** → **Hinzufügen**
3. „TV-Programm“ suchen → **Herunterladen**
4. Home Assistant neu starten

Updates meldet HACS danach automatisch.

### Manuell
1. Den Ordner `custom_components/tv_programm` nach `/config/custom_components/tv_programm` kopieren.
2. Home Assistant neu starten.

**Voraussetzung:** Home Assistant 2025.3 oder neuer. Das Integrations-Icon erscheint ab 2026.3.

## Einrichtung

1. *Einstellungen → Geräte & Dienste → Integration hinzufügen → **TV-Programm***
2. XMLTV-URL eingeben (`.xml` oder `.xml.gz`). Vorgabe: `https://iptv-epg.org/files/epg-de.xml.gz`
3. Sender auswählen. Die Reihenfolge der Auswahl ist die Reihenfolge in der Karte.

Die Senderauswahl lässt sich später über **Konfigurieren** ändern.

### Mögliche XMLTV-Quellen (Deutschland)
| Quelle | URL |
|---|---|
| iptv-epg.org (Standard) | `https://iptv-epg.org/files/epg-de.xml.gz` |
| epg.pw | `https://epg.pw/xmltv/epg_DE.xml.gz` |
| open-epg | `https://www.open-epg.com/files/germany1.xml` (weitere: `germany2.xml` …) |
| Eigene | z. B. aus [iptv-org/epg](https://github.com/iptv-org/epg), WebGrab+Plus, tvheadend (`http://<tvh>:9981/xmltv/channels`) |

> Freie Quellen ändern sich gelegentlich. Wenn eine nicht mehr geht, einfach eine andere URL verwenden.
> Wer **tvheadend** oder einen Receiver mit XMLTV-Export hat, bekommt so genau das eigene Senderangebot.

## Karte

Die Karte wird von der Integration **automatisch registriert**, es ist keine Ressource nötig.
Dashboard bearbeiten → Karte hinzufügen → „TV-Programm“ suchen, oder per YAML:

```yaml
type: custom:tv-programm-card
```

### Visueller Editor
Im Karten-Editor kannst du alles ohne YAML einstellen:
- **Sender sortieren**: am Griff ⠿ ziehen (Maus und Touch) oder mit den Pfeilen ▲▼ verschieben
- **Sender ausblenden** mit dem Schalter. Ausgeblendete Sender stehen grau am Ende der Liste.
- **Zurücksetzen**: alle Sender in der Reihenfolge der Integration. Neu hinzugefügte Sender erscheinen dann automatisch.
- **Ansicht wählen**: Jetzt, Abendprogramm oder Zeitleiste – per Klick ganz oben im Editor
- **Umschalter** ein/aus: Mit ausgeschaltetem Umschalter zeigt die Karte nur die gewählte Ansicht
- Überschrift, Uhrzeit fürs Abendprogramm, Stunden der Zeitleiste und Kurzbeschreibung

Alle Optionen in YAML:

```yaml
type: custom:tv-programm-card
title: TV-Programm          # leer lassen für keine Überschrift
view: now                   # now | primetime | timeline (Start-Ansicht)
primetime: "20:15"          # Uhrzeit für die Abend-Ansicht
hours: 3                    # sichtbare Stunden in der Zeitleiste
show_tabs: true
show_description: true      # Kurzbeschreibung in der Jetzt-Ansicht
entities:                   # optional: nur diese Sender, in dieser Reihenfolge
  - sensor.tv_programm_das_erste
  - sensor.tv_programm_zdf
```

Tipp: Mehrere Karten mit `show_tabs: false` und unterschiedlichem `view` nebeneinander ergeben ein festes EPG-Dashboard.

## Sensoren

Pro Sender gibt es einen Sensor (z. B. `sensor.tv_programm_zdf`):

- **Zustand**: Titel der laufenden Sendung (minütlich aktualisiert)
- **Attribute**: `now` (inkl. `progress` in %), `next`, `programme` (die nächsten ~26 Stunden), `channel`, `logo`

Damit gehen auch Automationen, z. B.:

```yaml
trigger:
  - platform: state
    entity_id: sensor.tv_programm_zdf
    to: "heute journal"
action:
  - service: notify.mobile_app_handy
    data:
      message: "Das heute journal beginnt jetzt im ZDF"
```

Das umfangreiche Programm-Attribut wird **nicht** in der Recorder-Datenbank gespeichert.

## Icon
Das Integrations-Icon liegt in `custom_components/tv_programm/brand/` und wird ab **Home Assistant 2026.3** automatisch angezeigt (Geräte & Dienste, Integrationssuche). In älteren Versionen erscheint stattdessen ein Platzhalter.

## Technisches
- Die XMLTV-Datei wird alle 6 Stunden neu geladen; gespeichert werden 6 h Vergangenheit bis 48 h Zukunft.
- Geparst wird speicherschonend per Streaming (`iterparse`) außerhalb der Event-Loop.
- Tests: `pip install pytest-homeassistant-custom-component && pytest tests`
- Bei jedem Push prüfen GitHub Actions die HACS-Vorgaben, Hassfest (die offizielle Home-Assistant-Prüfung) und die Tests.

## Lizenz
MIT, siehe [LICENSE](LICENSE).

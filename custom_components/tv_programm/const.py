"""Konstanten für die TV-Programm-Integration."""
from datetime import timedelta

DOMAIN = "tv_programm"

CONF_URL = "url"
CONF_CHANNELS = "channels"

DEFAULT_NAME = "TV-Programm"
DEFAULT_URL = "https://iptv-epg.org/files/epg-de.xml.gz"

# Wie oft die XMLTV-Datei neu geladen wird
UPDATE_INTERVAL = timedelta(hours=6)

# Welcher Zeitraum beim Parsen behalten wird
KEEP_PAST = timedelta(hours=6)
KEEP_FUTURE = timedelta(hours=48)

# Wie viel Programm pro Sender als Attribut ausgeliefert wird
ATTR_WINDOW = timedelta(hours=26)
ATTR_MAX_ITEMS = 60
DESC_MAX_LEN = 400

CARD_URL = "/tv_programm/tv-programm-card.js"
CARD_FILENAME = "tv-programm-card.js"

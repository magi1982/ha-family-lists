"""Constants for Family Lists."""
from __future__ import annotations

DOMAIN = "family_lists"
NAME = "Family Lists"
STORAGE_VERSION = 1

# options
CONF_EXCLUDED = "excluded"
CONF_MAX_CATEGORIES = "max_categories"
CONF_AI_TASK = "ai_task"
CONF_WEB_ENABLED = "web_enabled"
CONF_WEB_URL = "web_url"
CONF_CF_CLIENT_ID = "cf_client_id"
# option name, not a secret (bandit B105)
CONF_CF_CLIENT_SECRET = "cf_client_secret"  # nosec B105 - the name of an option, not a secret
CONF_KEY_REQ = "key_request"
CONF_KEY_RES = "key_response"
CONF_INTERVAL = "interval"
CONF_PAIR_USERS = "pair_users"  # user ids that may pair phones besides admins

DEFAULT_MAX_CATEGORIES = 10
DEFAULT_INTERVAL = 60
MIN_INTERVAL = 30
MAX_INTERVAL = 900
MAX_PAIR_USERS = 20
MAX_USER_ID = 64

# panel
PANEL_URL = "family-lists"
PANEL_COMPONENT = "family-lists-panel"
STATIC_URL = "/family_lists_static"

# timings
LIST_READ_TIMEOUT = 15
AI_TIMEOUT = 60
AI_MAX_ITEMS = 60
HTTP_TIMEOUT = 10
ACTION_COOLDOWN = 30  # seconds: "optimise" (per list) and "sync now" run at most once in this time
FULL_UPLOAD_EVERY = 600  # seconds: upload even without changes, so the page shows "synced recently"
STOP_TIMEOUT = 20  # seconds that an unload waits for a running sync round
MISSING_GRACE = 900  # seconds without an upload while a shared list does not answer

SECRET_OPTIONS = (CONF_CF_CLIENT_SECRET, CONF_KEY_REQ, CONF_KEY_RES)

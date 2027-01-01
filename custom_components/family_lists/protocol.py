"""Web sync protocol: signing, strict validation and the decision what to change (no Home Assistant imports).

Security model (see SECURITY.md):
  * Home Assistant only ever opens outgoing HTTPS connections; nothing on the web can reach the house.
  * Every request is signed with key A, every response with key B (HMAC-SHA256). A response is bound to the
    nonce of its request, so an old answer can never be replayed.
  * From the web only one thing is accepted: "item <random id> is done / not done". Ids are random UUIDs that
    Home Assistant created itself; unknown ids, text, extra fields and oversized answers are dropped.
  * Internal entity ids and to-do uids never leave the house; the web only sees the random ids.
"""
from __future__ import annotations

import hashlib
import hmac
import ipaddress
import json
import re
import secrets
import time
import unicodedata
import uuid
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

VERSION = 1
MAX_RESPONSE_BYTES = 64 * 1024
MAX_LISTS = 50
MAX_ITEMS_PER_LIST = 500
MAX_DONE_PER_LIST = 30
MAX_TEXT = 200
MAX_NAME = 60
MAX_CHANGES = 2000
CLOCK_SKEW = 60  # seconds
KEY_BYTES = 32

_UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
_HEX = re.compile(r"^[0-9a-f]+$")
_CAT_ID = re.compile(r"^[a-z0-9_]{1,24}$")
_KB = re.compile(r"^[a-z_]{1,24}$")
# category colour names (same list as COLORS in frontend/family-lists-style.js)
COLORS = ("pink", "green", "wheat", "red", "butter", "mint", "orange", "paprika", "coffee", "magenta", "blue", "ice",
          "violet", "teal", "brown", "grey")
UI_CATEGORY_COLORS = ("off", "icon", "card")
UI_HIDE = (0, 3, 5, 10, -1)
_EMAIL = re.compile(r"^\s*([^\s@]+)@[^\s@]+\.[^\s@]+\s*(.*)$", re.UNICODE)


class ProtocolError(Exception):
    """Anything that does not look exactly like a valid answer."""


# ----------------------------------------------------------------------------- keys and ids
def new_key() -> str:
    """Random 256-bit key as 64 hex characters."""
    return secrets.token_hex(KEY_BYTES)


def valid_key(key: object) -> bool:
    return isinstance(key, str) and len(key) == 2 * KEY_BYTES and bool(_HEX.match(key))


def new_id() -> str:
    return str(uuid.uuid4())


def is_id(value: object) -> bool:
    return isinstance(value, str) and bool(_UUID.match(value))


# ----------------------------------------------------------------------------- texts
def clean_text(value: object, limit: int) -> str:
    """Printable text only: control, format (bidi) and private-use characters removed, whitespace folded."""
    text = "".join(ch for ch in str(value or "") if unicodedata.category(ch)[0] != "C")
    text = " ".join(text.split())[:limit]
    while len(text.encode("utf-16-le")) // 2 > limit:  # the web page counts an emoji as two
        text = text[:-1]
    return text


def list_label(friendly_name: str) -> str:
    """Name of a list for the web: never an e-mail address.

    Account lists are often called "<e-mail> <list>"; the web gets only "<list>" (or "List" if nothing is left).
    """
    name = clean_text(friendly_name, 120)
    m = _EMAIL.match(name)
    if m:
        name = m.group(2).strip()
    name = name.rstrip(":").strip()
    if "@" in name:
        name = " ".join(w for w in name.split() if "@" not in w)
    return clean_text(name, MAX_NAME) or "Liste"


# ----------------------------------------------------------------------------- url
def normalize_url(value: object) -> str:
    """Accept only https://<host>[/] with a DNS name; returns the origin, raises ValueError otherwise."""
    raw = str(value or "").strip()
    try:
        parts = urlsplit(raw)
        port = parts.port
    except ValueError as err:
        raise ValueError("url") from err
    host = (parts.hostname or "").lower()
    if parts.scheme != "https" or not host or parts.username or parts.password:
        raise ValueError("url")
    if port not in (None, 443) or parts.query or parts.fragment or parts.path not in ("", "/"):
        raise ValueError("url")
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError("url")
    if "." not in host or host.endswith(".local") or host == "localhost" or not re.match(r"^[a-z0-9.-]+$", host):
        raise ValueError("url")
    return f"https://{host}"


# ----------------------------------------------------------------------------- signing
def body_hash(body: bytes) -> str:
    return hashlib.sha256(body).hexdigest()


def request_base(method: str, path: str, ts: int, nonce: str, body: bytes) -> str:
    return f"FL1-REQ\n{method.upper()}\n{path}\n{ts}\n{nonce}\n{body_hash(body)}"


def response_base(req_nonce: str, ts: int, status: int, body: bytes) -> str:
    return f"FL1-RES\n{req_nonce}\n{ts}\n{status}\n{body_hash(body)}"


def sign(key: str, base: str) -> str:
    return hmac.new(bytes.fromhex(key), base.encode(), hashlib.sha256).hexdigest()


def sign_request(key: str, method: str, path: str, body: bytes, now: float | None = None) -> dict[str, str]:
    ts = int(now if now is not None else time.time())
    nonce = secrets.token_hex(16)
    return {"X-FL-Time": str(ts), "X-FL-Nonce": nonce,
            "X-FL-Signature": sign(key, request_base(method, path, ts, nonce, body))}


def verify_response(key: str, req_nonce: str, headers: dict[str, Any], status: int, body: bytes,
                    now: float | None = None) -> None:
    """Raise ProtocolError unless the response was signed with key B for exactly this request."""
    lower = {str(k).lower(): str(v) for k, v in headers.items()}
    ts_raw, sig = lower.get("x-fl-time", ""), lower.get("x-fl-signature", "")
    if not ts_raw.isdigit() or len(ts_raw) > 12 or not sig or len(sig) != 64 or not _HEX.match(sig):
        raise ProtocolError("unsigned")
    ts = int(ts_raw)
    if abs(int(now if now is not None else time.time()) - ts) > CLOCK_SKEW:
        raise ProtocolError("clock")
    expected = sign(key, response_base(req_nonce, ts, status, body))
    if not hmac.compare_digest(expected, sig):
        raise ProtocolError("signature")


# ----------------------------------------------------------------------------- answers from the web
def parse_changes(body: bytes) -> tuple[set[str], set[str]]:
    """Strictly parse {"v":1,"done":[ids],"undone":[ids]}; anything else raises ProtocolError."""
    if len(body) > MAX_RESPONSE_BYTES:
        raise ProtocolError("size")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as err:
        raise ProtocolError("json") from err
    if not isinstance(data, dict) or set(data) != {"v", "done", "undone"} or type(data["v"]) is not int or data["v"] != VERSION:
        raise ProtocolError("schema")
    out = []
    for key in ("done", "undone"):
        ids = data[key]
        if not isinstance(ids, list) or len(ids) > MAX_CHANGES or not all(is_id(i) for i in ids):
            raise ProtocolError("schema")
        out.append(set(ids))
    done, undone = out
    if done & undone:
        raise ProtocolError("schema")
    return done, undone


def parse_ack(body: bytes) -> int:
    """Answer to the list upload: {"v":1,"rev":n}."""
    if len(body) > 1024:
        raise ProtocolError("size")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as err:
        raise ProtocolError("json") from err
    if not isinstance(data, dict) or set(data) != {"v", "rev"} or type(data["v"]) is not int or data["v"] != VERSION:
        raise ProtocolError("schema")
    rev = data["rev"]
    if not isinstance(rev, int) or isinstance(rev, bool) or rev < 0:
        raise ProtocolError("schema")
    return rev


# ----------------------------------------------------------------------------- sign-in with a one-time code
PAIR_TTL = 600  # seconds a code is valid
PAIR_ALPHABET = "0123456789"
IDLE_CHOICES = (0, 7, 30, 90, 180, 365)  # days a paired device may stay unused; 0 = never expires
MAX_DEVICE_NAME = 40
_DEVICE_NAME_BAD = re.compile(r"[\x00-\x1f\x7f<>\"'`\\]")


def new_pair_code() -> str:
    """6 random digits from the OS random source."""
    return "".join(secrets.choice(PAIR_ALPHABET) for _ in range(6))


def pair_hash(key_req: str, code: str) -> str:
    """Only this HMAC leaves the house – the Worker cannot learn the code from its database."""
    return sign(key_req, f"FL1-PAIR\n{code}")


def device_name(value: object) -> str:
    name = _DEVICE_NAME_BAD.sub("", clean_text(value, MAX_DEVICE_NAME)).strip()
    return name or "Gerät"


def build_auth(idle: int, pair: dict[str, Any] | None = None, remove: list[str] | str | None = None,
               decoy: bool = True) -> dict[str, Any]:
    if idle not in IDLE_CHOICES:
        raise ValueError("idle")
    rem: list[str] | str = "all" if remove == "all" else [i for i in (remove or []) if is_id(i)][:100]
    return {"v": VERSION, "idle": idle, "pair": pair, "remove": rem, "decoy": bool(decoy)}


def parse_devices(body: bytes) -> list[dict[str, Any]]:
    """Answer to /api/sync/auth: {"v":1,"devices":[{id,name,created,seen}]} – strictly checked."""
    if len(body) > MAX_RESPONSE_BYTES:
        raise ProtocolError("size")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as err:
        raise ProtocolError("json") from err
    if not isinstance(data, dict) or set(data) != {"v", "devices"} or type(data["v"]) is not int or data["v"] != VERSION:
        raise ProtocolError("schema")
    devs = data["devices"]
    if not isinstance(devs, list) or len(devs) > 100:
        raise ProtocolError("schema")
    out = []
    for d in devs:
        if not isinstance(d, dict) or set(d) != {"id", "name", "created", "seen"} or not is_id(d["id"]):
            raise ProtocolError("schema")
        if not all(type(d[k]) is int and d[k] >= 0 for k in ("created", "seen")) or not isinstance(d["name"], str):
            raise ProtocolError("schema")
        out.append({"id": d["id"], "name": device_name(d["name"]), "created": d["created"], "seen": d["seen"]})
    return out


# ----------------------------------------------------------------------------- id map
@dataclass
class IdMap:
    """Random web ids for lists (by entity) and items (by entity + to-do uid). Stays inside the house."""

    lists: dict[str, str] = field(default_factory=dict)
    items: dict[str, str] = field(default_factory=dict)

    @classmethod
    def load(cls, data: object) -> IdMap:
        data = data if isinstance(data, dict) else {}
        lists = {k: v for k, v in (data.get("lists") or {}).items() if isinstance(k, str) and is_id(v)}
        items = {k: v for k, v in (data.get("items") or {}).items() if isinstance(k, str) and is_id(v)}
        return cls(lists, items)

    def dump(self) -> dict[str, Any]:
        return {"lists": dict(self.lists), "items": dict(self.items)}

    def list_id(self, entity: str) -> str:
        if entity not in self.lists:
            self.lists[entity] = new_id()
        return self.lists[entity]

    def item_id(self, entity: str, uid: str) -> str:
        key = f"{entity}|{uid}"
        if key not in self.items:
            self.items[key] = new_id()
        return self.items[key]

    def lookup(self, web_id: str) -> tuple[str, str] | None:
        for key, value in self.items.items():
            if value == web_id:
                entity, _, uid = key.partition("|")
                return entity, uid
        return None

    def prune(self, keep_items: set[str], keep_lists: set[str]) -> None:
        self.items = {k: v for k, v in self.items.items() if k in keep_items}
        self.lists = {k: v for k, v in self.lists.items() if k in keep_lists}


# ----------------------------------------------------------------------------- snapshot
def build_snapshot(lists: list[dict[str, Any]], ids: IdMap, now: float | None = None, ui: dict[str, Any] | None = None,
                   keep: set[str] | None = None) -> dict[str, Any]:
    """Snapshot for the web.

    `lists`: [{"entity", "name", "categories": [{"id","name"}], "items": [todo items], "map": {summary: cat}}]
    Returns the JSON-ready payload; prunes ids of items that are gone.
    `keep`: shared lists that cannot be read right now; their ids stay.
    """
    keep_items: set[str] = set()
    keep_lists: set[str] = set()
    out = []
    for lst in lists[:MAX_LISTS]:
        entity = lst["entity"]
        keep_lists.add(entity)
        cats = [{"id": c["id"], "name": clean_text(c.get("name"), 40) or "?",
                 "k": c["kb"] if isinstance(c.get("kb"), str) and _KB.match(c["kb"]) else "",
                 "co": c["color"] if c.get("color") in COLORS else ""}
                for c in lst.get("categories", []) if _CAT_ID.match(str(c.get("id", "")))][:21]
        cat_ids = {c["id"] for c in cats}
        items = []
        open_items = [i for i in lst.get("items", []) if i.get("status") == "needs_action"]
        done_items = [i for i in lst.get("items", []) if i.get("status") == "completed"][:MAX_DONE_PER_LIST]
        for it in (open_items + done_items)[:MAX_ITEMS_PER_LIST]:
            uid, summary = it.get("uid"), it.get("summary")
            if not isinstance(uid, str) or not uid or not summary:
                continue
            keep_items.add(f"{entity}|{uid}")
            cat = lst.get("map", {}).get(summary, "other")
            items.append({"id": ids.item_id(entity, uid), "t": clean_text(summary, MAX_TEXT),
                          "c": cat if cat in cat_ids else "other", "d": it.get("status") == "completed"})
        out.append({"id": ids.list_id(entity), "name": list_label(lst.get("name", "")), "cats": cats, "items": items})
    if keep:
        keep_lists |= keep
        keep_items |= {k for k in ids.items if k.split("|", 1)[0] in keep}
    ids.prune(keep_items, keep_lists)
    ui = ui or {}
    ui_out = {"cc": ui.get("category_colors") if ui.get("category_colors") in UI_CATEGORY_COLORS else "icon",
              "hide": ui.get("hide_done_after") if ui.get("hide_done_after") in UI_HIDE
              and not isinstance(ui.get("hide_done_after"), bool) else 5}
    return {"v": VERSION, "at": int(now if now is not None else time.time()), "ui": ui_out, "lists": out}


def snapshot_hash(snapshot: dict[str, Any]) -> str:
    """Hash without the time stamp, to upload only when something changed."""
    rest = {k: v for k, v in snapshot.items() if k != "at"}
    return hashlib.sha256(json.dumps(rest, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


# ----------------------------------------------------------------------------- what to do in the house
@dataclass(frozen=True)
class Action:
    entity: str
    uid: str
    status: str  # "completed" or "needs_action"


def plan_actions(done: set[str], undone: set[str], ids: IdMap, current: dict[str, dict[str, str]],
                 included: set[str]) -> list[Action]:
    """Turn web changes into status changes.

    `current`: {entity: {uid: status}} as read from Home Assistant right now.
    Only ids that we created, of lists that are still shared, whose status really differs, are used.
    """
    actions = []
    for web_id, status in [(i, "completed") for i in sorted(done)] + [(i, "needs_action") for i in sorted(undone)]:
        hit = ids.lookup(web_id)
        if hit is None:
            continue
        entity, uid = hit
        if entity not in included:
            continue
        now_status = current.get(entity, {}).get(uid)
        if now_status is None or now_status == status:
            continue
        actions.append(Action(entity, uid, status))
    return actions

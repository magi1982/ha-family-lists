"""Security-relevant tests for the web sync protocol (signatures, strict parsing, id handling)."""
import importlib.util
import json
import pathlib
import sys

import pytest

_path = pathlib.Path(__file__).parents[1] / "custom_components/family_lists/protocol.py"
_spec = importlib.util.spec_from_file_location("fl_protocol", _path)
P = importlib.util.module_from_spec(_spec)
sys.modules["fl_protocol"] = P
_spec.loader.exec_module(P)

KA, KB = P.new_key(), P.new_key()
NOW = 1_800_000_000


def signed_response(body: bytes, nonce: str, key: str = KB, ts: int = NOW, status: int = 200) -> dict:
    return {"X-FL-Time": str(ts), "X-FL-Signature": P.sign(key, P.response_base(nonce, ts, status, body))}


# ----------------------------------------------------------------------------- keys / ids
def test_keys_are_random_256_bit_hex():
    assert P.valid_key(KA) and P.valid_key(KB) and KA != KB
    assert not P.valid_key("abc") and not P.valid_key(None) and not P.valid_key("Z" * 64)


def test_ids_are_uuid4():
    i = P.new_id()
    assert P.is_id(i)
    assert not P.is_id("todo.einkauf") and not P.is_id(i.upper()) and not P.is_id(i + "x") and not P.is_id(5)


# ----------------------------------------------------------------------------- url
@pytest.mark.parametrize("url", ["https://lists.example.org", "https://lists.example.org/", " https://A.Example.ORG "])
def test_url_ok(url):
    assert P.normalize_url(url).startswith("https://") and P.normalize_url(url).islower()


@pytest.mark.parametrize("url", [
    "http://lists.example.org", "https://192.168.1.10", "https://[::1]", "https://localhost", "https://ha.local",
    "https://user:pw@lists.example.org", "https://lists.example.org:8443", "https://lists.example.org/path",
    "https://lists.example.org/?x=1", "https://lists.example.org/#f", "ftp://lists.example.org", "", None,
    "https://exa mple.org", "javascript:alert(1)", "https://example"])
def test_url_rejected(url):
    with pytest.raises(ValueError):
        P.normalize_url(url)


# ----------------------------------------------------------------------------- texts
def test_list_label_never_shows_email():
    assert P.list_label("lea@example.org Einkaufsliste") == "Einkaufsliste"
    assert P.list_label("lea@example.org Bevorstehende kosten:") == "Bevorstehende kosten"
    assert P.list_label("x@example.org") == "Liste"
    assert "@" not in P.list_label("Liste von tom@example.org")
    assert P.list_label("Hornbach") == "Hornbach"


def test_clean_text_removes_control_and_bidi():
    assert P.clean_text("Mi\u202eLch\x00\n  2x", 50) == "MiLch 2x"
    assert len(P.clean_text("a" * 500, 200)) == 200


# ----------------------------------------------------------------------------- signatures
def test_request_signature_is_verifiable():
    body = b'{"a":1}'
    h = P.sign_request(KA, "PUT", "/api/sync/lists", body, now=NOW)
    base = P.request_base("PUT", "/api/sync/lists", NOW, h["X-FL-Nonce"], body)
    assert h["X-FL-Signature"] == P.sign(KA, base)
    assert len(h["X-FL-Nonce"]) == 32


def test_valid_response_passes():
    body = b'{"v":1,"done":[],"undone":[]}'
    P.verify_response(KB, "n1", signed_response(body, "n1"), 200, body, now=NOW)


@pytest.mark.parametrize("case", ["wrong_key", "request_key", "other_nonce", "tampered", "old", "future", "no_sig",
                                  "bad_time", "status"])
def test_bad_responses_rejected(case):
    body = b'{"v":1,"done":[],"undone":[]}'
    headers = {
        "wrong_key": signed_response(body, "n1", key=P.new_key()),
        "request_key": signed_response(body, "n1", key=KA),  # a request signature can never pass as an answer
        "other_nonce": signed_response(body, "n0"),  # replay of an older answer
        "tampered": signed_response(b'{"v":1,"done":["x"],"undone":[]}', "n1"),
        "old": signed_response(body, "n1", ts=NOW - 61),
        "future": signed_response(body, "n1", ts=NOW + 61),
        "no_sig": {"X-FL-Time": str(NOW)},
        "bad_time": {"X-FL-Time": "abc", "X-FL-Signature": "0" * 64},
        "status": signed_response(body, "n1", status=500),
    }[case]
    with pytest.raises(P.ProtocolError):
        P.verify_response(KB, "n1", headers, 200, body, now=NOW)


def test_header_names_case_insensitive():
    body = b"{}"
    h = {k.lower(): v for k, v in signed_response(body, "n1").items()}
    P.verify_response(KB, "n1", h, 200, body, now=NOW)


# ----------------------------------------------------------------------------- strict parsing
def test_parse_changes_ok():
    a, b = P.new_id(), P.new_id()
    done, undone = P.parse_changes(json.dumps({"v": 1, "done": [a], "undone": [b]}).encode())
    assert done == {a} and undone == {b}


@pytest.mark.parametrize("payload", [
    b"", b"null", b"[]", b"{}", b'{"v":2,"done":[],"undone":[]}', b'{"v":1,"done":[]}',
    b'{"v":1,"done":[],"undone":[],"cmd":"rm"}', b'{"v":1,"done":["todo.einkauf"],"undone":[]}',
    b'{"v":1,"done":"x","undone":[]}', b'{"v":1,"done":[1],"undone":[]}', b'\xff\xfe',
    b'{"v":true,"done":[],"undone":[]}'])
def test_parse_changes_rejects_everything_else(payload):
    with pytest.raises(P.ProtocolError):
        P.parse_changes(payload)


def test_parse_changes_rejects_overlap_and_size():
    a = P.new_id()
    with pytest.raises(P.ProtocolError):
        P.parse_changes(json.dumps({"v": 1, "done": [a], "undone": [a]}).encode())
    with pytest.raises(P.ProtocolError):
        P.parse_changes(b" " * (P.MAX_RESPONSE_BYTES + 1))


def test_parse_ack():
    assert P.parse_ack(b'{"v":1,"rev":3}') == 3
    for bad in (b'{"v":1,"rev":-1}', b'{"v":1,"rev":true}', b'{"v":1,"rev":"3"}', b'{"v":1,"rev":3,"x":1}'):
        with pytest.raises(P.ProtocolError):
            P.parse_ack(bad)


# ----------------------------------------------------------------------------- snapshot / ids
def _lists():
    return [{"entity": "todo.einkauf", "name": "lea@example.org Einkaufsliste",
             "categories": [{"id": "dairy", "name": "Milch"}, {"id": "other", "name": "Sonstiges"},
                            {"id": "BAD ID", "name": "x"}],
             "items": [{"uid": "u1", "summary": "Milch", "status": "needs_action"},
                       {"uid": "u2", "summary": "Brot", "status": "completed"},
                       {"uid": "", "summary": "no uid", "status": "needs_action"}],
             "map": {"Milch": "dairy", "Brot": "bakery"}}]


def test_snapshot_hides_internal_ids_and_email():
    ids = P.IdMap()
    snap = P.build_snapshot(_lists(), ids, now=NOW)
    raw = json.dumps(snap)
    assert "todo.einkauf" not in raw and "u1" not in raw and "@" not in raw
    lst = snap["lists"][0]
    assert lst["name"] == "Einkaufsliste" and P.is_id(lst["id"])
    assert [c["id"] for c in lst["cats"]] == ["dairy", "other"]
    assert all(set(c) == {"id", "name", "k", "co"} for c in lst["cats"])
    assert snap["ui"] == {"cc": "icon", "hide": 5}
    assert {i["t"]: (i["c"], i["d"]) for i in lst["items"]} == {"Milch": ("dairy", False), "Brot": ("other", True)}


def test_ids_are_stable_and_pruned():
    ids = P.IdMap()
    a = P.build_snapshot(_lists(), ids, now=NOW)
    b = P.build_snapshot(_lists(), ids, now=NOW + 5)
    assert a["lists"] == b["lists"] and P.snapshot_hash(a) == P.snapshot_hash(b)
    P.build_snapshot([], ids)
    assert ids.items == {} and ids.lists == {}
    restored = P.IdMap.load({"lists": {"todo.a": "nope"}, "items": {"todo.a|1": P.new_id()}})
    assert restored.lists == {} and len(restored.items) == 1


def test_snapshot_limits():
    big = [{"entity": f"todo.l{n}", "name": "L", "categories": [], "map": {},
            "items": [{"uid": str(i), "summary": "x" * 999, "status": "needs_action"} for i in range(700)]}
           for n in range(60)]
    snap = P.build_snapshot(big, P.IdMap())
    assert len(snap["lists"]) == P.MAX_LISTS
    assert all(len(lst["items"]) == P.MAX_ITEMS_PER_LIST for lst in snap["lists"])
    assert all(len(i["t"]) == P.MAX_TEXT for i in snap["lists"][0]["items"])


# ----------------------------------------------------------------------------- what may change in the house
def test_plan_actions_only_known_shared_and_different():
    ids = P.IdMap()
    P.build_snapshot(_lists(), ids)
    milk, bread = ids.item_id("todo.einkauf", "u1"), ids.item_id("todo.einkauf", "u2")
    current = {"todo.einkauf": {"u1": "needs_action", "u2": "completed"}}
    acts = P.plan_actions({milk, P.new_id()}, {bread}, ids, current, {"todo.einkauf"})
    assert acts == [P.Action("todo.einkauf", "u1", "completed"), P.Action("todo.einkauf", "u2", "needs_action")]
    # already in that state -> nothing
    assert P.plan_actions({milk}, set(), ids, {"todo.einkauf": {"u1": "completed"}}, {"todo.einkauf"}) == []
    # list no longer shared -> nothing
    assert P.plan_actions({milk}, set(), ids, current, set()) == []
    # item deleted meanwhile -> nothing
    assert P.plan_actions({milk}, set(), ids, {"todo.einkauf": {}}, {"todo.einkauf"}) == []


def test_snapshot_ui_and_category_style_are_checked():
    lists = [{"entity": "todo.e", "name": "E", "map": {}, "items": [],
              "categories": [{"id": "dairy", "name": "Milch", "kb": "dairy", "color": "ice"},
                             {"id": "c1", "name": "X", "kb": "<script>", "color": "red;x"}]}]
    snap = P.build_snapshot(lists, P.IdMap(), ui={"category_colors": "card", "hide_done_after": -1})
    assert snap["ui"] == {"cc": "card", "hide": -1}
    assert snap["lists"][0]["cats"] == [{"id": "dairy", "name": "Milch", "k": "dairy", "co": "ice"},
                                        {"id": "c1", "name": "X", "k": "", "co": ""}]
    assert P.build_snapshot(lists, P.IdMap(), ui={"category_colors": "x", "hide_done_after": "5"})["ui"] == {"cc": "icon", "hide": 5}


def test_text_length_like_the_web_page():
    """JavaScript counts an emoji as two: a long text with emoji must still fit the schema of the page."""
    for text in ("🍎" * 300, "a" * 199 + "🍎🍎", "a" * 300):
        out = P.clean_text(text, P.MAX_TEXT)
        assert 199 <= len(out.encode("utf-16-le")) // 2 <= P.MAX_TEXT
    assert len(P.list_label("🍎" * 31).encode("utf-16-le")) // 2 <= P.MAX_NAME


def test_ids_of_a_list_without_answer_stay():
    ids = P.IdMap()
    P.build_snapshot(_lists(), ids)
    before = dict(ids.items), dict(ids.lists)
    P.build_snapshot([], ids, keep={lst["entity"] for lst in _lists()})
    assert (ids.items, ids.lists) == before
    P.build_snapshot([], ids)
    assert not ids.items

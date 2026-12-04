"""Python (Home Assistant) and JavaScript (Worker) must agree on every signature byte."""
import importlib.util
import json
import pathlib
import shutil
import subprocess  # nosec B404 - runs the local node binary with fixed arguments in tests only
import sys

import pytest

ROOT = pathlib.Path(__file__).parents[1]
_spec = importlib.util.spec_from_file_location("fl_protocol_interop", ROOT / "custom_components/family_lists/protocol.py")
P = importlib.util.module_from_spec(_spec)
sys.modules["fl_protocol_interop"] = P
_spec.loader.exec_module(P)
NODE = shutil.which("node")


def _run(*args):
    out = subprocess.run([NODE, str(ROOT / "tests/interop.mjs"), *map(str, args)],  # noqa: S603  # nosec B603
                         capture_output=True, text=True, check=True, timeout=30)
    return json.loads(out.stdout)


@pytest.mark.skipif(NODE is None, reason="node not installed")
@pytest.mark.parametrize("body", [b"", b'{"v":1,"lists":[{"t":"M\xc3\xbcesli \xe2\x80\x9eBio\xe2\x80\x9c"}]}'])
def test_python_request_verifies_in_worker_and_answer_verifies_in_python(body):
    ka, kb, now = P.new_key(), P.new_key(), 1_800_000_000
    h = P.sign_request(ka, "PUT", "/api/sync/lists", body, now=now)
    res = _run(ka, kb, "PUT", "/api/sync/lists", h["X-FL-Time"], h["X-FL-Nonce"], h["X-FL-Signature"], body.hex(), now)
    assert res["ok"], res
    P.verify_response(kb, h["X-FL-Nonce"], {"X-FL-Time": res["X-FL-Time"], "X-FL-Signature": res["X-FL-Signature"]},
                      200, body, now=now)


@pytest.mark.skipif(NODE is None, reason="node not installed")
def test_worker_rejects_python_signature_with_wrong_key():
    ka, now = P.new_key(), 1_800_000_000
    h = P.sign_request(ka, "GET", "/api/sync/changes", b"", now=now)
    res = _run(P.new_key(), P.new_key(), "GET", "/api/sync/changes", h["X-FL-Time"], h["X-FL-Nonce"], h["X-FL-Signature"], "", now)
    assert res == {"ok": False, "error": "signature"}

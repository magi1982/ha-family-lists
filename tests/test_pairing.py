"""Sign-in with a one-time code: code, HMAC (same as the Worker), device answer and QR code."""
import importlib.util
import json
import pathlib
import shutil
import subprocess  # nosec B404 - runs the local node binary with fixed arguments in tests only
import sys

import pytest

ROOT = pathlib.Path(__file__).parents[1]


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, ROOT / "custom_components/family_lists" / file)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


P = _load("fl_protocol_pair", "protocol.py")
Q = _load("fl_qr_pair", "qrcodegen.py")
NODE = shutil.which("node")
UUID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e"


def test_code_is_six_random_digits():
    codes = {P.new_pair_code() for _ in range(200)}
    assert all(len(c) == 6 and c.isdigit() for c in codes)
    assert len(codes) > 150


@pytest.mark.skipif(NODE is None, reason="node not installed")
def test_pair_hash_matches_worker():
    key = P.new_key()
    js = ("import('./worker/src/security.js').then(async (m) => "
          f"console.log(await m.hmacHex('{key}', 'FL1-PAIR\\n482913')))")
    out = subprocess.run([NODE, "-e", js], capture_output=True, text=True, check=True, timeout=30, cwd=ROOT)  # nosec B603
    assert out.stdout.strip() == P.pair_hash(key, "482913")


def test_build_auth_is_strict():
    assert P.build_auth(90) == {"v": 1, "idle": 90, "pair": None, "remove": [], "decoy": True}
    assert P.build_auth(90, decoy=False)["decoy"] is False
    assert P.build_auth(0, remove="all")["remove"] == "all"
    assert P.build_auth(7, remove=[UUID, "todo.x", "<b>"])["remove"] == [UUID]
    with pytest.raises(ValueError):
        P.build_auth(5)


def test_device_name_is_cleaned():
    assert P.device_name('Handy <A> "x"') == "Handy A x"
    assert P.device_name("\u202e\x00") == "Gerät"
    assert len(P.device_name("x" * 100)) == 40


def test_parse_devices_strict():
    ok = {"v": 1, "devices": [{"id": UUID, "name": "Handy A", "created": 1, "seen": 2}]}
    assert P.parse_devices(json.dumps(ok).encode())[0]["name"] == "Handy A"
    bad = [
        {"v": 1, "devices": [{"id": "x", "name": "a", "created": 1, "seen": 2}]},
        {"v": 1, "devices": [{"id": UUID, "name": "a", "created": True, "seen": 2}]},
        {"v": 1, "devices": [{"id": UUID, "name": "a", "created": 1, "seen": 2, "ip": "1.2.3.4"}]},
        {"v": 1, "devices": {}}, {"v": 2, "devices": []}, {"v": 1},
    ]
    for b in bad:
        with pytest.raises(P.ProtocolError):
            P.parse_devices(json.dumps(b).encode())
    with pytest.raises(P.ProtocolError):
        P.parse_devices(b"not json")


def test_qr_code_holds_the_link():
    code = Q.QrCode.encode_text("https://lists.example.org/#pair=482913", Q.QrCode.Ecc.MEDIUM)
    assert 25 <= code.get_size() <= 41

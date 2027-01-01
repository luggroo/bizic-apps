"""Assemble the app-owned browser code with the exact locked language data."""
import base64
import re


def replace_wasm(source, wasm):
    if not wasm.startswith(b'\x00asm\x01\x00\x00\x00'):
        raise ValueError('Invalid browser WASM')
    if not source.startswith(b'globalThis.tujiaCoreData='):
        raise ValueError('Invalid locked website keyboard bundle')
    encoded = base64.b64encode(wasm)
    result, count = re.subn(
        rb'("wasm":")[A-Za-z0-9+/=]+(")',
        lambda m: m[1] + encoded + m[2],
        source,
    )
    if count != 1:
        raise ValueError('Expected one WASM field in locked website keyboard bundle')
    return result

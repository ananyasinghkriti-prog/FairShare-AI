"""Asymmetric (ES256/JWKS) session verification, matching Supabase's key model.

Supabase publishes an EC P-256 JWKS endpoint and signs access tokens with ES256.
These tests build a local key pair and point the verifier at a stub JWKS so the
asymmetric path is exercised without calling the network.
"""

import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException
from jose import jwk, jwt
from jose.utils import base64url_encode


def _build_keypair():
    private_key = ec.generate_private_key(ec.SECP256R1())
    numbers = private_key.private_numbers()
    public = private_key.public_key().public_numbers()

    def b64(value: int) -> str:
        return base64url_encode(value.to_bytes(32, "big")).decode()

    kid = "test-key-1"
    public_jwk = {
        "alg": "ES256",
        "crv": "P-256",
        "ext": True,
        "key_ops": ["verify"],
        "kid": kid,
        "kty": "EC",
        "use": "sig",
        "x": b64(public.x),
        "y": b64(public.y),
    }
    private_jwk = {**public_jwk, "d": b64(numbers.private_value)}
    return kid, public_jwk, private_jwk


def _sign(private_jwk, kid: str, sub: str = "es-user") -> str:
    signing_key = jwk.construct(private_jwk, "ES256")
    payload = {
        "sub": sub,
        "email": "es-user@example.edu",
        "aud": "authenticated",
        "user_metadata": {"full_name": "ES User", "requested_role": "student"},
    }
    return jwt.encode(payload, signing_key, algorithm="ES256", headers={"kid": kid})


def test_es256_token_is_verified_against_jwks(monkeypatch):
    from app.core import security

    kid, public_jwk, private_jwk = _build_keypair()
    monkeypatch.setattr(security, "_load_jwks", lambda: {"keys": [public_jwk]})

    token = _sign(private_jwk, kid)
    claims = security.decode_access_token(token)
    assert claims["sub"] == "es-user"
    assert claims["aud"] == "authenticated"


def test_es256_token_from_unknown_key_is_rejected(monkeypatch):
    from app.core import security

    _, public_jwk, _ = _build_keypair()
    _, _, other_private_jwk = _build_keypair()
    monkeypatch.setattr(security, "_load_jwks", lambda: {"keys": [public_jwk]})

    foreign_token = _sign(other_private_jwk, "wrong-kid")
    with pytest.raises(HTTPException) as exc:
        security.decode_access_token(foreign_token)
    assert exc.value.status_code in (401, 503)

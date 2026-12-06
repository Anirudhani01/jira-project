"""GET /api/v1/auth/config (M2): what the sign-in pages need to avoid dead-end links.

Public and read-only: no session, no CSRF token, no cookie set, and nothing beyond the two
documented fields."""

import pytest

from tests.integration.auth_support import auth_client, signup, unique_email
from tests.integration.tenancy_support import verified_user

CONFIG = "/api/v1/auth/config"


async def test_signup_enabled_without_a_hint() -> None:
    async with auth_client(signup_enabled=True) as http:
        response = await http.get(CONFIG)
    assert response.status_code == 200
    assert response.json() == {"signup_enabled": True, "demo_hint": None}


async def test_signup_disabled_reports_false_and_signup_itself_stays_closed() -> None:
    async with auth_client(signup_enabled=False) as http:
        config = await http.get(CONFIG)
        attempt = await signup(http, unique_email())
    assert config.json()["signup_enabled"] is False
    assert attempt.status_code == 404  # the server still enforces it; the flag is only a hint


@pytest.mark.parametrize(
    ("configured", "served"),
    [
        (
            "Demo: demo@example.com / password on request",
            "Demo: demo@example.com / password on request",
        ),
        ("   ", None),
        (None, None),
    ],
)
async def test_demo_hint_is_served_only_when_set(
    configured: str | None, served: str | None
) -> None:
    async with auth_client(demo_hint=configured) as http:
        response = await http.get(CONFIG)
    assert response.json()["demo_hint"] == served


async def test_is_public_read_only_and_exposes_only_the_two_fields() -> None:
    async with auth_client(signup_enabled=False, demo_hint="Try the demo") as http:
        http.cookies.clear()
        anonymous = await http.get(CONFIG, headers={"Origin": "https://elsewhere.example"})
        posted = await http.post(CONFIG, json={})
    assert anonymous.status_code == 200
    assert set(anonymous.json()) == {"signup_enabled", "demo_hint"}
    assert "set-cookie" not in anonymous.headers
    assert posted.status_code == 405


async def test_same_answer_for_signed_in_users() -> None:
    async with auth_client(signup_enabled=True) as http:
        await verified_user(http)  # signs up, verifies and logs in on this client
        session = await http.get("/api/v1/auth/session")
        response = await http.get(CONFIG)
    assert session.status_code == 200
    assert response.status_code == 200
    assert response.json() == {"signup_enabled": True, "demo_hint": None}

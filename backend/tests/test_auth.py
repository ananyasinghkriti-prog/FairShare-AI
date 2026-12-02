"""Authentication: token validation, profile provisioning and role safety."""

PROTECTED = ["/api/v1/profiles/me", "/api/v1/projects", "/api/v1/notifications"]


def test_protected_routes_require_a_token(client):
    for path in PROTECTED:
        assert client.get(path).status_code == 401, path


def test_invalid_token_is_rejected(client):
    response = client.get("/api/v1/profiles/me", headers={"Authorization": "Bearer not-a-valid-jwt"})
    assert response.status_code == 401


def test_first_request_provisions_profile_from_claims(client, auth_headers):
    headers = auth_headers("stu-1", full_name="Stu One", role="student")
    response = client.get("/api/v1/profiles/me", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == "stu-1"
    assert body["email"] == "stu-1@example.edu"
    assert body["full_name"] == "Stu One"
    assert body["role"] == "student"


def test_provisioning_is_idempotent(client, auth_headers):
    headers = auth_headers("stu-repeat")
    first = client.get("/api/v1/profiles/me", headers=headers).json()
    second = client.get("/api/v1/profiles/me", headers=headers).json()
    assert first["id"] == second["id"]
    assert first["created_at"] == second["created_at"]


def test_faculty_role_cannot_be_self_requested(client, auth_headers):
    # Faculty access is granted by an administrator, never through signup claims.
    response = client.get("/api/v1/profiles/me", headers=auth_headers("fac-1", role="faculty"))
    assert response.status_code == 200
    assert response.json()["role"] == "student"


def test_administrator_cannot_be_self_assigned(client, auth_headers):
    response = client.get("/api/v1/profiles/me", headers=auth_headers("fake-admin", role="administrator"))
    assert response.status_code == 200
    assert response.json()["role"] == "student"


def test_profile_update_only_touches_own_fields(client, auth_headers):
    headers = auth_headers("stu-2")
    client.get("/api/v1/profiles/me", headers=headers)
    response = client.patch(
        "/api/v1/profiles/me",
        json={"course": "Computer Science", "enrollment_number": "E-123"},
        headers=headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["course"] == "Computer Science"
    assert body["enrollment_number"] == "E-123"
    assert body["role"] == "student"  # role is not part of ProfileUpdate


def test_deactivated_account_is_blocked(client, auth_headers, db_session):
    from app.models.profile import Profile

    headers = auth_headers("stu-banned")
    client.get("/api/v1/profiles/me", headers=headers)
    profile = db_session.get(Profile, "stu-banned")
    profile.is_active = False
    db_session.commit()

    assert client.get("/api/v1/profiles/me", headers=headers).status_code == 403

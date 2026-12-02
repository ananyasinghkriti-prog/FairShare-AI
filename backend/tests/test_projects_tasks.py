"""Project lifecycle, membership/authorization and task flows end to end."""


def _create_project(client, headers, name="Capstone", **extra):
    payload = {"name": name, "visibility": "private", **extra}
    response = client.post("/api/v1/projects", json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


# --- Projects ----------------------------------------------------------------


def test_project_creation_sets_owner_membership(client, auth_headers):
    owner = auth_headers("owner-1", full_name="Owner One")
    project = _create_project(client, owner)
    assert project["owner_id"] == "owner-1"
    assert project["my_role"] == "owner"

    members = client.get(f"/api/v1/projects/{project['id']}/members", headers=owner).json()
    assert len(members) == 1
    assert members[0]["profile_id"] == "owner-1"
    assert members[0]["role"] == "owner"

    timeline = client.get(f"/api/v1/projects/{project['id']}/timeline", headers=owner).json()
    assert any(event["event_type"] == "project.created" for event in timeline)


def test_owner_sees_project_in_list(client, auth_headers):
    owner = auth_headers("owner-2")
    project = _create_project(client, owner)
    listing = client.get("/api/v1/projects", headers=owner).json()
    assert any(item["id"] == project["id"] for item in listing)


def test_private_project_invisible_to_outsiders(client, auth_headers):
    owner = auth_headers("owner-3")
    outsider = auth_headers("outsider-1")
    project = _create_project(client, owner)

    assert client.get(f"/api/v1/projects/{project['id']}", headers=outsider).status_code == 403
    assert client.get("/api/v1/projects", headers=outsider).json() == []


def test_public_project_is_visible_to_any_signed_in_user(client, auth_headers):
    owner = auth_headers("owner-4")
    stranger = auth_headers("stranger-1")
    project = _create_project(client, owner, visibility="public")
    response = client.get(f"/api/v1/projects/{project['id']}", headers=stranger)
    assert response.status_code == 200
    assert response.json()["my_role"] is None


def test_only_manager_can_update_project(client, auth_headers):
    owner = auth_headers("owner-5")
    other = auth_headers("outsider-2")
    project = _create_project(client, owner)

    ok = client.patch(f"/api/v1/projects/{project['id']}", json={"name": "Renamed"}, headers=owner)
    assert ok.status_code == 200
    assert ok.json()["name"] == "Renamed"

    denied = client.patch(f"/api/v1/projects/{project['id']}", json={"name": "Nope"}, headers=other)
    assert denied.status_code == 403


def test_delete_requires_owner(client, auth_headers):
    owner = auth_headers("owner-6")
    project = _create_project(client, owner)
    assert client.delete(f"/api/v1/projects/{project['id']}", headers=owner).status_code == 204
    assert client.get(f"/api/v1/projects/{project['id']}", headers=owner).status_code == 404


# --- Invitations & membership -------------------------------------------------


def test_invitation_acceptance_grants_membership(client, auth_headers):
    owner = auth_headers("owner-7")
    mate = auth_headers("mate-1", email="mate1@example.edu")
    project = _create_project(client, owner)

    invite = client.post(
        f"/api/v1/projects/{project['id']}/invitations",
        json={"email": "mate1@example.edu", "role": "developer"},
        headers=owner,
    )
    assert invite.status_code == 201, invite.text
    token = invite.json()["token"]

    pending = client.get("/api/v1/invitations/mine", headers=mate).json()
    assert any(item["token"] == token for item in pending)

    accepted = client.post(f"/api/v1/invitations/{token}/accept", headers=mate)
    assert accepted.status_code == 200, accepted.text
    assert accepted.json()["role"] == "developer"

    assert client.get(f"/api/v1/projects/{project['id']}", headers=mate).status_code == 200


def test_invitation_cannot_be_accepted_by_wrong_account(client, auth_headers):
    owner = auth_headers("owner-8")
    wrong = auth_headers("wrong-1", email="wrong@example.edu")
    project = _create_project(client, owner)
    token = client.post(
        f"/api/v1/projects/{project['id']}/invitations",
        json={"email": "expected@example.edu"},
        headers=owner,
    ).json()["token"]

    assert client.post(f"/api/v1/invitations/{token}/accept", headers=wrong).status_code == 403


def test_duplicate_invitation_conflicts(client, auth_headers):
    owner = auth_headers("owner-9")
    project = _create_project(client, owner)
    body = {"email": "dup@example.edu"}

    first = client.post(f"/api/v1/projects/{project['id']}/invitations", json=body, headers=owner)
    assert first.status_code == 201
    second = client.post(f"/api/v1/projects/{project['id']}/invitations", json=body, headers=owner)
    assert second.status_code == 409


def test_viewer_role_cannot_create_tasks(client, auth_headers):
    owner = auth_headers("owner-10")
    viewer = auth_headers("viewer-1", email="viewer@example.edu")
    project = _create_project(client, owner)
    token = client.post(
        f"/api/v1/projects/{project['id']}/invitations",
        json={"email": "viewer@example.edu", "role": "viewer"},
        headers=owner,
    ).json()["token"]
    client.post(f"/api/v1/invitations/{token}/accept", headers=viewer)

    denied = client.post(
        f"/api/v1/projects/{project['id']}/tasks", json={"title": "Not allowed"}, headers=viewer
    )
    assert denied.status_code == 403


# --- Tasks --------------------------------------------------------------------


def test_task_lifecycle_history_and_verification(client, auth_headers):
    owner = auth_headers("towner-1")
    project = _create_project(client, owner)

    created = client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Build API", "complexity": 4},
        headers=owner,
    )
    assert created.status_code == 201, created.text
    task = created.json()
    assert task["status"] == "todo"
    assert task["assignee"] is None

    moved = client.patch(f"/api/v1/tasks/{task['id']}", json={"status": "completed"}, headers=owner)
    assert moved.status_code == 200
    assert moved.json()["status"] == "completed"
    assert moved.json()["completed_at"] is not None

    history = client.get(f"/api/v1/tasks/{task['id']}/history", headers=owner).json()
    assert any(entry["to_status"] == "completed" for entry in history)

    verified = client.post(f"/api/v1/tasks/{task['id']}/verify", headers=owner)
    assert verified.status_code == 200
    assert verified.json()["verified_at"] is not None
    assert verified.json()["verified_by_id"] == "towner-1"


def test_task_cannot_be_verified_before_completion(client, auth_headers):
    owner = auth_headers("towner-2")
    project = _create_project(client, owner)
    task = client.post(
        f"/api/v1/projects/{project['id']}/tasks", json={"title": "Open"}, headers=owner
    ).json()
    assert client.post(f"/api/v1/tasks/{task['id']}/verify", headers=owner).status_code == 400


def test_task_status_filter_and_assignee_notification(client, auth_headers):
    owner = auth_headers("towner-3")
    mate = auth_headers("tmate-1", email="tmate@example.edu")
    project = _create_project(client, owner)
    token = client.post(
        f"/api/v1/projects/{project['id']}/invitations",
        json={"email": "tmate@example.edu", "role": "developer"},
        headers=owner,
    ).json()["token"]
    client.post(f"/api/v1/invitations/{token}/accept", headers=mate)

    client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Assigned work", "assignee_id": "tmate-1", "status": "in_progress"},
        headers=owner,
    )

    only_in_progress = client.get(
        f"/api/v1/projects/{project['id']}/tasks?status=in_progress", headers=owner
    ).json()
    assert len(only_in_progress) == 1
    assert only_in_progress[0]["assignee"]["id"] == "tmate-1"

    notifications = client.get("/api/v1/notifications", headers=mate).json()
    assert any(item["kind"] == "task.assigned" for item in notifications)


def test_task_comments_track_count(client, auth_headers):
    owner = auth_headers("towner-4")
    project = _create_project(client, owner)
    task = client.post(
        f"/api/v1/projects/{project['id']}/tasks", json={"title": "Discuss"}, headers=owner
    ).json()

    comment = client.post(f"/api/v1/tasks/{task['id']}/comments", json={"body": "Looks good"}, headers=owner)
    assert comment.status_code == 201
    assert comment.json()["author"]["id"] == "towner-4"

    listed = client.get(f"/api/v1/tasks/{task['id']}/comments", headers=owner).json()
    assert len(listed) == 1

    refreshed = client.get(f"/api/v1/tasks/{task['id']}", headers=owner).json()
    assert refreshed["comment_count"] == 1


def test_non_member_cannot_create_task(client, auth_headers):
    owner = auth_headers("towner-5")
    outsider = auth_headers("tout-1")
    project = _create_project(client, owner)
    denied = client.post(
        f"/api/v1/projects/{project['id']}/tasks", json={"title": "Sneaky"}, headers=outsider
    )
    assert denied.status_code == 403

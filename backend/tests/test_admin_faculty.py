"""Administrator and faculty authorization boundaries."""


def test_student_cannot_reach_admin_routes(client, auth_headers):
    student = auth_headers("admin-aspirant")
    client.get("/api/v1/profiles/me", headers=student)  # provision the profile
    assert client.get("/api/v1/admin/overview", headers=student).status_code == 403
    assert client.get("/api/v1/admin/users", headers=student).status_code == 403


def test_admin_overview_and_user_listing(client, auth_headers, set_role):
    admin = auth_headers("real-admin")
    client.get("/api/v1/profiles/me", headers=admin)
    set_role("real-admin", "administrator")

    overview = client.get("/api/v1/admin/overview", headers=admin)
    assert overview.status_code == 200, overview.text
    body = overview.json()
    assert body["users"] >= 1
    assert body["administrators"] >= 1

    users = client.get("/api/v1/admin/users?role=administrator", headers=admin)
    assert users.status_code == 200
    assert any(user["id"] == "real-admin" for user in users.json())


def test_admin_can_change_another_users_role(client, auth_headers, set_role):
    admin = auth_headers("real-admin-2")
    client.get("/api/v1/profiles/me", headers=admin)
    set_role("real-admin-2", "administrator")

    target = auth_headers("promote-me")
    client.get("/api/v1/profiles/me", headers=target)

    response = client.patch(
        "/api/v1/admin/users/promote-me/role", json={"role": "faculty"}, headers=admin
    )
    assert response.status_code == 200, response.text
    assert response.json()["role"] == "faculty"

    logs = client.get("/api/v1/admin/audit-logs", headers=admin).json()
    assert any(entry["action"] == "user.role_change" for entry in logs)


def test_admin_cannot_demote_self(client, auth_headers, set_role):
    admin = auth_headers("self-admin")
    client.get("/api/v1/profiles/me", headers=admin)
    set_role("self-admin", "administrator")

    denied = client.patch(
        "/api/v1/admin/users/self-admin/role", json={"role": "student"}, headers=admin
    )
    assert denied.status_code == 400


def test_faculty_projects_requires_faculty_role(client, auth_headers):
    student = auth_headers("student-fac")
    assert client.get("/api/v1/faculty/projects", headers=student).status_code == 403


def test_supervisor_sees_assigned_project(client, auth_headers, set_role):
    faculty = auth_headers("prof-1")
    client.get("/api/v1/profiles/me", headers=faculty)  # provision profile
    set_role("prof-1", "faculty")

    student = auth_headers("stud-supervised")
    project = client.post(
        "/api/v1/projects",
        json={"name": "Supervised capstone", "faculty_supervisor_id": "prof-1"},
        headers=student,
    )
    assert project.status_code == 201, project.text
    project_id = project.json()["id"]

    listing = client.get("/api/v1/faculty/projects", headers=faculty)
    assert listing.status_code == 200
    assert any(item["id"] == project_id for item in listing.json())


def test_only_assigned_supervisor_can_leave_review(client, auth_headers, set_role):
    faculty = auth_headers("prof-2")
    client.get("/api/v1/profiles/me", headers=faculty)
    set_role("prof-2", "faculty")
    other_faculty = auth_headers("prof-3")
    client.get("/api/v1/profiles/me", headers=other_faculty)
    set_role("prof-3", "faculty")

    student = auth_headers("stud-review")
    project = client.post(
        "/api/v1/projects",
        json={"name": "Reviewed project", "faculty_supervisor_id": "prof-2"},
        headers=student,
    ).json()
    project_id = project["id"]

    allowed = client.post(
        f"/api/v1/projects/{project_id}/faculty-reviews",
        json={"body": "Good progress so far.", "subject_profile_id": "stud-review"},
        headers=faculty,
    )
    assert allowed.status_code == 201, allowed.text

    denied = client.post(
        f"/api/v1/projects/{project_id}/faculty-reviews",
        json={"body": "I should not be able to comment."},
        headers=other_faculty,
    )
    assert denied.status_code == 403

"""Contribution scoring, weight configuration and PDF report generation."""


def _create_project(client, headers, name="Capstone", **extra):
    payload = {"name": name, "visibility": "private", **extra}
    response = client.post("/api/v1/projects", json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


# --- Contributions -----------------------------------------------------------


def test_compute_records_scores_and_labels_missing_evidence(client, auth_headers):
    owner = auth_headers("cowner-1")
    project = _create_project(client, owner)
    client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Implement engine", "complexity": 3, "assignee_id": "cowner-1", "status": "completed"},
        headers=owner,
    )

    response = client.post(
        f"/api/v1/projects/{project['id']}/contributions/compute", json={}, headers=owner
    )
    assert response.status_code == 200, response.text
    records = response.json()
    assert len(records) == 1

    record = records[0]
    assert record["profile_id"] == "cowner-1"
    assert record["profile_name"]
    assert record["task_score"] > 0
    assert record["code_score"] == 0.0
    assert record["confidence"] == "measured"
    # No GitHub mapping yet: missing evidence must be labelled, never silently scored as a penalty.
    assert record["missing_evidence"] is not None

    listing = client.get(f"/api/v1/projects/{project['id']}/contributions", headers=owner).json()
    assert len(listing) == 1
    assert listing[0]["id"] == record["id"]


def test_verified_task_raises_confidence(client, auth_headers):
    owner = auth_headers("cowner-2")
    project = _create_project(client, owner)
    task = client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Ship feature", "complexity": 4, "assignee_id": "cowner-2"},
        headers=owner,
    ).json()
    client.patch(f"/api/v1/tasks/{task['id']}", json={"status": "completed"}, headers=owner)
    client.post(f"/api/v1/tasks/{task['id']}/verify", headers=owner)

    records = client.post(
        f"/api/v1/projects/{project['id']}/contributions/compute", json={}, headers=owner
    ).json()
    assert records[0]["confidence"] == "verified"


def test_compute_requires_manager(client, auth_headers):
    owner = auth_headers("cowner-3")
    outsider = auth_headers("cout-1")
    project = _create_project(client, owner)
    denied = client.post(
        f"/api/v1/projects/{project['id']}/contributions/compute", json={}, headers=outsider
    )
    assert denied.status_code == 403


def test_weights_default_and_update(client, auth_headers):
    owner = auth_headers("cowner-4")
    project = _create_project(client, owner)

    default = client.get(f"/api/v1/projects/{project['id']}/contributions/weights", headers=owner).json()
    assert default["code"] == 0.35
    assert default["tasks"] == 0.25

    new_weights = {
        "code": 0.4,
        "tasks": 0.2,
        "documentation": 0.15,
        "collaboration": 0.15,
        "responsibilities": 0.1,
    }
    updated = client.put(
        f"/api/v1/projects/{project['id']}/contributions/weights", json=new_weights, headers=owner
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["code"] == 0.4

    reread = client.get(f"/api/v1/projects/{project['id']}/contributions/weights", headers=owner).json()
    assert reread["code"] == 0.4


def test_weights_must_sum_to_one(client, auth_headers):
    owner = auth_headers("cowner-5")
    project = _create_project(client, owner)
    bad = {"code": 0.5, "tasks": 0.5, "documentation": 0.5, "collaboration": 0.5, "responsibilities": 0.5}
    denied = client.put(
        f"/api/v1/projects/{project['id']}/contributions/weights", json=bad, headers=owner
    )
    assert denied.status_code == 422


# --- Reports -----------------------------------------------------------------


def test_report_generation_and_pdf_download(client, auth_headers):
    owner = auth_headers("rowner-1")
    project = _create_project(client, owner)
    client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Completed work", "status": "completed"},
        headers=owner,
    )

    created = client.post(
        f"/api/v1/projects/{project['id']}/reports", json={"report_type": "team"}, headers=owner
    )
    assert created.status_code == 201, created.text
    report = created.json()
    assert report["report_type"] == "team"
    assert report["disclaimer"]

    listing = client.get(f"/api/v1/projects/{project['id']}/reports", headers=owner).json()
    assert len(listing) == 1

    download = client.get(f"/api/v1/reports/{report['id']}/download", headers=owner)
    assert download.status_code == 200
    assert download.headers["content-type"] == "application/pdf"
    assert download.content.startswith(b"%PDF")


def test_report_requires_manager(client, auth_headers):
    owner = auth_headers("rowner-2")
    outsider = auth_headers("rout-1")
    project = _create_project(client, owner)
    denied = client.post(
        f"/api/v1/projects/{project['id']}/reports", json={"report_type": "team"}, headers=outsider
    )
    assert denied.status_code == 403


def test_download_unknown_report_returns_404(client, auth_headers):
    owner = auth_headers("rowner-3")
    assert client.get("/api/v1/reports/missing-id/download", headers=owner).status_code == 404

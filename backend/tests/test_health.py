from fastapi.testclient import TestClient

from app.main import app


def test_health_ok():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ok"
        assert "profiles" in body["tables"]
        assert "projects" in body["tables"]
        assert "contribution_records" in body["tables"]
        assert "github_commits" in body["tables"]


def test_integrations_do_not_pretend():
    with TestClient(app) as client:
        response = client.get("/api/v1/integrations")
        assert response.status_code == 200
        names = {item["name"]: item for item in response.json()}
        assert "supabase" in names
        assert "github" in names
        if not names["github"]["configured"]:
            assert "No fake" in names["github"]["message"] or "GITHUB_CLIENT" in names["github"]["message"]

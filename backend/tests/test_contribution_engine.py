from app.analytics.engine import MemberSignals, analyze_member, validate_weights


def test_weights_must_sum_to_one():
    try:
        validate_weights({"code": 1, "tasks": 1, "documentation": 0, "collaboration": 0, "responsibilities": 0})
        assert False, "expected ValueError"
    except ValueError:
        pass


def test_architectural_pr_outweighs_trivial_commits():
    architect = analyze_member(
        MemberSignals(
            github_linked=True,
            pull_requests=[
                {
                    "additions": 420,
                    "deletions": 180,
                    "changed_files": 14,
                    "merged": True,
                    "reviewed": True,
                }
            ],
            tasks=[{"completed": True, "verified": True, "complexity": 5, "on_time": True}],
            documents=[{"title": "Design notes"}],
            reviews=[{"state": "APPROVED"}],
            milestones_owned_completed=1,
        )
    )
    noisy = analyze_member(
        MemberSignals(
            github_linked=True,
            commits=[
                {
                    "additions": 2,
                    "deletions": 1,
                    "files_changed": 1,
                    "is_merge": False,
                    "message": "fix typo",
                }
                for _ in range(40)
            ],
            tasks=[{"completed": True, "verified": False, "complexity": 1, "on_time": True}],
        )
    )
    assert architect["categories"]["code"]["score"] > noisy["categories"]["code"]["score"]
    assert architect["overall_score"] > noisy["overall_score"]


def test_missing_github_is_not_a_penalty_label():
    result = analyze_member(
        MemberSignals(
            github_linked=False,
            tasks=[{"completed": True, "verified": True, "complexity": 4, "on_time": True}],
        )
    )
    assert result["categories"]["code"]["confidence"] == "missing_evidence"
    assert result["categories"]["tasks"]["score"] > 0
    assert "not a penalty" in " ".join(result["categories"]["code"]["notes"]).lower() or "missing" in result["explanation"].lower()

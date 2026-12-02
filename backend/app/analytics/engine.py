"""Evidence-based contribution scoring.

Counts are never used as scores. Each category produces a 0-100 signal from
weighted, quality-aware features. Estimates are tagged separately from measured
and verified work. Missing GitHub activity is not treated as a penalty.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any


DEFAULT_WEIGHTS = {
    "code": 0.35,
    "tasks": 0.25,
    "documentation": 0.15,
    "collaboration": 0.15,
    "responsibilities": 0.10,
}


def validate_weights(weights: dict[str, float]) -> dict[str, float]:
    merged = {**DEFAULT_WEIGHTS, **weights}
    total = sum(merged[k] for k in DEFAULT_WEIGHTS)
    if abs(total - 1.0) > 0.001:
        raise ValueError(f"Contribution weights must sum to 1.0, got {total:.3f}")
    for key, value in merged.items():
        if value < 0:
            raise ValueError(f"Weight {key} cannot be negative")
    return merged


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def commit_quality(additions: int, deletions: int, files_changed: int, is_merge: bool, message: str) -> float:
    if is_merge:
        return 4.0
    churn = additions + deletions
    msg = message.lower()
    trivial_markers = ("typo", "whitespace", "bump version", "wip", "tmp")
    if churn < 8 and files_changed <= 1 and any(marker in msg for marker in trivial_markers):
        return 6.0
    architectural = any(token in msg for token in ("refactor", "architect", "schema", "migration", "security"))
    if architectural and churn >= 40:
        return 92.0
    if churn >= 400 and files_changed >= 12:
        return 70.0
    if churn >= 80:
        return 58.0
    if churn >= 20:
        return 42.0
    return 18.0


def pr_quality(additions: int, deletions: int, changed_files: int, merged: bool, reviewed: bool) -> float:
    base = 28.0
    churn = additions + deletions
    if churn >= 200:
        base += 22
    elif churn >= 50:
        base += 12
    if changed_files >= 8:
        base += 8
    if merged:
        base += 18
    if reviewed:
        base += 16
    return clamp(base)


def task_quality(complexity: int, completed: bool, verified: bool, on_time: bool | None) -> float:
    if not completed:
        return 0.0
    score = 20 + complexity * 10
    if verified:
        score += 18
    if on_time is True:
        score += 8
    elif on_time is False:
        score += 2
    return clamp(score)


@dataclass
class CategoryBreakdown:
    score: float
    confidence: str
    evidence: list[dict[str, Any]] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)


@dataclass
class MemberSignals:
    commits: list[dict[str, Any]] = field(default_factory=list)
    pull_requests: list[dict[str, Any]] = field(default_factory=list)
    reviews: list[dict[str, Any]] = field(default_factory=list)
    issues_resolved: list[dict[str, Any]] = field(default_factory=list)
    tasks: list[dict[str, Any]] = field(default_factory=list)
    documents: list[dict[str, Any]] = field(default_factory=list)
    comments: list[dict[str, Any]] = field(default_factory=list)
    milestones_owned_completed: int = 0
    github_linked: bool = False
    github_sync_failed: bool = False


def score_code(signals: MemberSignals) -> CategoryBreakdown:
    evidence: list[dict[str, Any]] = []
    missing: list[str] = []
    notes: list[str] = []

    if signals.github_sync_failed:
        missing.append("GitHub synchronization failed for this project.")
    if not signals.github_linked:
        missing.append("No verified GitHub identity mapping for this student.")
        notes.append("Absence of GitHub activity is missing evidence, not a penalty.")

    commit_scores = [
        commit_quality(
            c.get("additions", 0),
            c.get("deletions", 0),
            c.get("files_changed", 0),
            c.get("is_merge", False),
            c.get("message", ""),
        )
        for c in signals.commits
    ]
    pr_scores = [
        pr_quality(
            p.get("additions", 0),
            p.get("deletions", 0),
            p.get("changed_files", 0),
            p.get("merged", False),
            p.get("reviewed", False),
        )
        for p in signals.pull_requests
    ]
    issue_bonus = min(12.0, len(signals.issues_resolved) * 3.0)

    if commit_scores or pr_scores:
        # Mean of top-weighted items so one architectural PR can outweigh many tiny commits.
        ranked = sorted(commit_scores + [s * 1.25 for s in pr_scores], reverse=True)
        top = ranked[:8]
        score = clamp((sum(top) / len(top)) + issue_bonus * 0.4)
        confidence = "measured"
        evidence.append(
            {
                "type": "code",
                "commit_count": len(signals.commits),
                "pr_count": len(signals.pull_requests),
                "issues_resolved": len(signals.issues_resolved),
                "mean_top_quality": round(sum(top) / len(top), 2),
            }
        )
        notes.append("Score uses quality-weighted commits and pull requests, not raw commit count.")
    else:
        score = 0.0
        confidence = "missing_evidence" if missing else "measured"
        if not missing:
            notes.append("No code activity recorded in the selected period.")

    return CategoryBreakdown(score=round(score, 2), confidence=confidence, evidence=evidence, missing=missing, notes=notes)


def score_tasks(signals: MemberSignals) -> CategoryBreakdown:
    completed = [t for t in signals.tasks if t.get("completed")]
    if not signals.tasks:
        return CategoryBreakdown(
            score=0.0,
            confidence="missing_evidence",
            missing=["No assigned tasks in this period."],
            notes=["Task category is omitted from overall if the student had no assigned tasks."],
        )
    qualities = [
        task_quality(
            int(t.get("complexity", 3)),
            bool(t.get("completed")),
            bool(t.get("verified")),
            t.get("on_time"),
        )
        for t in signals.tasks
    ]
    assigned_weight = min(1.0, len(signals.tasks) / 4)
    score = clamp((sum(qualities) / max(len(qualities), 1)) * (0.55 + 0.45 * assigned_weight))
    confidence = "verified" if any(t.get("verified") for t in completed) else "measured"
    return CategoryBreakdown(
        score=round(score, 2),
        confidence=confidence,
        evidence=[{"type": "tasks", "assigned": len(signals.tasks), "completed": len(completed)}],
        notes=["Difficult verified tasks outweigh trivial completions."],
    )


def score_docs(signals: MemberSignals) -> CategoryBreakdown:
    if not signals.documents:
        return CategoryBreakdown(
            score=0.0,
            confidence="missing_evidence",
            missing=["No documentation or supporting materials uploaded."],
            notes=["Documentation work outside the platform is not inferred."],
        )
    score = clamp(18 + len(signals.documents) * 14)
    return CategoryBreakdown(
        score=round(score, 2),
        confidence="measured",
        evidence=[{"type": "documents", "count": len(signals.documents)}],
    )


def score_collab(signals: MemberSignals) -> CategoryBreakdown:
    review_n = len(signals.reviews)
    comment_n = len(signals.comments)
    if review_n + comment_n == 0:
        return CategoryBreakdown(
            score=0.0,
            confidence="missing_evidence",
            missing=["No reviews or discussion comments recorded."],
        )
    score = clamp(review_n * 16 + comment_n * 6)
    return CategoryBreakdown(
        score=round(score, 2),
        confidence="measured",
        evidence=[{"type": "collaboration", "reviews": review_n, "comments": comment_n}],
    )


def score_responsibilities(signals: MemberSignals) -> CategoryBreakdown:
    if signals.milestones_owned_completed <= 0:
        return CategoryBreakdown(
            score=0.0,
            confidence="missing_evidence",
            missing=["No completed milestones owned by this student."],
        )
    return CategoryBreakdown(
        score=clamp(40 + signals.milestones_owned_completed * 20),
        confidence="verified",
        evidence=[{"type": "milestones", "completed": signals.milestones_owned_completed}],
    )


def combine(categories: dict[str, CategoryBreakdown], weights: dict[str, float]) -> dict[str, Any]:
    active_weights = {}
    for key, breakdown in categories.items():
        if breakdown.confidence == "missing_evidence" and breakdown.score == 0:
            continue
        active_weights[key] = weights[key]
    if not active_weights:
        overall = 0.0
        redistributed = weights
    else:
        total_w = sum(active_weights.values())
        redistributed = {k: (v / total_w) for k, v in active_weights.items()}
        overall = sum(categories[k].score * redistributed[k] for k in redistributed)

    confidences = {c.confidence for c in categories.values()}
    if "estimated" in confidences:
        overall_confidence = "estimated"
    elif all(c.confidence == "missing_evidence" for c in categories.values()):
        overall_confidence = "missing_evidence"
    elif "verified" in confidences:
        overall_confidence = "verified"
    else:
        overall_confidence = "measured"

    explanation_lines = [
        "Scores are decision-support indicators, not measures of ability.",
        f"Configured weights: {weights}.",
        "Categories with no evidence are excluded from the weighted average instead of scored as zero.",
        f"Active redistributed weights: { {k: round(v, 3) for k, v in redistributed.items()} }.",
    ]
    for name, breakdown in categories.items():
        explanation_lines.append(f"{name}: {breakdown.score} ({breakdown.confidence}). " + " ".join(breakdown.notes))

    return {
        "overall_score": round(overall, 2),
        "confidence": overall_confidence,
        "weights": weights,
        "active_weights": {k: round(v, 4) for k, v in redistributed.items()},
        "categories": {k: asdict(v) for k, v in categories.items()},
        "explanation": " ".join(explanation_lines),
    }


def analyze_member(signals: MemberSignals, weights: dict[str, float] | None = None) -> dict[str, Any]:
    resolved = validate_weights(weights or {})
    categories = {
        "code": score_code(signals),
        "tasks": score_tasks(signals),
        "documentation": score_docs(signals),
        "collaboration": score_collab(signals),
        "responsibilities": score_responsibilities(signals),
    }
    return combine(categories, resolved)

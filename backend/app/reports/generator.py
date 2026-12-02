"""PDF contribution report generation using stored evidence only."""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path

from reportlab.graphics.shapes import Drawing, Rect, String
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.analytics.engine import DEFAULT_WEIGHTS
from app.models.enums import TaskStatus
from app.models.github import GitHubCommit, GitHubIssue, GitHubPullRequest, GitHubReview
from app.models.profile import Profile
from app.models.project import Project, ProjectEvent, ProjectMember
from app.models.task import Task
from app.services.contributions import get_weights, latest_records

DISCLAIMER = (
    "Contribution scores are decision-support indicators, not definitive measures of student "
    "ability or effort. Missing evidence is labelled and is not treated as a penalty."
)

CONFIDENCE_LABEL = {
    "measured": "Measured activity",
    "verified": "Verified contribution",
    "estimated": "Estimated contribution",
    "missing_evidence": "Missing evidence",
}


def _bar_chart(values: list[tuple[str, float]], width: float = 160 * mm, height: float = 55 * mm) -> Drawing:
    drawing = Drawing(width, height)
    if not values:
        return drawing
    bar_area = height - 12 * mm
    bar_height = min(9 * mm, bar_area / max(len(values), 1) - 2 * mm)
    for index, (label, value) in enumerate(values):
        y = height - (index + 1) * (bar_height + 2 * mm)
        drawing.add(String(0, y + 1 * mm, label[:26], fontSize=8))
        track_width = width - 60 * mm
        drawing.add(Rect(45 * mm, y, track_width, bar_height, fillColor=colors.HexColor("#e6e6e6"), strokeColor=None))
        filled = max(0.0, min(value, 100.0)) / 100.0 * track_width
        drawing.add(Rect(45 * mm, y, filled, bar_height, fillColor=colors.HexColor("#2f7d5f"), strokeColor=None))
        drawing.add(String(45 * mm + track_width + 2 * mm, y + 1 * mm, f"{value:.1f}", fontSize=8))
    return drawing


def generate_project_report(
    db: Session,
    project: Project,
    generated_by: Profile,
    *,
    report_type: str = "team",
    subject_profile_id: str | None = None,
    period_start: datetime | None = None,
    period_end: datetime | None = None,
    output_dir: str = "./generated_reports",
) -> tuple[str, dict]:
    """Renders a PDF and returns (relative storage path, summary payload)."""
    members = db.scalars(
        select(ProjectMember).where(ProjectMember.project_id == project.id, ProjectMember.is_active.is_(True))
    ).all()
    profiles: dict[str, Profile] = {
        member.profile_id: member.profile for member in members if member.profile is not None
    }
    if subject_profile_id:
        subject = db.get(Profile, subject_profile_id)
        if subject is not None:
            profiles = {subject_profile_id: subject}
            report_type = "individual"

    records = {record.profile_id: record for record in latest_records(db, project.id)}
    weights = get_weights(db, project.id)
    tasks = db.scalars(select(Task).where(Task.project_id == project.id)).all()
    events = db.scalars(
        select(ProjectEvent)
        .where(ProjectEvent.project_id == project.id)
        .order_by(ProjectEvent.occurred_at.desc())
        .limit(40)
    ).all()

    total_commits = len(db.scalars(select(GitHubCommit.id).where(GitHubCommit.project_id == project.id)).all())
    total_prs = len(db.scalars(select(GitHubPullRequest.id).where(GitHubPullRequest.project_id == project.id)).all())
    total_reviews = len(db.scalars(select(GitHubReview.id).where(GitHubReview.project_id == project.id)).all())
    total_issues = len(db.scalars(select(GitHubIssue.id).where(GitHubIssue.project_id == project.id)).all())

    directory = Path(output_dir)
    directory.mkdir(parents=True, exist_ok=True)
    stamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    filename = f"report_{project.id[:8]}_{report_type}_{stamp}.pdf"
    file_path = directory / filename

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleX", parent=styles["Title"], textColor=colors.HexColor("#1f2a24"))
    heading = ParagraphStyle("HeadingX", parent=styles["Heading2"], spaceBefore=10, textColor=colors.HexColor("#2f7d5f"))
    body = styles["BodyText"]

    story: list = []
    story.append(Paragraph("ChainedLens Contribution Report", title_style))
    story.append(Paragraph(f"{project.name} — {report_type.capitalize()} report", heading))
    story.append(Spacer(1, 4 * mm))

    meta_rows = [
        ["Subject", project.subject or "—"],
        ["Status", project.status.value],
        ["Start", str(project.start_date or "—")],
        ["Deadline", str(project.deadline or "—")],
        ["Repository", project.github_repo_url or "Not connected"],
        ["Generated by", generated_by.full_name],
        ["Generated at", datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")],
        ["Period", f"{(period_start.date() if period_start else 'inception')} – {(period_end.date() if period_end else 'present')}"],
        ["Data collection period", "Records stored on the ChainedLens platform only"],
    ]
    meta_table = Table(meta_rows, colWidths=[45 * mm, 120 * mm])
    meta_table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d9d9d9")),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f2f4f2")),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.append(meta_table)

    # Contribution overview table
    story.append(Paragraph("Contribution overview", heading))
    header = ["Student", "Code", "Tasks", "Docs", "Collab", "Resp.", "Overall", "Confidence"]
    rows = [header]
    chart_values: list[tuple[str, float]] = []
    for profile_id, profile in profiles.items():
        record = records.get(profile_id)
        if record is None:
            rows.append([profile.full_name, "—", "—", "—", "—", "—", "—", "No evidence computed"])
            continue
        rows.append(
            [
                profile.full_name,
                f"{record.code_score:.1f}",
                f"{record.task_score:.1f}",
                f"{record.documentation_score:.1f}",
                f"{record.collaboration_score:.1f}",
                f"{record.responsibility_score:.1f}",
                f"{record.overall_score:.1f}",
                CONFIDENCE_LABEL.get(record.confidence.value, record.confidence.value),
            ]
        )
        chart_values.append((profile.full_name, record.overall_score))
    table = Table(rows, colWidths=[42 * mm, 18 * mm, 18 * mm, 16 * mm, 18 * mm, 16 * mm, 18 * mm, 30 * mm])
    table.setStyle(
        TableStyle(
            [
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d9d9d9")),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8efe8")),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 4 * mm))
    story.append(_bar_chart(chart_values))

    # Task completion
    story.append(Paragraph("Task completion", heading))
    by_status: dict[str, int] = {}
    for task in tasks:
        by_status[task.status.value] = by_status.get(task.status.value, 0) + 1
    completed = by_status.get(TaskStatus.COMPLETED.value, 0)
    story.append(
        Paragraph(
            f"Total tasks: {len(tasks)} · Completed: {completed} · "
            f"Verified completed: {sum(1 for task in tasks if task.verified_at)} · "
            f"In progress: {by_status.get(TaskStatus.IN_PROGRESS.value, 0)} · "
            f"Blocked: {by_status.get(TaskStatus.BLOCKED.value, 0)}",
            body,
        )
    )

    # GitHub activity
    story.append(Paragraph("GitHub activity", heading))
    story.append(
        Paragraph(
            f"Commits: {total_commits} · Pull requests: {total_prs} · Reviews: {total_reviews} · "
            f"Issues: {total_issues}. Only synchronized repository activity is counted.",
            body,
        )
    )

    # Timeline
    story.append(Paragraph("Project timeline", heading))
    if events:
        timeline_rows = [["When", "Event"]]
        for event in events[:25]:
            timeline_rows.append([event.occurred_at.strftime("%Y-%m-%d"), event.title[:70]])
        timeline_table = Table(timeline_rows, colWidths=[30 * mm, 135 * mm])
        timeline_table.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#e0e0e0")),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                ]
            )
        )
        story.append(timeline_table)
    else:
        story.append(Paragraph("No project events recorded.", body))

    # Methodology
    story.append(Paragraph("Calculation methodology", heading))
    story.append(
        Paragraph(
            f"Weights — code {weights.get('code')}, tasks {weights.get('tasks')}, "
            f"documentation {weights.get('documentation')}, collaboration {weights.get('collaboration')}, "
            f"responsibilities {weights.get('responsibilities')}. Categories without evidence are excluded from "
            "the weighted average instead of being scored zero. Commit counts are never treated as quality.",
            body,
        )
    )
    story.append(Paragraph("Limitations and missing evidence", heading))
    for profile_id, profile in profiles.items():
        record = records.get(profile_id)
        if record is None:
            story.append(Paragraph(f"{profile.full_name}: no contribution record computed yet.", body))
            continue
        missing = json.loads(record.missing_evidence) if record.missing_evidence else []
        text = "; ".join(missing) if missing else "No categories reported as missing evidence."
        story.append(Paragraph(f"{profile.full_name}: {text}", body))
    story.append(Paragraph("Disclaimer", heading))
    story.append(Paragraph(DISCLAIMER, body))

    document = SimpleDocTemplate(str(file_path), pagesize=A4, title=f"ChainedLens report — {project.name}")
    document.build(story)

    summary = {
        "filename": filename,
        "members": len(profiles),
        "tasks": len(tasks),
        "weights": weights or DEFAULT_WEIGHTS,
    }
    return str(file_path), summary

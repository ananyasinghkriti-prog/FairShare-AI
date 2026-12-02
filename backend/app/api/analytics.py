from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.analytics.engine import MemberSignals, analyze_member, validate_weights

router = APIRouter(prefix="/analytics", tags=["analytics"])


class AnalyzeRequest(BaseModel):
    weights: dict[str, float] | None = None
    signals: dict = Field(default_factory=dict)


@router.post("/preview")
def preview_analysis(payload: AnalyzeRequest) -> dict:
    """Deterministic scoring preview used by tests and faculty methodology screens."""
    try:
        if payload.weights:
            validate_weights(payload.weights)
        signals = MemberSignals(**{k: v for k, v in payload.signals.items() if k in MemberSignals.__dataclass_fields__})
    except (TypeError, ValueError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return analyze_member(signals, payload.weights)

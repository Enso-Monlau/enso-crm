from pydantic import BaseModel
from typing import Any, Dict, List

class AnalyzeRequest(BaseModel):
    session_id: int
    student_id: int
    game_slug: str
    played_at: str
    data: Dict[str, Any]

class Metric(BaseModel):
    cognitive_area: str
    metric_key: str
    metric_value: float
    confidence: float | None = None

class AnalyzeResponse(BaseModel):
    session_id: int
    student_id: int
    metrics: List[Metric]

from fastapi import APIRouter
from models.schemas import (
    KnownWordsDetail,
    GoNoGoDetail,
)
from services.insight_engine import analyze_game_session
import pandas as pd

router = APIRouter()

@router.post("/analyze")
def analyze(payload: dict):
    detail_raw = payload["payload"]["detail"][0]

    # --- Dispatcher manual (Pydantic v2 compatible) ---
    game_type = detail_raw.get("gameType")

    if game_type == "knownwords":
        parsed = KnownWordsDetail(**detail_raw)

    elif game_type == "gonogo":
        parsed = GoNoGoDetail(**detail_raw)

    else:
        return {
            "metrics": [],
            "insight_text": f"Juego no soportado: {game_type}",
            "confidence": 0.0,
        }

    metrics, insight_text, confidence = analyze_game_session(parsed)

    return {
        "metrics": metrics,
        "insight_text": insight_text,
        "confidence": confidence,
    }

@router.post("/student-insight")
def student_insight(payload: dict):
    df = pd.DataFrame(payload["metrics"])

    summary = df.groupby("cognitive_area")["metric_value"].mean()

    insight_text = (
        "Perfil cognitivo global:\n"
        f"- Memoria: {summary.get('memory', 0):.1f}\n"
        f"- Atención: {summary.get('attention', 0):.1f}\n"
        f"- Visuoespacial: {summary.get('visuospatial', 0):.1f}\n"
    )

    return {
        "insight_text": insight_text,
        "confidence": 0.89,
    }

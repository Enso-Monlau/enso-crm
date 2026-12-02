from fastapi import APIRouter
from models.schemas import (
    WordsBoxDetail,
    KnownWordsDetail,
    LexicalDecisionDetail,
    FonologiaDetail,
    GoNoGoDetail,
    SustainedAttentionDetail,
    StopSignalDetail,
    AuditoryAttentionDetail,
    VisualAttentionDetail,
    ReverseSequenceDetail,
    VisualMemoryDetail,
    TowerOfHanoiDetail,
    LogicalSequencesDetail,
    TrailMakingDetail,
    UbongoDetail,
    ColorDiscriminationDetail,
    EmbeddedFiguresDetail,
    VisualSearchDetail,
    RhythmMemoryDetail,
    MelodicSequenceDetail,
    HiddenRuleDetail,
)
from services.insight_engine import analyze_game_session
from analyzers.global_insight import analyze_global_insight
from rag.ingest_sop import ingest_sop_trackings
from rag.retrieve_sop import retrieve_sop_context
from core.numbers import finite_metrics, is_finite
import pandas as pd

router = APIRouter()

GAME_SCHEMA_MAP = {
    "wordsbox": WordsBoxDetail,
    "knownwords": KnownWordsDetail,
    "lexical-decision": LexicalDecisionDetail,
    "fonologia": FonologiaDetail,
    "gonogo": GoNoGoDetail,
    "sustained-attention": SustainedAttentionDetail,
    "stopsignal": StopSignalDetail,
    "auditoryattention": AuditoryAttentionDetail,
    "visualattention": VisualAttentionDetail,
    "reverse-sequence-memory": ReverseSequenceDetail,
    "visualmemory": VisualMemoryDetail,
    "tower-of-hanoi": TowerOfHanoiDetail,
    "logical_sequences": LogicalSequencesDetail,
    "trailmaking": TrailMakingDetail,
    "ubongo": UbongoDetail,
    "colorDiscrimination": ColorDiscriminationDetail,
    "embeddedFigures": EmbeddedFiguresDetail,
    "visualsearch": VisualSearchDetail,
    "rhythmMemory": RhythmMemoryDetail,
    "melodicsequence": MelodicSequenceDetail,
    "hiddenrule": HiddenRuleDetail,
}


@router.post("/analyze")
def analyze(payload: dict):
    detail_raw = payload["payload"]["detail"][0]
    game_type = detail_raw.get("gameType")

    Schema = GAME_SCHEMA_MAP.get(game_type)

    if Schema is None:
        return {
            "metrics": [],
            "insight_text": f"Juego no soportado: {game_type}",
            "confidence": 0.0,
        }

    parsed = Schema(**detail_raw)

    metrics, insight_text, confidence = analyze_game_session(parsed)

    return {
        "metrics": finite_metrics(metrics),
        "insight_text": insight_text,
        "confidence": confidence if is_finite(confidence) else 0.0,
    }


@router.post("/analyze/global")
def analyze_global(payload: dict):
    metrics = payload.get("metrics", [])

    if not metrics:
        return {
            "metrics": [],
            "insight_text": "No hay suficientes métricas para generar un insight global.",
            "confidence": 0.0,
        }

    final_metrics, insight_text, confidence = analyze_global_insight(metrics)

    return {
        "metrics": final_metrics,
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


@router.post("/rag/ingest-sop")
def rag_ingest_sop(payload: dict):
    from rag.ingest_sop import ingest_sop_trackings

    student_id = payload.get("student_id")
    trackings  = payload.get("trackings", [])

    if not student_id or not trackings:
        return {"error": "student_id y trackings son requeridos"}

    count = ingest_sop_trackings(int(student_id), trackings)
    return {"chunks_indexed": count}


@router.post("/rag/retrieve-sop")
def rag_retrieve_sop(payload: dict):
    from rag.retrieve_sop import retrieve_sop_context

    student_id = payload.get("student_id")
    audience   = payload.get("audience", "sop")

    if not student_id:
        return {"error": "student_id requerido"}

    context = retrieve_sop_context(int(student_id), audience)
    return {"sop_context": context}

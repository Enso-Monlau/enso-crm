"""
Regresión: un bloque de atención sostenida sin respuestas producía NaN
(0/0 en pandas) y /analyze respondía 500 porque JSON no admite NaN.

Ejecutar desde services/insight-service:  python -m pytest tests
"""

import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "app"))

from analyzers.sustained_attention import analyze_sustained_attention  # noqa: E402
from core.numbers import finite_metrics, is_finite  # noqa: E402
from models.schemas import SustainedAttentionDetail  # noqa: E402


def _detail(block_stats):
    return SustainedAttentionDetail(
        gameType="sustained-attention",
        totalAnswers=20, correctAnswers=10, incorrectAnswers=0,
        accuracy=100, averageResponseTime=540, fastestResponse=470, slowestResponse=730,
        omissionErrors=0, commissionErrors=0, omissionRate=0, commissionRate=0,
        responseVariability=67.4,
        blockStats=block_stats,
        detailedResults=[
            {"trialNumber": 1, "stimulus": "X", "response": "press", "correct": True,
             "responseTime": 540, "timestamp": 1, "block": 1},
        ],
    )


def test_bloque_vacio_no_produce_nan():
    detail = _detail([
        {"block": 1, "hits": 3, "omissions": 0, "commissions": 0, "averageResponseTime": 535},
        {"block": 2, "hits": 0, "omissions": 1, "commissions": 0, "averageResponseTime": 0},
        {"block": 3, "hits": 0, "omissions": 0, "commissions": 0, "averageResponseTime": 0},
    ])

    metrics, insight_text, confidence = analyze_sustained_attention(detail)

    for m in metrics:
        assert is_finite(m["metric_value"]), m
    block_avg = next(m for m in metrics if m["metric_key"] == "block_accuracy_avg")
    assert block_avg["metric_value"] == 50.0          # (100 + 0) / 2, el bloque 3 se ignora
    json.dumps({"metrics": metrics, "insight_text": insight_text}, allow_nan=False)


def test_todos_los_bloques_vacios():
    detail = _detail([
        {"block": 1, "hits": 0, "omissions": 0, "commissions": 0, "averageResponseTime": 0},
    ])

    metrics, _, _ = analyze_sustained_attention(detail)

    block_avg = next(m for m in metrics if m["metric_key"] == "block_accuracy_avg")
    assert block_avg["metric_value"] == 0


def test_finite_metrics_descarta_nan_e_infinito():
    metrics = [
        {"metric_key": "ok", "metric_value": 1.5, "confidence": 0.9},
        {"metric_key": "nan", "metric_value": math.nan, "confidence": 0.9},
        {"metric_key": "inf", "metric_value": math.inf, "confidence": 0.9},
        {"metric_key": "none", "metric_value": None, "confidence": 0.9},
        {"metric_key": "conf_nan", "metric_value": 2, "confidence": math.nan},
    ]

    result = finite_metrics(metrics)

    assert [m["metric_key"] for m in result] == ["ok", "conf_nan"]
    assert result[1]["confidence"] == 0.0
    json.dumps(result, allow_nan=False)

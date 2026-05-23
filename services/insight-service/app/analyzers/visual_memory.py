import pandas as pd
import math
from typing import List, Dict, Tuple, Any

def safe_float(x):
    try:
        if x is None or math.isnan(x) or math.isinf(x):
            return 0.0
        return float(x)
    except:
        return 0.0

def analyze_visual_memory(detail) -> Tuple[List[Dict[str, Any]], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = safe_float(detail.accuracy)
    avg_rt = safe_float(detail.averageResponseTime)
    spatial_errors = int(detail.spatialErrors)
    max_capacity = int(detail.maxCapacity)
    stability = safe_float(detail.stabilityScore)

    seq_accuracy_raw = (
        df.groupby("symbolCount")["correct"]
          .mean()
          .mul(100)
          .to_dict()
    )

    seq_accuracy = {int(k): safe_float(v) for k, v in seq_accuracy_raw.items()}

    insight_parts = []

    insight_parts.append(
        f"En Visual Memory, el alumno completó {detail.totalRounds} rondas de memoria visual."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una memoria visual sólida, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando memoria funcional pero con fluctuaciones."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en la retención visual a corto plazo."
        )

    insight_parts.append(
        f"La capacidad máxima alcanzada fue de {max_capacity} elementos."
    )

    if spatial_errors >= 10:
        insight_parts.append(
            f"Los errores espaciales fueron elevados ({spatial_errors}), indicando dificultades en la ubicación visual."
        )
    elif spatial_errors >= 4:
        insight_parts.append(
            f"Los errores espaciales fueron moderados ({spatial_errors})."
        )
    else:
        insight_parts.append(
            f"Los errores espaciales fueron bajos ({spatial_errors})."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_parts.append(
        f"El índice de estabilidad fue de {stability:.1f}."
    )

    insight_parts.append(
        f"La precisión por tamaño de secuencia fue: {seq_accuracy}."
    )

    insight_text = " ".join(insight_parts)

    metrics: List[Dict[str, Any]] = [
        {
            "cognitive_area": "visual_memory",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_memory",
            "metric_key": "max_capacity",
            "metric_value": max_capacity,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visuospatial",
            "metric_key": "spatial_errors",
            "metric_value": spatial_errors,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "attention_stability",
            "metric_key": "stability_score",
            "metric_value": stability,
            "confidence": 0.85,
        },
    ]

    for length, acc in seq_accuracy.items():
        metrics.append({
            "cognitive_area": "visual_memory",
            "metric_key": f"sequence_accuracy_len_{length}",
            "metric_value": acc,
            "confidence": 0.85,
        })

    return metrics, insight_text, 0.9

import pandas as pd

def analyze_knownwords(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([r.dict() for r in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(df["responseTime"].mean()) if "responseTime" in df else None

    metrics: list[dict] = [
        {
            "cognitive_area": "language",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        }
    ]

    if avg_rt is not None:
        metrics.append(
            {
                "cognitive_area": "processing_speed",
                "metric_key": "avg_response_time_ms",
                "metric_value": float(avg_rt),
                "confidence": 0.85,
            }
        )

    insight_text = (
        f"En el juego de palabras conocidas, el alumno alcanzó una precisión de {accuracy:.1f}%. "
        + (f"El tiempo de respuesta medio fue de {avg_rt:.0f} ms. " if avg_rt is not None else "")
        + "Esto sugiere un buen reconocimiento léxico en el contexto presentado."
    )

    return metrics, insight_text, 0.9

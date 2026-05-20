import pandas as pd

def analyze_wordsbox(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)

    category_acc = (
        df.groupby("categoria")["correcto"]
        .mean()
        .mul(100)
        .to_dict()
    )

    metrics: list[dict] = [
        {
            "cognitive_area": "language",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "language",
            "metric_key": "category_accuracy",
            "metric_value": category_acc,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En WordsBox, el alumno obtuvo una precisión de {accuracy:.1f}%. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"El rendimiento por categoría muestra variaciones relevantes: {category_acc}. "
        "Esto aporta información sobre discriminación semántica y velocidad de procesamiento."
    )

    return metrics, insight_text, 0.9

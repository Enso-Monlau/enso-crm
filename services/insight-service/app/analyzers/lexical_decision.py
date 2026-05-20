import pandas as pd

def analyze_lexical_decision(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime)

    real_acc = float(detail.realWordAccuracy)
    pseudo_acc = float(detail.pseudoWordAccuracy)

    high_rt = float(detail.highFreqAvgRT)
    low_rt = float(detail.lowFreqAvgRT)

    rt_delta = float(detail.rtDelta)

    metrics: list[dict] = [
        {
            "cognitive_area": "language",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "language",
            "metric_key": "real_word_accuracy",
            "metric_value": real_acc,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "language",
            "metric_key": "pseudo_word_accuracy",
            "metric_value": pseudo_acc,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "rt_delta_high_low",
            "metric_value": rt_delta,
            "confidence": 0.85,
        },
    ]

    insight_text = (
        f"En Lexical Decision, el alumno obtuvo una precisión general de {accuracy:.1f}%. "
        f"La precisión en palabras reales fue de {real_acc:.1f}% y en pseudopalabras de {pseudo_acc:.1f}%. "
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms. "
        f"Las palabras de alta frecuencia se procesaron en {high_rt:.0f} ms, "
        f"mientras que las de baja frecuencia en {low_rt:.0f} ms (Δ={rt_delta:.0f} ms). "
        "Esto aporta información sobre acceso léxico, discriminación ortográfica y velocidad de procesamiento."
    )

    return metrics, insight_text, 0.9

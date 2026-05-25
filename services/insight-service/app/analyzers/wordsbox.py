import pandas as pd

def analyze_wordsbox(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    df["correcto"] = df["correcto"].astype(bool)
    df["categoria"] = df["categoria"].astype(str)

    accuracy = float(detail.accuracy)
    avg_rt = float(detail.averageResponseTime or 0)

    try:
        category_acc = (
            df.groupby("categoria")["correcto"]
            .mean()
            .mul(100)
            .round(1)
            .to_dict()
        )
    except Exception:
        category_acc = {}

    category_acc_avg = (
        sum(category_acc.values()) / len(category_acc)
        if category_acc else 0
    )

    high = [c for c, v in category_acc.items() if v >= 70]
    mid  = [c for c, v in category_acc.items() if 40 <= v < 70]
    low  = [c for c, v in category_acc.items() if v < 40]

    insight_parts = []

    if accuracy >= 75:
        insight_parts.append(
            f"El alumno mostró un buen dominio del vocabulario general, con una precisión global del {accuracy:.1f}%."
        )
    elif accuracy >= 50:
        insight_parts.append(
            f"El rendimiento global fue moderado (precisión del {accuracy:.1f}%), indicando un vocabulario funcional pero con áreas a reforzar."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), lo que sugiere dificultades en el reconocimiento y categorización de palabras."
        )

    if high:
        insight_parts.append(
            f"Destacó especialmente en las categorías: {', '.join(high)}, donde mostró un reconocimiento sólido."
        )

    if mid:
        insight_parts.append(
            f"El desempeño fue intermedio en: {', '.join(mid)}, con respuestas correctas pero cierta variabilidad."
        )

    if low:
        insight_parts.append(
            f"Se observaron dificultades en: {', '.join(low)}, lo que podría indicar menor familiaridad o confusión semántica."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms, reflejando una velocidad de procesamiento {'rápida' if avg_rt < 800 else 'moderada' if avg_rt < 1500 else 'lenta'}."
    )

    insight_text = " ".join(insight_parts)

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
            "metric_key": "category_accuracy_avg",
            "metric_value": category_acc_avg,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9

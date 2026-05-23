import pandas as pd

def analyze_knownwords(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([r.dict() for r in detail.detailedResults])

    accuracy = float(detail.accuracy)
    avg_rt = float(df["responseTime"].mean()) if "responseTime" in df else 0.0

    real_words_acc = (
        df[df["isReal"] == True]["correct"].mean() * 100
        if "isReal" in df else 0
    )
    pseudo_words_acc = (
        df[df["isReal"] == False]["correct"].mean() * 100
        if "isReal" in df else 0
    )

    insight_parts = []

    insight_parts.append(
        f"En Known Words, el alumno completó {detail.totalAnswers} ensayos de reconocimiento léxico."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró un reconocimiento sólido de palabras, con una precisión del {accuracy:.1f}%."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando vocabulario funcional pero con áreas a reforzar."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades en el reconocimiento de palabras."
        )

    if real_words_acc and pseudo_words_acc:
        if real_words_acc > pseudo_words_acc + 20:
            insight_parts.append(
                f"El reconocimiento de palabras reales fue notablemente superior ({real_words_acc:.1f}%) al de pseudopalabras ({pseudo_words_acc:.1f}%), indicando dependencia del vocabulario previo."
            )
        elif pseudo_words_acc > real_words_acc + 20:
            insight_parts.append(
                f"El alumno identificó mejor pseudopalabras ({pseudo_words_acc:.1f}%) que palabras reales ({real_words_acc:.1f}%), lo que podría reflejar estrategias perceptivas más que semánticas."
            )
        else:
            insight_parts.append(
                f"El rendimiento fue equilibrado entre palabras reales ({real_words_acc:.1f}%) y pseudopalabras ({pseudo_words_acc:.1f}%)."
            )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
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
            "metric_key": "real_words_accuracy",
            "metric_value": real_words_acc,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "language",
            "metric_key": "pseudo_words_accuracy",
            "metric_value": pseudo_words_acc,
            "confidence": 0.85,
        },
    ]

    return metrics, insight_text, 0.9

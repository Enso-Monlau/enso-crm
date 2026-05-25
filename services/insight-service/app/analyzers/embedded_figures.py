import pandas as pd

def analyze_embedded_figures(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy) * 100
    avg_rt = float(detail.averageResponseTime or 0)

    confusions = detail.confusionsByShape or {}
    total_confusions = sum(confusions.values()) if confusions else 0

    confusion_rates = {
        shape: (count / detail.totalAnswers) * 100
        for shape, count in confusions.items()
    }

    insight_parts = []

    insight_parts.append(
        f"En Embedded Figures, el alumno completó {detail.totalAnswers} ensayos de búsqueda de figuras ocultas."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente discriminación visual, con un {accuracy:.1f}% de aciertos."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando habilidades perceptivas funcionales."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para identificar figuras en escenas complejas."
        )

    if total_confusions >= 15:
        insight_parts.append(
            f"El número total de confusiones fue elevado ({total_confusions}), indicando interferencia visual frecuente."
        )
    elif total_confusions >= 5:
        insight_parts.append(
            f"Las confusiones fueron moderadas ({total_confusions})."
        )
    else:
        insight_parts.append(
            f"Las confusiones fueron pocas ({total_confusions}), mostrando buena discriminación de formas."
        )

    if confusion_rates:
        worst_shape = max(confusion_rates, key=confusion_rates.get)
        worst_rate = confusion_rates[worst_shape]
        insight_parts.append(
            f"La mayor dificultad se observó con la figura '{worst_shape}' ({worst_rate:.1f}% de confusiones)."
        )
    else:
        insight_parts.append(
            "No se registraron confusiones por tipo de figura."
        )

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "visual_perception",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "visual_perception",
            "metric_key": "total_confusions",
            "metric_value": total_confusions,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    for shape, rate in confusion_rates.items():
        metrics.append({
            "cognitive_area": "visual_perception",
            "metric_key": f"confusion_rate_{shape}",
            "metric_value": rate,
            "confidence": 0.85,
        })

    return metrics, insight_text, 0.9

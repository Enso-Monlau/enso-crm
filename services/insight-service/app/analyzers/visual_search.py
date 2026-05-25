import pandas as pd

def analyze_visual_search(detail) -> tuple[list[dict], str, float]:
    df = pd.DataFrame([t.dict() for t in detail.detailedResults])

    accuracy = float(detail.accuracy) * 100
    avg_rt = float(detail.averageResponseTime or 0)
    fatigue = detail.fatigueIndex

    omission_rate = (
        df["omission"].mean() * 100
        if "omission" in df else 0
    )

    avg_distractors = (
        df["distractorCount"].mean()
        if "distractorCount" in df else 0
    )

    insight_parts = []

    insight_parts.append(
        f"En Visual Search, el alumno completó {detail.totalTrials} ensayos de búsqueda visual selectiva."
    )

    if accuracy >= 80:
        insight_parts.append(
            f"Mostró una excelente precisión atencional, con un {accuracy:.1f}% de aciertos."
        )
    elif accuracy >= 60:
        insight_parts.append(
            f"La precisión global fue moderada ({accuracy:.1f}%), indicando atención selectiva funcional."
        )
    else:
        insight_parts.append(
            f"La precisión global fue baja ({accuracy:.1f}%), sugiriendo dificultades para localizar estímulos relevantes."
        )

    if omission_rate >= 20:
        insight_parts.append(
            f"El porcentaje de omisiones fue elevado ({omission_rate:.1f}%), indicando lapsos atencionales frecuentes."
        )
    elif omission_rate >= 8:
        insight_parts.append(
            f"Las omisiones fueron moderadas ({omission_rate:.1f}%)."
        )
    else:
        insight_parts.append(
            f"Las omisiones fueron pocas ({omission_rate:.1f}%), mostrando buena consistencia atencional."
        )

    if avg_distractors >= 20:
        insight_parts.append(
            f"El número promedio de distractores fue alto ({avg_distractors:.1f}), aumentando la demanda perceptiva."
        )
    elif avg_distractors >= 10:
        insight_parts.append(
            f"El número de distractores fue moderado ({avg_distractors:.1f})."
        )
    else:
        insight_parts.append(
            f"El número de distractores fue bajo ({avg_distractors:.1f}), facilitando la discriminación visual."
        )

    if fatigue is not None:
        if fatigue >= 0.6:
            insight_parts.append(
                f"El índice de fatiga fue elevado ({fatigue:.2f}), indicando deterioro progresivo del rendimiento."
            )
        elif fatigue >= 0.3:
            insight_parts.append(
                f"El índice de fatiga fue moderado ({fatigue:.2f})."
            )
        else:
            insight_parts.append(
                f"El índice de fatiga fue bajo ({fatigue:.2f}), mostrando buena estabilidad atencional."
            )
    else:
        insight_parts.append("No se registró índice de fatiga.")

    insight_parts.append(
        f"El tiempo de respuesta promedio fue de {avg_rt:.0f} ms."
    )

    insight_text = " ".join(insight_parts)

    metrics = [
        {
            "cognitive_area": "attention",
            "metric_key": "accuracy",
            "metric_value": accuracy,
            "confidence": 0.9,
        },
        {
            "cognitive_area": "attention",
            "metric_key": "omission_rate",
            "metric_value": omission_rate,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "visual_perception",
            "metric_key": "avg_distractor_count",
            "metric_value": avg_distractors,
            "confidence": 0.85,
        },
        {
            "cognitive_area": "processing_speed",
            "metric_key": "avg_response_time_ms",
            "metric_value": avg_rt,
            "confidence": 0.85,
        },
    ]

    if fatigue is not None:
        metrics.append({
            "cognitive_area": "attention_stability",
            "metric_key": "fatigue_index",
            "metric_value": float(fatigue),
            "confidence": 0.85,
        })

    return metrics, insight_text, 0.9
